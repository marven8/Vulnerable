-- Development-only: replay-safe writes and bounded, permission-filtered feed pages.
-- A receipt is written in the same transaction as the operation. No payload text
-- is copied into the receipt; a private SHA-256 fingerprint detects key reuse.
create table public.member_mutation_receipts (
 actor_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null,
 operation text not null check(operation in ('publish_post','save_draft','publish_response','send_message')),
 payload_fingerprint bytea not null check(octet_length(payload_fingerprint)=32),
 result jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(actor_id,request_id)
);
alter table public.member_mutation_receipts enable row level security;
revoke all on public.member_mutation_receipts from public,anon,authenticated;

create function public.apply_member_mutation(p_operation text,p_request uuid,p_payload jsonb,p_expected_actor uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
 fingerprint bytea; receipt public.member_mutation_receipts%rowtype;
 result jsonb; allowed text[]; parent uuid;
begin
 if p_request is null or p_operation is null or p_operation not in ('publish_post','save_draft','publish_response','send_message')
 or jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>32768 then
  raise exception 'Invalid mutation request';
 end if;
 fingerprint:=sha256(convert_to(p_payload::text,'UTF8'));
 -- Concurrent retry and original request share one lock; failure rolls back
 -- both publication and receipt. Accounts have independent key namespaces.
 perform pg_advisory_xact_lock(hashtextextended('member-mutation:'||actor::text||':'||p_request::text,0));
 select * into receipt from public.member_mutation_receipts
 where actor_id=actor and request_id=p_request;
 if found then
  if receipt.operation<>p_operation or receipt.payload_fingerprint<>fingerprint then
   raise exception 'Request key already used for different content';
  end if;
  return receipt.result;
 end if;
 if p_operation in ('publish_post','save_draft') then
  if jsonb_typeof(p_payload->'allowed') is distinct from 'array' then raise exception 'Invalid mutation request'; end if;
  select coalesce(array_agg(v order by ord),'{}'::text[]) into allowed from jsonb_array_elements_text(p_payload->'allowed') with ordinality as a(v,ord);
  if p_operation='publish_post' then
   result:=to_jsonb(public.publish_community_post_v2(p_payload->>'title',p_payload->>'body',p_payload->>'topic',
   p_payload->>'audience',p_payload->>'mode',allowed,(p_payload->>'draft')::uuid,(p_payload->>'revision')::integer,actor));
  else
   result:=public.save_community_draft((p_payload->>'draft')::uuid,(p_payload->>'revision')::integer,p_payload->>'title',
   p_payload->>'body',p_payload->>'topic',p_payload->>'audience',p_payload->>'mode',allowed,actor);
  end if;
 elsif p_operation='publish_response' then
  parent:=(p_payload->>'parent')::uuid;
  if parent is null then
   result:=to_jsonb(public.publish_community_response((p_payload->>'post')::uuid,p_payload->>'body',p_payload->>'type',p_payload->>'mode',actor));
  else
   result:=to_jsonb(public.publish_community_reply((p_payload->>'post')::uuid,parent,p_payload->>'body',p_payload->>'type',p_payload->>'mode',actor));
  end if;
 else
  result:=to_jsonb(public.send_member_message((p_payload->>'thread')::uuid,p_payload->>'body',actor));
 end if;
 if result is null then raise exception 'Mutation returned no result'; end if;
 insert into public.member_mutation_receipts(actor_id,request_id,operation,payload_fingerprint,result)
 values(actor,p_request,p_operation,fingerprint,result);
 return result;
end $$;
revoke all on function public.apply_member_mutation(text,uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.apply_member_mutation(text,uuid,jsonb,uuid) to authenticated;

-- Partial indexes match the published feed's actual keyset order, including
-- timestamp ties; only a bounded set of visible posts has responses counted.
-- Existing community_posts_feed_idx already covers unfiltered status/time order.
create index community_feed_topic_page_idx on public.community_posts(topic,created_at desc,id desc) where status='published';
create function public.search_community_posts_page(p_topic text,p_query text,p_before_at timestamptz,p_before_id uuid,p_limit integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if (p_before_at is null) <> (p_before_id is null) then raise exception 'Invalid feed page cursor'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt" desc,rows.id desc),'[]'::jsonb) into result
 from (
  with chosen as materialized (
   select p.id,p.title,p.body,p.topic,p.audience,p.allowed_responses as "allowedResponses",p.revision,
    s.identity_mode as "identityMode",s.public_label as "publicLabel",p.created_at as "createdAt",p.updated_at as "updatedAt",
    coalesce(p.author_id=auth.uid(),false) as "isMine"
   from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id and s.author_id=p.author_id
   where p.status='published' and public.community_post_visible(p.id,auth.uid())
    and (p_topic is null or p.topic=p_topic)
    and (p_before_at is null or (p.created_at,p.id)<(p_before_at,p_before_id))
    and (nullif(btrim(p_query),'') is null or strpos(lower(concat_ws(' ',p.title,p.body,p.topic,s.public_label)),lower(left(btrim(p_query),100)))>0)
   order by p.created_at desc,p.id desc limit least(greatest(coalesce(p_limit,26),1),51)
  )
  select c.*,(select count(*) from public.community_responses r where r.post_id=c.id and public.community_response_can_read(r.id,auth.uid())) as "responseCount"
  from chosen c
 ) rows;
 return result;
end $$;
revoke all on function public.search_community_posts_page(text,text,timestamptz,uuid,integer) from public,anon,authenticated;
grant execute on function public.search_community_posts_page(text,text,timestamptz,uuid,integer) to anon,authenticated;

-- A message can arrive after the inbox was fetched but before the client marks
-- it read. Advance only through a message the client actually received.
-- Message time is assigned after the thread lock and is monotonic per thread.
create or replace function public.send_member_message(p_thread uuid,p_body text,p_expected_actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); t public.member_message_threads%rowtype; mid uuid; sent_at timestamptz;
begin
 select * into t from public.member_message_threads where id=p_thread and actor in (requester_id,recipient_id);
 if not found then raise exception 'Conversation unavailable'; end if;
 perform public.community_lock_pair(t.requester_id,t.recipient_id);
 select * into t from public.member_message_threads where id=p_thread for update;
 if t.status<>'accepted' or not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended('member-message-send:'||actor::text,0));
 if (select count(*) from public.member_messages where sender_id=actor and created_at>clock_timestamp()-interval '1 minute')>=30 then raise exception 'Message send limit reached'; end if;
 select greatest(clock_timestamp(),max(m.created_at)+interval '1 microsecond') into sent_at from public.member_messages m where m.thread_id=p_thread;
 insert into public.member_messages(thread_id,sender_id,body,created_at) values(p_thread,actor,btrim(p_body),sent_at) returning id into mid;
 update public.member_message_threads set updated_at=sent_at where id=p_thread;
 return mid;
end $$;
create function public.read_member_message_through(p_thread uuid,p_message uuid,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); t public.member_message_threads%rowtype; observed_at timestamptz;
begin
 select * into t from public.member_message_threads where id=p_thread and actor in (requester_id,recipient_id);
 if not found then raise exception 'Conversation unavailable'; end if;
 perform public.community_lock_pair(t.requester_id,t.recipient_id);
 if not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 select created_at into observed_at from public.member_messages where id=p_message and thread_id=p_thread and status='published';
 if not found then raise exception 'Message unavailable'; end if;
 update public.member_message_threads set
 requester_read_at=case when requester_id=actor then greatest(requester_read_at,observed_at) else requester_read_at end,
 recipient_read_at=case when recipient_id=actor then greatest(recipient_read_at,observed_at) else recipient_read_at end where id=p_thread;
end $$;
revoke all on function public.read_member_message_through(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.read_member_message_through(uuid,uuid,uuid) to authenticated;
