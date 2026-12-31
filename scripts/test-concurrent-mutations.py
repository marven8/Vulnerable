"""Concurrency/rollback smoke test: ONLY the disposable CI Supabase database."""
import concurrent.futures
import json
import subprocess
import uuid

DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
WORKERS = 8
ACTOR, OTHER = str(uuid.uuid4()), str(uuid.uuid4())
KEY = str(uuid.uuid4())
MARKER = "Concurrent fixture " + KEY
META = {"terms_accepted": True, "privacy_notice_acknowledged": True,
        "terms_version": "2026-12-24-draft-1", "privacy_notice_version": "2026-12-24-draft-1"}

def literal(value):
    return "'" + str(value).replace("'", "''") + "'"

def sql(statement, actor=None, allow_failure=False):
    if actor:
        statement = (
            "begin; set local role authenticated; "
            f"set local request.jwt.claim.sub={literal(actor)}; "
            f"set local request.jwt.claims={literal(json.dumps({'sub':actor,'role':'authenticated'}))}; "
            + statement + "; commit;"
        )
    result = subprocess.run(
        ["psql", DB, "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-c", statement],
        capture_output=True, text=True, timeout=60, check=False,
    )
    if allow_failure:
        return result.returncode, result.stdout.strip(), result.stderr.strip()
    if result.returncode:
        raise RuntimeError(result.stderr.strip())
    return result.stdout.strip()

def mutation(actor, operation, key, payload, allow_failure=False):
    return sql(f"select public.apply_member_mutation({literal(operation)},{literal(key)},"
               f"{literal(json.dumps(payload))}::jsonb,{literal(actor)})", actor, allow_failure)

def post_payload():
    return {"title": MARKER, "body": "Synthetic concurrent test", "topic": "Life changes",
            "audience": "community", "mode": "anonymous", "allowed": ["support"],
            "draft": None, "revision": None}

def parallel(fn, values):
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        return list(pool.map(fn, values))

try:
    sql("insert into auth.users(id,email,aud,role,raw_user_meta_data) values " +
        ",".join(f"({literal(a)},{literal(a+'@example.test')},'authenticated','authenticated',"
                 f"{literal(json.dumps(META))}::jsonb)" for a in (ACTOR,OTHER)))
    # Multiple independent real database sessions race the same idempotency key.
    replies = parallel(lambda _: mutation(ACTOR,"publish_post",KEY,post_payload()), range(WORKERS))
    assert len(set(replies)) == 1, "Concurrent retries returned different post IDs"
    post = json.loads(replies[0])
    assert sql(f"select count(*) from public.community_posts where author_id={literal(ACTOR)} and title={literal(MARKER)}") == "1"
    # An identical key from another authenticated account is a distinct namespace.
    other_post = json.loads(mutation(OTHER,"publish_post",KEY,post_payload()))
    assert other_post != post
    sql("select public.set_community_notification_preferences(true,false,false)", ACTOR)
    reply_key = str(uuid.uuid4())
    payload = {"post":post,"parent":None,"body":"Synthetic concurrent response","type":"support","mode":"anonymous"}
    responses = parallel(lambda _: mutation(OTHER,"publish_response",reply_key,payload), range(WORKERS))
    assert len(set(responses)) == 1
    assert sql(f"select count(*) from public.community_responses where post_id={literal(post)}") == "1"
    assert sql(f"select count(*) from public.community_notifications where recipient_id={literal(ACTOR)}") == "1"
    # Distinct keys must not suppress intentionally repeated content.
    distinct = parallel(lambda key: mutation(OTHER,"publish_response",key,payload), [str(uuid.uuid4()) for _ in range(16)])
    assert len(set(distinct)) == 16
    assert sql(f"select count(*) from public.community_responses where post_id={literal(post)}") == "17"
    assert sql(f"select count(*) from public.community_notifications where recipient_id={literal(ACTOR)}") == "17"
    # Two different edits with the same expected revision: exactly one wins.
    draft = json.loads(mutation(ACTOR,"save_draft",str(uuid.uuid4()),post_payload()))
    def edit(i):
        changed = post_payload() | {"draft":draft["id"],"revision":1,"body":f"Synthetic edit {i}"}
        return mutation(ACTOR,"save_draft",str(uuid.uuid4()),changed,True)
    edits = parallel(edit,range(2))
    assert sum(code == 0 for code,_,_ in edits) == 1, edits
    assert any(code != 0 and "Draft unavailable or changed" in err for code,_,err in edits), edits
    assert sql(f"select revision from public.community_drafts where id={literal(draft['id'])}") == "2"
    print("PASS: 8 concurrent post retries, 8 response retries, 16 distinct responses, one-winner draft edit")
finally:
    # The URL is fixed to the ephemeral stack. Remove only the randomized users
    # created by this test; foreign keys clean up their related rows.
    sql(f"delete from auth.users where id in ({literal(ACTOR)},{literal(OTHER)})")
