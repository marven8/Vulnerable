-- Community publishing and response foundation. Apply only to a disposable dev database until reviewed.
create table public.community_posts (
  id uuid primary key references public.post_identity_snapshots(post_id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000 and body ~ '[^[:space:]]'),
  topic text check (topic is null or topic in ('Life changes','Relationships','Family','Work and goals','Emotional support','Personal growth')),
  audience text not null check (audience in ('community','limited')),
  allowed_responses text[] not null default '{}'
    check (cardinality(allowed_responses) <= 3 and array_position(allowed_responses,null) is null and allowed_responses <@ array['support','perspective','advice']::text[]),
  status text not null default 'published' check (status in ('published','removed')),
  created_at timestamptz not null default now()
);
create index community_posts_feed_idx on public.community_posts(status,created_at desc,id desc);
create index community_posts_author_idx on public.community_posts(author_id);
create table public.community_invitations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  recipient_label text not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined','revoked')),
  created_at timestamptz not null default now(),
  unique(post_id,recipient_id)
);
create index community_invitations_recipient_idx on public.community_invitations(recipient_id,status);
create table public.community_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  created_at timestamptz not null default now(),
  unique(blocker_id,blocked_id), check(blocker_id<>blocked_id)
);
create index community_blocks_reverse_idx on public.community_blocks(blocked_id,blocker_id);
create table public.community_responses (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000 and body ~ '[^[:space:]]'),
  response_type text not null check(response_type in ('support','perspective','advice')),
  identity_mode text not null check(identity_mode in ('anonymous','pseudonymous','personal')),
  public_label text not null check(char_length(public_label) between 1 and 50),
  created_at timestamptz not null default now(),
  status text not null default 'published' check(status in ('published','removed')),
  check(identity_mode <> 'anonymous' or public_label='Anonymous')
);
create index community_responses_post_idx on public.community_responses(post_id,status,created_at,id);
create table public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  post_id uuid references public.community_posts(id) on delete cascade,
  response_id uuid references public.community_responses(id) on delete cascade,
  reason text not null check(reason in ('harassment','safety','spam','other')),
  created_at timestamptz not null default now(),
  check((post_id is not null)::int+(response_id is not null)::int=1)
);
create unique index community_report_post_once on public.community_reports(reporter_id,post_id) where post_id is not null;
create unique index community_report_response_once on public.community_reports(reporter_id,response_id) where response_id is not null;
create table public.community_notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  support boolean not null default false,
  perspective boolean not null default false,
  advice boolean not null default false
);
create table public.community_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  response_id uuid not null unique references public.community_responses(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index community_notifications_recipient_idx on public.community_notifications(recipient_id,created_at desc);
-- Raw rows include account identifiers. Deny all client table operations, even authenticated.
-- Trusted RPCs derive the actor exclusively from auth.uid() and project only permitted fields.
alter table public.community_posts enable row level security;
alter table public.community_invitations enable row level security;
alter table public.community_blocks enable row level security;
alter table public.community_responses enable row level security;
alter table public.community_reports enable row level security;
alter table public.community_notification_preferences enable row level security;
alter table public.community_notifications enable row level security;
revoke all on public.community_posts,public.community_invitations,public.community_blocks,public.community_responses,public.community_reports,public.community_notification_preferences,public.community_notifications from public,anon,authenticated;

create function public.community_is_blocked(a uuid,b uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.community_blocks x where (x.blocker_id=a and x.blocked_id=b) or (x.blocker_id=b and x.blocked_id=a));
$$;
-- Serialize permissions-changing operations on the same pair of accounts.
create function public.community_lock_pair(a uuid,b uuid) returns void
language sql security definer set search_path='' as $$
 select pg_advisory_xact_lock(hashtextextended(least(a,b)::text||':'||greatest(a,b)::text,0));
$$;
revoke all on function public.community_lock_pair(uuid,uuid) from public,anon,authenticated;
create function public.community_can_read(pid uuid,viewer uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.community_posts p where p.id=pid and p.status='published'
 and not public.community_is_blocked(p.author_id,viewer)
 and (p.author_id=viewer or p.audience='community' or exists(select 1 from public.community_invitations i where i.post_id=p.id and i.recipient_id=viewer and i.status='accepted')));
$$;
create function public.community_label(actor uuid,mode text) returns text
language plpgsql stable security definer set search_path='' as $$
declare label text;
begin
 if mode='anonymous' then return 'Anonymous'; end if;
 if mode='pseudonymous' then
   select p.username into label from public.profiles p where p.user_id=actor;
   if label is null then raise exception 'Set a username in your profile before posting pseudonymously'; end if;
   return label;
 end if;
 if mode='personal' then
   select nullif(btrim(p.display_name),'') into label from public.profiles p where p.user_id=actor;
   return coalesce(label,'Community member');
 end if;
 raise exception 'Invalid identity mode';
end $$;
revoke all on function public.community_is_blocked(uuid,uuid),public.community_can_read(uuid,uuid),public.community_label(uuid,text) from public,anon,authenticated;

create function public.publish_community_post(p_body text,p_topic text,p_audience text,p_mode text,p_allowed text[],p_expected_actor uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); pid uuid:=gen_random_uuid(); label text;
begin
 if actor is null then raise exception 'Sign in required'; end if;
 if p_expected_actor is not null and actor<>p_expected_actor then raise exception 'Account changed'; end if;
 label:=public.community_label(actor,p_mode);
 insert into public.post_identity_snapshots(post_id,author_id,identity_mode,public_label,public_photo_url)
 values(pid,actor,p_mode,label,null);
 insert into public.community_posts(id,author_id,body,topic,audience,allowed_responses)
 values(pid,actor,btrim(p_body),p_topic,p_audience,p_allowed);
 return pid;
end $$;

create function public.list_community_posts(p_topic text default null,p_limit integer default 50) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt" desc,rows.id desc),'[]'::jsonb)
 from (
 select p.id,p.body,p.topic,p.audience,p.allowed_responses as "allowedResponses",
 s.identity_mode as "identityMode",s.public_label as "publicLabel",p.created_at as "createdAt",
 coalesce(p.author_id=auth.uid(),false) as "isMine",
 (select count(*) from public.community_responses r where r.post_id=p.id and r.status='published' and not public.community_is_blocked(r.author_id,auth.uid())) as "responseCount"
 from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id and s.author_id=p.author_id
 where public.community_can_read(p.id,auth.uid()) and (p_topic is null or p.topic=p_topic)
 order by p.created_at desc,p.id desc limit least(greatest(coalesce(p_limit,50),1),100)
 ) rows;
$$;

create function public.get_community_post(p_post uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',p.id,'body',p.body,'topic',p.topic,'audience',p.audience,'allowedResponses',p.allowed_responses,'identityMode',s.identity_mode,'publicLabel',s.public_label,'createdAt',p.created_at,'isMine',coalesce(p.author_id=auth.uid(),false),'responseCount',
 (select count(*) from public.community_responses r where r.post_id=p.id and r.status='published' and not public.community_is_blocked(r.author_id,auth.uid())))
 from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id and s.author_id=p.author_id where p.id=p_post and public.community_can_read(p.id,auth.uid());
$$;
revoke all on function public.get_community_post(uuid) from public,anon,authenticated;
grant execute on function public.get_community_post(uuid) to anon,authenticated;

create function public.remove_community_post(p_post uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.community_posts set status='removed' where id=p_post and author_id=auth.uid() and status='published';
 if not found then raise exception 'Post unavailable'; end if;
end $$;

create function public.invite_community_member(p_post uuid,p_username text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); recipient uuid; label text;
begin
 perform 1 from public.community_posts where id=p_post and author_id=actor and status='published' and audience='limited' for update;
 if not found then raise exception 'Limited post unavailable'; end if;
 -- Only an exact visible pseudonym can be invited. No lookup of private accounts by email or UUID.
 select p.user_id,p.username into recipient,label from public.profiles p where p.username=lower(btrim(p_username)) and p.identity_mode='pseudonymous' and p.visibility in ('members','public');
 if recipient is null or recipient=actor then raise exception 'This member cannot be invited'; end if;
 perform public.community_lock_pair(actor,recipient);
 if public.community_is_blocked(actor,recipient) then raise exception 'This member cannot be invited'; end if;
 insert into public.community_invitations(post_id,recipient_id,recipient_label) values(p_post,recipient,label)
 on conflict(post_id,recipient_id) do update set status='pending',recipient_label=excluded.recipient_label,created_at=now()
 where public.community_invitations.status in ('declined','revoked');
end $$;
create function public.list_community_invitations() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'postId',i.post_id,'label',case when p.author_id=auth.uid() then i.recipient_label else s.public_label end,'status',i.status,'incoming',i.recipient_id=auth.uid(),'createdAt',i.created_at) order by i.created_at desc),'[]'::jsonb)
 from public.community_invitations i join public.community_posts p on p.id=i.post_id join public.post_identity_snapshots s on s.post_id=p.id
 where p.status='published' and (i.recipient_id=auth.uid() or p.author_id=auth.uid()) and not public.community_is_blocked(p.author_id,i.recipient_id);
$$;
create function public.decide_community_invitation(p_invitation uuid,p_decision text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); i public.community_invitations%rowtype; p public.community_posts%rowtype; target uuid;
begin
 if actor is null then raise exception 'Sign in required'; end if;
 select post_id into target from public.community_invitations where id=p_invitation;
 select * into p from public.community_posts where id=target for update;
 if not found or p.status<>'published' then raise exception 'Invitation unavailable'; end if;
 select * into i from public.community_invitations where id=p_invitation;
 if not found then raise exception 'Invitation unavailable'; end if;
 perform public.community_lock_pair(p.author_id,i.recipient_id);
 select * into i from public.community_invitations where id=p_invitation for update;
 if not found then raise exception 'Invitation unavailable'; end if;
 if p_decision='revoked' and p.author_id=actor and i.status in ('pending','accepted') then
   update public.community_invitations set status='revoked' where id=i.id; return;
 end if;
 if i.recipient_id<>actor or i.status<>'pending' or p_decision not in ('accepted','declined') or public.community_is_blocked(p.author_id,actor) then raise exception 'Invitation unavailable'; end if;
 update public.community_invitations set status=p_decision where id=i.id;
end $$;

create function public.publish_community_response(p_post uuid,p_body text,p_type text,p_mode text,p_expected_actor uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); p public.community_posts%rowtype; rid uuid;
begin
 if actor is null then raise exception 'Sign in required'; end if;
 if p_expected_actor is not null and actor<>p_expected_actor then raise exception 'Account changed'; end if;
 select * into p from public.community_posts where id=p_post for update;
 if not found then raise exception 'Post unavailable'; end if;
 perform public.community_lock_pair(p.author_id,actor);
 if not public.community_can_read(p_post,actor) then raise exception 'Post unavailable'; end if;
 if p_type is null or not (p_type=any(p.allowed_responses)) then raise exception 'This response type is not invited'; end if;
 insert into public.community_responses(post_id,author_id,body,response_type,identity_mode,public_label)
 values(p_post,actor,btrim(p_body),p_type,p_mode,public.community_label(actor,p_mode)) returning id into rid;
 if p.author_id<>actor and exists(select 1 from public.community_notification_preferences n where n.user_id=p.author_id and
 (case p_type when 'support' then n.support when 'perspective' then n.perspective else n.advice end)) then
   insert into public.community_notifications(recipient_id,response_id) values(p.author_id,rid);
 end if;
 return rid;
end $$;
create function public.list_community_responses(p_post uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt",rows.id),'[]'::jsonb) from
 (select r.id,r.body,r.response_type as "responseType",r.identity_mode as "identityMode",r.public_label as "publicLabel",r.created_at as "createdAt",coalesce(r.author_id=auth.uid(),false) as "isMine"
 from public.community_responses r where r.post_id=p_post and r.status='published' and public.community_can_read(p_post,auth.uid()) and not public.community_is_blocked(r.author_id,auth.uid()) order by r.created_at,r.id limit 100) rows;
$$;
create function public.remove_community_response(p_response uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.community_responses set status='removed' where id=p_response and author_id=auth.uid() and status='published';
 if not found then raise exception 'Response unavailable'; end if;
end $$;

create function public.block_community_author(p_post uuid,p_response uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target uuid; label text;
begin
 if actor is null or not public.community_can_read(p_post,actor) then raise exception 'Content unavailable'; end if;
 if p_response is null then
   select p.author_id,s.public_label into target,label from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id where p.id=p_post;
 else
   select r.author_id,r.public_label into target,label from public.community_responses r where r.id=p_response and r.post_id=p_post and r.status='published' and not public.community_is_blocked(r.author_id,actor);
 end if;
 if target is null or target=actor then raise exception 'Content unavailable'; end if;
 perform public.community_lock_pair(actor,target);
 insert into public.community_blocks(blocker_id,blocked_id,label) values(actor,target,label) on conflict(blocker_id,blocked_id) do nothing;
 -- Revoke limited-audience invitations in both directions; unblock does not restore earlier access.
 update public.community_invitations i set status='revoked' from public.community_posts p where p.id=i.post_id
 and ((p.author_id=actor and i.recipient_id=target) or (p.author_id=target and i.recipient_id=actor)) and i.status in ('pending','accepted');
end $$;
create function public.list_community_blocks() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'createdAt',created_at) order by created_at desc),'[]'::jsonb) from public.community_blocks where blocker_id=auth.uid();
$$;
create function public.unblock_community_author(p_block uuid) returns void
language plpgsql security definer set search_path='' as $$
begin delete from public.community_blocks where id=p_block and blocker_id=auth.uid(); if not found then raise exception 'Block unavailable'; end if; end $$;
create function public.report_community_content(p_post uuid,p_response uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or not public.community_can_read(p_post,actor) then raise exception 'Content unavailable'; end if;
 if p_response is null then
   if exists(select 1 from public.community_posts p where p.id=p_post and p.author_id=actor) then raise exception 'Cannot report your own post'; end if;
   insert into public.community_reports(reporter_id,post_id,reason) values(actor,p_post,p_reason) on conflict do nothing;
 else
   if not exists(select 1 from public.community_responses r where r.id=p_response and r.post_id=p_post and r.status='published' and r.author_id<>actor and not public.community_is_blocked(r.author_id,actor)) then raise exception 'Content unavailable'; end if;
   insert into public.community_reports(reporter_id,response_id,reason) values(actor,p_response,p_reason) on conflict do nothing;
 end if;
end $$;

create function public.get_community_notification_preferences() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('support',support,'perspective',perspective,'advice',advice) from public.community_notification_preferences where user_id=auth.uid()),'{"support":false,"perspective":false,"advice":false}'::jsonb);
$$;
create function public.set_community_notification_preferences(p_support boolean,p_perspective boolean,p_advice boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 insert into public.community_notification_preferences(user_id,support,perspective,advice) values(auth.uid(),p_support,p_perspective,p_advice)
 on conflict(user_id) do update set support=excluded.support,perspective=excluded.perspective,advice=excluded.advice;
end $$;
create function public.list_community_notifications() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt" desc),'[]'::jsonb) from
 (select n.id,r.post_id as "postId",r.response_type as "responseType",n.created_at as "createdAt",n.read_at as "readAt" from public.community_notifications n join public.community_responses r on r.id=n.response_id
 where n.recipient_id=auth.uid() and r.status='published' and public.community_can_read(r.post_id,auth.uid()) and not public.community_is_blocked(r.author_id,auth.uid()) order by n.created_at desc limit 100) rows;
$$;
create function public.read_community_notification(p_notification uuid) returns void
language plpgsql security definer set search_path='' as $$
begin update public.community_notifications set read_at=coalesce(read_at,now()) where id=p_notification and recipient_id=auth.uid(); if not found then raise exception 'Notification unavailable'; end if; end $$;

-- Explicit allowlist. PostgreSQL functions grant PUBLIC execute by default.
revoke all on function public.publish_community_post(text,text,text,text,text[],uuid),public.list_community_posts(text,integer),public.remove_community_post(uuid),
public.invite_community_member(uuid,text),public.list_community_invitations(),public.decide_community_invitation(uuid,text),
public.publish_community_response(uuid,text,text,text,uuid),public.list_community_responses(uuid),public.remove_community_response(uuid),
public.block_community_author(uuid,uuid),public.list_community_blocks(),public.unblock_community_author(uuid),public.report_community_content(uuid,uuid,text),
public.get_community_notification_preferences(),public.set_community_notification_preferences(boolean,boolean,boolean),public.list_community_notifications(),public.read_community_notification(uuid) from public,anon,authenticated;
grant execute on function public.list_community_posts(text,integer),public.list_community_responses(uuid) to anon,authenticated;
grant execute on function public.publish_community_post(text,text,text,text,text[],uuid),public.remove_community_post(uuid),
public.invite_community_member(uuid,text),public.list_community_invitations(),public.decide_community_invitation(uuid,text),
public.publish_community_response(uuid,text,text,text,uuid),public.remove_community_response(uuid),
public.block_community_author(uuid,uuid),public.list_community_blocks(),public.unblock_community_author(uuid),public.report_community_content(uuid,uuid,text),
public.get_community_notification_preferences(),public.set_community_notification_preferences(boolean,boolean,boolean),public.list_community_notifications(),public.read_community_notification(uuid) to authenticated;
