-- Consent-based member messages. Intended for disposable development testing only.
-- No sharing of anonymous poster IDs; both participants explicitly use visible pseudonyms.
create table public.member_message_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 allow_requests boolean not null default false
);
create table public.member_message_threads (
 id uuid primary key default gen_random_uuid(),
 requester_id uuid not null references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade,
 requester_label text not null,recipient_label text not null,
 status text not null default 'pending' check(status in ('pending','accepted','declined','closed')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 requester_read_at timestamptz,recipient_read_at timestamptz,
 check(requester_id<>recipient_id)
);
create unique index member_message_pair_once on public.member_message_threads(least(requester_id,recipient_id),greatest(requester_id,recipient_id));
create index member_message_requester_idx on public.member_message_threads(requester_id,updated_at desc);
create index member_message_recipient_idx on public.member_message_threads(recipient_id,updated_at desc);
create table public.member_messages (
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.member_message_threads(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 1000 and body ~ '[^[:space:]]'),
 created_at timestamptz not null default now(),
 status text not null default 'published' check(status in ('published','removed'))
);
create index member_message_thread_idx on public.member_messages(thread_id,created_at desc,id desc);
create index member_message_sender_idx on public.member_messages(sender_id,created_at desc);
create table public.member_message_reports (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.member_messages(id) on delete cascade,
 reporter_id uuid not null references auth.users(id) on delete cascade,
 reason text not null check(reason in ('harassment','safety','spam','other')),
 status text not null default 'pending' check(status in ('pending','dismissed','removed')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 unique(message_id,reporter_id)
);
create table public.member_message_review_actions (
 id uuid primary key default gen_random_uuid(),
 report_id uuid not null references public.member_message_reports(id) on delete cascade,
 reviewer_id uuid references auth.users(id) on delete set null,
 decision text not null check(decision in ('dismissed','removed')),
 note text not null check(char_length(note) between 1 and 500),
 created_at timestamptz not null default now()
);
alter table public.member_message_preferences enable row level security;
alter table public.member_message_threads enable row level security;
alter table public.member_messages enable row level security;
alter table public.member_message_reports enable row level security;
alter table public.member_message_review_actions enable row level security;
revoke all on public.member_message_preferences,public.member_message_threads,public.member_messages,public.member_message_reports,public.member_message_review_actions from public,anon,authenticated;

create function public.member_message_label(actor uuid) returns text
language sql stable security definer set search_path='' as $$
 select username from public.profiles where user_id=actor and identity_mode='pseudonymous' and visibility in ('members','public') and username is not null;
$$;
create function public.member_message_can_read(tid uuid,actor uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.member_message_threads t where t.id=tid and actor in (t.requester_id,t.recipient_id) and not public.community_is_blocked(t.requester_id,t.recipient_id));
$$;
revoke all on function public.member_message_label(uuid),public.member_message_can_read(uuid,uuid) from public,anon,authenticated;
create function public.get_member_message_preferences(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin return jsonb_build_object('allowRequests',coalesce((select allow_requests from public.member_message_preferences where user_id=actor),false),'eligible',public.member_message_label(actor) is not null); end $$;
create function public.set_member_message_preferences(p_allow boolean,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 if p_allow and public.member_message_label(actor) is null then raise exception 'A visible pseudonymous profile is required'; end if;
 insert into public.member_message_preferences(user_id,allow_requests) values(actor,p_allow) on conflict(user_id) do update set allow_requests=excluded.allow_requests;
end $$;
create function public.request_member_message(p_username text,p_expected_actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); target uuid; sender_label text; target_label text; tid uuid;
begin
 sender_label:=public.member_message_label(actor);
 if sender_label is null then raise exception 'A visible pseudonymous profile is required'; end if;
 select p.user_id,p.username into target,target_label from public.profiles p join public.member_message_preferences pref on pref.user_id=p.user_id
 where p.username=lower(btrim(p_username)) and p.identity_mode='pseudonymous' and p.visibility in ('members','public') and pref.allow_requests;
 if target is null or target=actor then raise exception 'Member unavailable for messaging'; end if;
 perform public.community_lock_pair(actor,target);
 if public.community_is_blocked(actor,target) or public.member_message_label(target) is distinct from target_label or not exists(select 1 from public.member_message_preferences where user_id=target and allow_requests) then raise exception 'Member unavailable for messaging'; end if;
 -- Serialise new requests by requester as well as by pair, preventing rate-limit races.
 perform pg_advisory_xact_lock(hashtextextended('member-message-request:'||actor::text,0));
 if (select count(*) from public.member_message_threads where requester_id=actor and created_at>now()-interval '1 day')>=10 then raise exception 'Message request limit reached'; end if;
 insert into public.member_message_threads(requester_id,recipient_id,requester_label,recipient_label) values(actor,target,sender_label,target_label)
 on conflict do nothing returning id into tid;
 if tid is null then raise exception 'Member unavailable for messaging'; end if;
 return tid;
end $$;

create function public.decide_member_message(p_thread uuid,p_decision text,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); t public.member_message_threads%rowtype;
begin
 select * into t from public.member_message_threads where id=p_thread and actor in (requester_id,recipient_id);
 if not found then raise exception 'Conversation unavailable'; end if;
 perform public.community_lock_pair(t.requester_id,t.recipient_id);
 select * into t from public.member_message_threads where id=p_thread for update;
 if not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 if p_decision='closed' and t.status in ('pending','accepted') then null;
 elsif t.recipient_id=actor and t.status='pending' and p_decision in ('accepted','declined') then null;
 else raise exception 'Conversation unavailable'; end if;
 update public.member_message_threads set status=p_decision,updated_at=now() where id=p_thread;
end $$;
create function public.list_member_message_threads(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."updatedAt" desc,rows.id),'[]'::jsonb) into result from (
 select t.id,case when t.requester_id=actor then t.recipient_label else t.requester_label end as label,t.status,
 (t.recipient_id=actor) as incoming,t.created_at as "createdAt",t.updated_at as "updatedAt",
 (select count(*) from public.member_messages m where m.thread_id=t.id and m.sender_id<>actor and m.status='published'
  and m.created_at>coalesce(case when actor=t.requester_id then t.requester_read_at else t.recipient_read_at end,'-infinity'::timestamptz)) as unread
 from public.member_message_threads t where public.member_message_can_read(t.id,actor) order by t.updated_at desc,t.id limit 100) rows;
 return result;
end $$;
create function public.list_member_messages(p_thread uuid,p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin
 if not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt",rows.id),'[]'::jsonb) into result from
 (select m.id,m.body,m.sender_id=actor as "isMine",m.created_at as "createdAt"
 from public.member_messages m where m.thread_id=p_thread and m.status='published' order by m.created_at desc,m.id desc limit 100) rows;
 return result;
end $$;
create function public.send_member_message(p_thread uuid,p_body text,p_expected_actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); t public.member_message_threads%rowtype; mid uuid;
begin
 select * into t from public.member_message_threads where id=p_thread and actor in (requester_id,recipient_id);
 if not found then raise exception 'Conversation unavailable'; end if;
 perform public.community_lock_pair(t.requester_id,t.recipient_id);
 select * into t from public.member_message_threads where id=p_thread for update;
 if t.status<>'accepted' or not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 perform pg_advisory_xact_lock(hashtextextended('member-message-send:'||actor::text,0));
 if (select count(*) from public.member_messages where sender_id=actor and created_at>clock_timestamp()-interval '1 minute')>=30 then raise exception 'Message send limit reached'; end if;
 insert into public.member_messages(thread_id,sender_id,body) values(p_thread,actor,btrim(p_body)) returning id into mid;
 update public.member_message_threads set updated_at=clock_timestamp() where id=p_thread;
 return mid;
end $$;
create function public.read_member_message_thread(p_thread uuid,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 if not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 update public.member_message_threads set requester_read_at=case when requester_id=actor then clock_timestamp() else requester_read_at end,
 recipient_read_at=case when recipient_id=actor then clock_timestamp() else recipient_read_at end where id=p_thread;
end $$;
-- Existing community blocks also close message threads; unblocking never resumes consent.
create function public.close_blocked_message_threads() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.member_message_threads set status='closed',updated_at=now()
 where status in ('pending','accepted') and ((requester_id=new.blocker_id and recipient_id=new.blocked_id) or (requester_id=new.blocked_id and recipient_id=new.blocker_id));
 return new;
end $$;
revoke all on function public.close_blocked_message_threads() from public,anon,authenticated;
create trigger community_block_closes_messages after insert on public.community_blocks for each row execute function public.close_blocked_message_threads();
create function public.block_member_message_thread(p_thread uuid,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); t public.member_message_threads%rowtype; target uuid; label text;
begin
 select * into t from public.member_message_threads where id=p_thread and actor in (requester_id,recipient_id);
 if not found then raise exception 'Conversation unavailable'; end if;
 target:=case when t.requester_id=actor then t.recipient_id else t.requester_id end;
 label:=case when t.requester_id=actor then t.recipient_label else t.requester_label end;
 perform public.community_lock_pair(actor,target);
 if not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable'; end if;
 insert into public.community_blocks(blocker_id,blocked_id,label) values(actor,target,label) on conflict(blocker_id,blocked_id) do nothing;
 update public.community_invitations i set status='revoked' from public.community_posts p where p.id=i.post_id
 and ((p.author_id=actor and i.recipient_id=target) or (p.author_id=target and i.recipient_id=actor)) and i.status in ('pending','accepted');
end $$;
create function public.report_member_message(p_message uuid,p_reason text,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 if not exists(select 1 from public.member_messages m where m.id=p_message and m.sender_id<>actor and m.status='published' and public.member_message_can_read(m.thread_id,actor)) then raise exception 'Message unavailable'; end if;
 insert into public.member_message_reports(message_id,reporter_id,reason) values(p_message,actor,p_reason) on conflict do nothing;
end $$;
-- Staff may read the reported message only, not arbitrary threads or participant account IDs.
create function public.list_member_message_reports(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin
 if not public.platform_has_role(actor,'moderator') then raise exception 'Staff access required'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt",rows.id),'[]'::jsonb) into result from
 (select r.id,r.reason,r.created_at as "createdAt",case when m.status='published' then m.body else null end as body,
 case when m.sender_id=t.requester_id then t.requester_label else t.recipient_label end as "publicLabel"
 from public.member_message_reports r join public.member_messages m on m.id=r.message_id join public.member_message_threads t on t.id=m.thread_id
 where r.status='pending' order by r.created_at,r.id limit 100) rows;
 return result;
end $$;
create function public.review_member_message_report(p_report uuid,p_decision text,p_note text,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); r public.member_message_reports%rowtype;
begin
 if not public.platform_has_role(actor,'moderator') then raise exception 'Staff access required'; end if;
 if p_decision not in ('dismissed','removed') then raise exception 'Invalid decision'; end if;
 select * into r from public.member_message_reports where id=p_report and status='pending' for update;
 if not found then raise exception 'Report unavailable'; end if;
 if p_decision='removed' then update public.member_messages set status='removed' where id=r.message_id; end if;
 update public.member_message_reports set status=p_decision,reviewed_at=now() where id=r.id;
 insert into public.member_message_review_actions(report_id,reviewer_id,decision,note) values(r.id,actor,p_decision,btrim(p_note));
end $$;
revoke all on function public.get_member_message_preferences(uuid),public.set_member_message_preferences(boolean,uuid),public.request_member_message(text,uuid),public.decide_member_message(uuid,text,uuid),public.list_member_message_threads(uuid),public.list_member_messages(uuid,uuid),public.send_member_message(uuid,text,uuid),public.read_member_message_thread(uuid,uuid),public.block_member_message_thread(uuid,uuid),public.report_member_message(uuid,text,uuid),public.list_member_message_reports(uuid),public.review_member_message_report(uuid,text,text,uuid) from public,anon,authenticated;
grant execute on function public.get_member_message_preferences(uuid),public.set_member_message_preferences(boolean,uuid),public.request_member_message(text,uuid),public.decide_member_message(uuid,text,uuid),public.list_member_message_threads(uuid),public.list_member_messages(uuid,uuid),public.send_member_message(uuid,text,uuid),public.read_member_message_thread(uuid,uuid),public.block_member_message_thread(uuid,uuid),public.report_member_message(uuid,text,uuid),public.list_member_message_reports(uuid),public.review_member_message_report(uuid,text,text,uuid) to authenticated;
