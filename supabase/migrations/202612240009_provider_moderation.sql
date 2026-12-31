-- Staff assignment is an administrative operation outside the mobile app. No automatic staff role is seeded.
create table public.platform_staff (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check(role in ('moderator','provider_reviewer')),
  primary key(user_id,role)
);
alter table public.platform_staff enable row level security;
revoke all on public.platform_staff from public,anon,authenticated;
create function public.platform_has_role(actor uuid,required_role text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.platform_staff s where s.user_id=actor and s.role=required_role);
$$;
revoke all on function public.platform_has_role(uuid,text) from public,anon,authenticated;
create function public.get_platform_capabilities() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('moderator',public.platform_has_role(auth.uid(),'moderator'),'providerReviewer',public.platform_has_role(auth.uid(),'provider_reviewer'));
$$;

alter table public.community_reports add column status text not null default 'pending' check(status in ('pending','dismissed','removed'));
alter table public.community_reports add column reviewed_at timestamptz;
create table public.moderation_actions (
 id uuid primary key default gen_random_uuid(),
 report_id uuid not null,
 reviewer_id uuid references auth.users(id) on delete set null,
 decision text not null check(decision in ('dismissed','removed')),
 note text not null check(char_length(note) between 1 and 500),
 created_at timestamptz not null default now()
);
alter table public.moderation_actions enable row level security;
revoke all on public.moderation_actions from public,anon,authenticated;
create function public.list_moderation_queue() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.platform_has_role(auth.uid(),'moderator') then raise exception 'Staff access required'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt"),'[]'::jsonb) into result from (
 select r.id,r.reason,r.created_at as "createdAt",case when r.response_id is null then 'post' else 'response' end as kind,
 coalesce(c.body,p.body) as body,coalesce(c.public_label,i.public_label) as "publicLabel"
 from public.community_reports r left join public.community_posts p on p.id=r.post_id left join public.post_identity_snapshots i on i.post_id=p.id
 left join public.community_responses c on c.id=r.response_id where r.status='pending' order by r.created_at limit 100) rows;
 return result;
end $$;
create function public.review_community_report(p_report uuid,p_decision text,p_note text,p_expected_actor uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); r public.community_reports%rowtype;
begin
 if p_expected_actor is not null and actor is distinct from p_expected_actor then raise exception 'Account changed'; end if;
 if not public.platform_has_role(actor,'moderator') then raise exception 'Staff access required'; end if;
 if p_decision not in ('dismissed','removed') or p_note is null or btrim(p_note)='' then raise exception 'Review decision and note required'; end if;
 select * into r from public.community_reports where id=p_report and status='pending' for update;
 if not found then raise exception 'Report unavailable'; end if;
 if p_decision='removed' then
  if r.post_id is not null then update public.community_posts set status='removed' where id=r.post_id;
  else update public.community_responses set status='removed' where id=r.response_id; end if;
 end if;
 update public.community_reports set status=p_decision,reviewed_at=now() where id=r.id;
 insert into public.moderation_actions(report_id,reviewer_id,decision,note) values(r.id,actor,p_decision,btrim(p_note));
end $$;

create table public.provider_applications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references auth.users(id) on delete cascade,
 category text not null check(category in ('licensed','coach','peer','other')),
 display_name text not null check(char_length(display_name) between 1 and 80 and display_name ~ '[^[:space:]]'),
 focus text not null check(char_length(focus) between 1 and 500 and focus ~ '[^[:space:]]'),
 location text not null check(char_length(location) between 1 and 120 and location ~ '[^[:space:]]'),
 accepting_new boolean not null default false,
 contact_url text check(contact_url is null or (char_length(contact_url)<=500 and contact_url ~ '^https://[^[:space:]@]+$')),
 credential_reference text not null check(char_length(credential_reference) between 1 and 300 and credential_reference ~ '[^[:space:]]'),
 status text not null default 'pending' check(status in ('pending','approved','rejected','suspended')),
 verified_until timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 updated_at timestamptz not null default now(),
 check(status<>'approved' or verified_until is not null)
);
create index provider_public_idx on public.provider_applications(status,verified_until,category);
create table public.provider_review_actions (
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null,
 reviewer_id uuid references auth.users(id) on delete set null,
 decision text not null check(decision in ('approved','rejected','suspended')),
 evidence_note text not null check(char_length(evidence_note) between 1 and 500),
 verified_until timestamptz,
 created_at timestamptz not null default now()
);
create table public.saved_providers (
 user_id uuid not null references auth.users(id) on delete cascade,
 provider_id uuid not null references public.provider_applications(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,provider_id)
);
alter table public.provider_applications enable row level security;
alter table public.provider_review_actions enable row level security;
alter table public.saved_providers enable row level security;
revoke all on public.provider_applications,public.provider_review_actions,public.saved_providers from public,anon,authenticated;

create function public.submit_provider_application(p_category text,p_name text,p_focus text,p_location text,p_accepting boolean,p_contact_url text,p_credential text,p_expected_actor uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); pid uuid;
begin
 if actor is null then raise exception 'Sign in required'; end if;
 if p_expected_actor is not null and actor is distinct from p_expected_actor then raise exception 'Account changed'; end if;
 insert into public.provider_applications(user_id,category,display_name,focus,location,accepting_new,contact_url,credential_reference)
 values(actor,p_category,btrim(p_name),btrim(p_focus),btrim(p_location),p_accepting,nullif(btrim(p_contact_url),''),btrim(p_credential))
 on conflict(user_id) do update set category=excluded.category,display_name=excluded.display_name,focus=excluded.focus,location=excluded.location,accepting_new=excluded.accepting_new,contact_url=excluded.contact_url,credential_reference=excluded.credential_reference,status='pending',verified_until=null,reviewed_by=null,updated_at=now()
 where public.provider_applications.status<>'suspended'
 returning id into pid;
 if pid is null then raise exception 'Suspended applications require staff review'; end if;
 return pid;
end $$;
create function public.get_own_provider_application() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',id,'category',category,'displayName',display_name,'focus',focus,'location',location,'acceptingNew',accepting_new,'contactUrl',contact_url,'credentialReference',credential_reference,'status',status,'verifiedUntil',verified_until)
 from public.provider_applications where user_id=auth.uid();
$$;
create function public.list_provider_review_queue() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.platform_has_role(auth.uid(),'provider_reviewer') then raise exception 'Staff access required'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."updatedAt"),'[]'::jsonb) into result from (
 select id,category,display_name as "displayName",focus,location,accepting_new as "acceptingNew",contact_url as "contactUrl",credential_reference as "credentialReference",status,verified_until as "verifiedUntil",updated_at as "updatedAt"
 from public.provider_applications where status in ('pending','approved','suspended') and user_id<>auth.uid() order by updated_at limit 100) rows;
 return result;
end $$;
create function public.review_provider_application(p_application uuid,p_decision text,p_verified_until timestamptz,p_evidence_note text,p_expected_actor uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); p public.provider_applications%rowtype;
begin
 if p_expected_actor is not null and actor is distinct from p_expected_actor then raise exception 'Account changed'; end if;
 if not public.platform_has_role(actor,'provider_reviewer') then raise exception 'Staff access required'; end if;
 if p_decision not in ('approved','rejected','suspended') or p_evidence_note is null or btrim(p_evidence_note)='' then raise exception 'Independent review evidence is required'; end if;
 if p_decision='approved' and (p_verified_until is null or p_verified_until<=now() or p_verified_until>now()+interval '2 years') then raise exception 'Provide a valid credential expiry or recheck date within two years'; end if;
 select * into p from public.provider_applications where id=p_application and user_id<>actor for update;
 if not found then raise exception 'Application unavailable'; end if;
 update public.provider_applications set status=p_decision,verified_until=case when p_decision='approved' then p_verified_until else null end,reviewed_by=actor,updated_at=now() where id=p.id;
 insert into public.provider_review_actions(application_id,reviewer_id,decision,evidence_note,verified_until)
 values(p.id,actor,p_decision,btrim(p_evidence_note),case when p_decision='approved' then p_verified_until else null end);
end $$;
create function public.list_verified_providers(p_category text default null,p_search text default null,p_accepting_only boolean default false,p_saved_only boolean default false) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."displayName"),'[]'::jsonb) from (
 select a.id,a.category,a.display_name as "displayName",a.focus,a.location,a.accepting_new as "acceptingNew",a.contact_url as "contactUrl",a.verified_until as "verifiedUntil",
 exists(select 1 from public.saved_providers s where s.provider_id=a.id and s.user_id=auth.uid()) as saved
 from public.provider_applications a where a.status='approved' and a.verified_until>now() and a.reviewed_by is not null
 and (p_category is null or a.category=p_category) and (not coalesce(p_accepting_only,false) or a.accepting_new)
 and (p_search is null or position(lower(p_search) in lower(a.display_name||' '||a.focus||' '||a.location))>0)
 and (not coalesce(p_saved_only,false) or exists(select 1 from public.saved_providers s where s.provider_id=a.id and s.user_id=auth.uid()))
 order by a.display_name limit 100) rows;
$$;
create function public.set_saved_provider(p_provider uuid,p_saved boolean,p_expected_actor uuid default null) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if p_expected_actor is not null and auth.uid() is distinct from p_expected_actor then raise exception 'Account changed'; end if;
 if p_saved then
  if not exists(select 1 from public.provider_applications a where a.id=p_provider and a.status='approved' and a.verified_until>now() and a.reviewed_by is not null) then raise exception 'Provider unavailable'; end if;
  insert into public.saved_providers(user_id,provider_id) values(auth.uid(),p_provider) on conflict do nothing;
 else delete from public.saved_providers where user_id=auth.uid() and provider_id=p_provider; end if;
end $$;
revoke all on function public.get_platform_capabilities(),public.list_moderation_queue(),public.review_community_report(uuid,text,text,uuid),public.submit_provider_application(text,text,text,text,boolean,text,text,uuid),public.get_own_provider_application(),public.list_provider_review_queue(),public.review_provider_application(uuid,text,timestamptz,text,uuid),public.list_verified_providers(text,text,boolean,boolean),public.set_saved_provider(uuid,boolean,uuid) from public,anon,authenticated;
grant execute on function public.list_verified_providers(text,text,boolean,boolean) to anon,authenticated;
grant execute on function public.get_platform_capabilities(),public.list_moderation_queue(),public.review_community_report(uuid,text,text,uuid),public.submit_provider_application(text,text,text,text,boolean,text,text,uuid),public.get_own_provider_application(),public.list_provider_review_queue(),public.review_provider_application(uuid,text,timestamptz,text,uuid),public.set_saved_provider(uuid,boolean,uuid) to authenticated;
