-- Structured, account-scoped support requests. Not appointments, clinical records or payments.
create table public.provider_request_preferences (
 provider_id uuid primary key references public.provider_applications(id) on delete cascade,
 allow_requests boolean not null default false
);
create table public.provider_support_requests (
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.provider_applications(id) on delete cascade,
 requester_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('availability','introductory_consultation')),
 time_preference text not null check(time_preference in ('flexible','weekday','weekend')),
 status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create unique index support_request_open_pair on public.provider_support_requests(provider_id,requester_id) where status in ('pending','accepted');
create index support_request_requester on public.provider_support_requests(requester_id, created_at desc);
alter table public.provider_request_preferences enable row level security;
alter table public.provider_support_requests enable row level security;
revoke all on public.provider_request_preferences,public.provider_support_requests from public,anon,authenticated;
create function public.provider_request_available(pid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.provider_applications a join public.provider_request_preferences p on p.provider_id=a.id
 where a.id=pid and a.status='approved' and a.verified_until>now() and a.reviewed_by is not null and a.accepting_new and p.allow_requests);
$$;
revoke all on function public.provider_request_available(uuid) from public,anon,authenticated;
create function public.provider_request_settings(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 return coalesce((select jsonb_build_object('eligible',a.status='approved' and a.verified_until>now() and a.reviewed_by is not null and a.accepting_new,
 'allowRequests',coalesce(p.allow_requests,false)) from public.provider_applications a left join public.provider_request_preferences p on p.provider_id=a.id where a.user_id=actor),
 '{"eligible":false,"allowRequests":false}'::jsonb);
end $$;
create function public.set_provider_request_settings(p_allow boolean,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); a public.provider_applications%rowtype;
begin
 if p_allow is null then raise exception 'Invalid preference'; end if;
 select * into a from public.provider_applications where user_id=actor for update;
 if not found or (p_allow and (a.status<>'approved' or a.verified_until is null or a.verified_until<=now() or a.reviewed_by is null or not a.accepting_new)) then raise exception 'Provider unavailable'; end if;
 insert into public.provider_request_preferences(provider_id,allow_requests) values(a.id,p_allow)
 on conflict(provider_id) do update set allow_requests=excluded.allow_requests;
 if not p_allow then update public.provider_support_requests set status='cancelled',updated_at=now() where provider_id=a.id and status='pending'; end if;
end $$;
create function public.request_provider_support(p_provider uuid,p_kind text,p_time text,p_expected_actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); a public.provider_applications%rowtype; rid uuid;
begin
 if p_kind is null or p_kind not in ('availability','introductory_consultation') or p_time is null or p_time not in ('flexible','weekday','weekend') then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text||':provider_request',0));
 select * into a from public.provider_applications where id=p_provider;
 if not found then raise exception 'Provider unavailable'; end if;
 perform public.community_lock_pair(actor,a.user_id);
 select * into a from public.provider_applications where id=p_provider for update;
 if not found or actor=a.user_id or not public.provider_request_available(p_provider) or public.community_is_blocked(actor,a.user_id) then raise exception 'Provider unavailable'; end if;
 if (select count(*) from public.provider_support_requests where requester_id=actor and created_at>now()-interval '1 day')>=5 then raise exception 'Request limit reached'; end if;
 if exists(select 1 from public.provider_support_requests where provider_id=p_provider and requester_id=actor and status in ('pending','accepted')) then raise exception 'An open request already exists'; end if;
 insert into public.provider_support_requests(provider_id,requester_id,kind,time_preference) values(p_provider,actor,p_kind,p_time) returning id into rid;
 return rid;
end $$;
create function public.list_provider_support_requests(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(r) order by r."updatedAt" desc),'[]'::jsonb) into result from (
 select q.id,case when q.requester_id=actor then 'outgoing' else 'incoming' end as direction,
 case when q.requester_id=actor and a.status='approved' and a.verified_until>now() and a.reviewed_by is not null then a.display_name when q.requester_id=actor then 'Unavailable provider' else 'Member inquiry' end as "displayName",
 q.kind,q.time_preference as "timePreference",case when q.status in ('pending','accepted') and (a.status<>'approved' or a.verified_until is null or a.verified_until<=now() or a.reviewed_by is null) then 'cancelled' else q.status end as status,
 q.created_at as "createdAt",q.updated_at as "updatedAt"
 from public.provider_support_requests q join public.provider_applications a on a.id=q.provider_id
 where actor in(q.requester_id,a.user_id) and not public.community_is_blocked(q.requester_id,a.user_id)
 order by q.updated_at desc limit 100) r;
 return result;
end $$;
create function public.decide_provider_support_request(p_request uuid,p_decision text,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); q public.provider_support_requests%rowtype; a public.provider_applications%rowtype; pid uuid;
begin
 select provider_id into pid from public.provider_support_requests where id=p_request;
 select * into a from public.provider_applications where id=pid;
 select * into q from public.provider_support_requests where id=p_request;
 if not found or actor not in(q.requester_id,a.user_id) then raise exception 'Request unavailable'; end if;
 perform public.community_lock_pair(q.requester_id,a.user_id);
 select * into a from public.provider_applications where id=pid for update;
 select * into q from public.provider_support_requests where id=p_request for update;
 if not found or actor not in(q.requester_id,a.user_id) or public.community_is_blocked(q.requester_id,a.user_id) then raise exception 'Request unavailable'; end if;
 if p_decision='cancelled' and q.status in ('pending','accepted') then null;
 elsif actor=a.user_id and p_decision in ('accepted','declined') and q.status='pending' and public.provider_request_available(a.id) then null;
 else raise exception 'Request unavailable'; end if;
 update public.provider_support_requests set status=p_decision,updated_at=now() where id=q.id;
end $$;
-- Cancel rather than revive requests after provider approval is withdrawn.
create function public.cancel_unavailable_provider_requests() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.verified_until is not null and old.verified_until<=now() or new.status<>'approved' or new.verified_until is null or new.verified_until<=now() or new.reviewed_by is null then
  update public.provider_support_requests set status='cancelled',updated_at=now() where provider_id=new.id and status in ('pending','accepted');
  update public.provider_request_preferences set allow_requests=false where provider_id=new.id;
 elsif not new.accepting_new then
  update public.provider_support_requests set status='cancelled',updated_at=now() where provider_id=new.id and status='pending';
 end if;
 return new;
end $$;
revoke all on function public.cancel_unavailable_provider_requests() from public,anon,authenticated;
create trigger provider_status_cancels_requests after update on public.provider_applications for each row execute function public.cancel_unavailable_provider_requests();
create function public.close_blocked_provider_requests() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update public.provider_support_requests q set status='cancelled',updated_at=now()
 from public.provider_applications a where a.id=q.provider_id and q.status in ('pending','accepted')
 and ((q.requester_id=new.blocker_id and a.user_id=new.blocked_id) or (q.requester_id=new.blocked_id and a.user_id=new.blocker_id));
 return new;
end $$;
revoke all on function public.close_blocked_provider_requests() from public,anon,authenticated;
create trigger community_block_closes_provider_requests after insert on public.community_blocks for each row execute function public.close_blocked_provider_requests();
-- Public directory exposes only a boolean opt-in on currently verified listings.
create or replace function public.list_verified_providers(p_category text default null,p_search text default null,p_accepting_only boolean default false,p_saved_only boolean default false) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."displayName"),'[]'::jsonb) from (
 select a.id,a.category,a.display_name as "displayName",a.focus,a.location,a.accepting_new as "acceptingNew",a.contact_url as "contactUrl",a.verified_until as "verifiedUntil",
 public.provider_request_available(a.id) and (auth.uid() is null or (a.user_id<>auth.uid() and not public.community_is_blocked(auth.uid(),a.user_id))) as "allowsRequests",
 exists(select 1 from public.saved_providers s where s.provider_id=a.id and s.user_id=auth.uid()) as saved
 from public.provider_applications a where a.status='approved' and a.verified_until>now() and a.reviewed_by is not null
 and (p_category is null or a.category=p_category) and (not coalesce(p_accepting_only,false) or a.accepting_new)
 and (p_search is null or position(lower(p_search) in lower(a.display_name||' '||a.focus||' '||a.location))>0)
 and (not coalesce(p_saved_only,false) or exists(select 1 from public.saved_providers s where s.provider_id=a.id and s.user_id=auth.uid()))
 order by a.display_name limit 100) rows;
$$;
revoke all on function public.provider_request_settings(uuid),public.set_provider_request_settings(boolean,uuid),public.request_provider_support(uuid,text,text,uuid),public.list_provider_support_requests(uuid),public.decide_provider_support_request(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.provider_request_settings(uuid),public.set_provider_request_settings(boolean,uuid),public.request_provider_support(uuid,text,text,uuid),public.list_provider_support_requests(uuid),public.decide_provider_support_request(uuid,text,uuid) to authenticated;
