-- Additive development migration. Do not apply to a hosted project until reviewed.
alter table public.community_posts add column title text check(title is null or (char_length(title) between 1 and 100 and title ~ '[^[:space:]]'));
alter table public.community_posts add column updated_at timestamptz;
update public.community_posts set updated_at=created_at;
alter table public.community_posts alter column updated_at set default now(),alter column updated_at set not null;
alter table public.community_posts add column revision integer not null default 1 check(revision>=1);

create table public.community_drafts (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id) on delete cascade,
 title text check(title is null or (char_length(title) between 1 and 100 and title ~ '[^[:space:]]')),
 body text not null check(char_length(body)<=2000),
 topic text check(topic is null or topic in ('Life changes','Relationships','Family','Work and goals','Emotional support','Personal growth')),
 audience text not null check(audience in ('community','limited')),
 identity_mode text not null check(identity_mode in ('anonymous','pseudonymous','personal')),
 allowed_responses text[] not null check(cardinality(allowed_responses)<=3 and array_position(allowed_responses,null) is null and allowed_responses <@ array['support','perspective','advice']::text[]),
 revision integer not null default 1 check(revision>=1),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(title is not null or body ~ '[^[:space:]]')
);
create index community_drafts_author_idx on public.community_drafts(author_id,updated_at desc);
alter table public.community_drafts enable row level security;
revoke all on public.community_drafts from public,anon,authenticated;

create function public.community_require_actor(expected uuid) returns uuid
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null then raise exception 'Sign in required'; end if;
 if expected is null or actor<>expected then raise exception 'Account changed'; end if;
 return actor;
end $$;
revoke all on function public.community_require_actor(uuid) from public,anon,authenticated;

create function public.save_community_draft(p_draft uuid,p_revision integer,p_title text,p_body text,p_topic text,p_audience text,p_mode text,p_allowed text[],p_expected_actor uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); d public.community_drafts%rowtype;
begin
 if p_draft is null then
  insert into public.community_drafts(author_id,title,body,topic,audience,identity_mode,allowed_responses)
   values(actor,nullif(btrim(p_title),''),btrim(p_body),p_topic,p_audience,p_mode,p_allowed) returning * into d;
 else
  update public.community_drafts set title=nullif(btrim(p_title),''),body=btrim(p_body),topic=p_topic,audience=p_audience,identity_mode=p_mode,allowed_responses=p_allowed,revision=revision+1,updated_at=now()
   where id=p_draft and author_id=actor and revision=p_revision returning * into d;
  if not found then raise exception 'Draft unavailable or changed'; end if;
 end if;
 return jsonb_build_object('id',d.id,'revision',d.revision,'updatedAt',d.updated_at);
end $$;

create function public.list_community_drafts(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."updatedAt" desc,rows.id),'[]'::jsonb) into result from
 (select id,title,body,topic,audience,identity_mode as identity,allowed_responses as "allowedResponses",revision,created_at as "createdAt",updated_at as "updatedAt"
  from public.community_drafts where author_id=actor order by updated_at desc,id limit 100) rows;
 return result;
end $$;

create function public.delete_community_draft(p_draft uuid,p_revision integer,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 delete from public.community_drafts where id=p_draft and author_id=actor and revision=p_revision;
 if not found then raise exception 'Draft unavailable or changed'; end if;
end $$;

create function public.publish_community_post_v2(p_title text,p_body text,p_topic text,p_audience text,p_mode text,p_allowed text[],p_draft uuid,p_revision integer,p_expected_actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); pid uuid;
begin
 if p_draft is not null then
  perform 1 from public.community_drafts where id=p_draft and author_id=actor and revision=p_revision for update;
  if not found then raise exception 'Draft unavailable or changed'; end if;
 end if;
 pid:=public.publish_community_post(p_body,p_topic,p_audience,p_mode,p_allowed,actor);
 update public.community_posts set title=nullif(btrim(p_title),'') where id=pid and author_id=actor;
 if p_draft is not null then delete from public.community_drafts where id=p_draft and author_id=actor; end if;
 return pid;
end $$;

create function public.edit_community_post(p_post uuid,p_revision integer,p_title text,p_body text,p_topic text,p_expected_actor uuid) returns integer
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); next_revision integer;
begin
 -- Identity snapshots, author, audience and response permissions cannot be edited.
 update public.community_posts set title=nullif(btrim(p_title),''),body=btrim(p_body),topic=p_topic,revision=revision+1,updated_at=now()
 where id=p_post and author_id=actor and status='published' and revision=p_revision returning revision into next_revision;
 if not found then raise exception 'Post unavailable or changed'; end if;
 return next_revision;
end $$;

-- One level of replies, with a database-enforced same-post relationship.
alter table public.community_responses add column parent_response_id uuid;
alter table public.community_responses add constraint community_response_post_key unique(id,post_id);
alter table public.community_responses add constraint community_response_parent_same_post foreign key(parent_response_id,post_id)
 references public.community_responses(id,post_id) on delete cascade;
alter table public.community_responses add constraint community_response_not_self_parent check(parent_response_id is null or parent_response_id<>id);
create index community_response_parent_idx on public.community_responses(parent_response_id);

-- Personal mute is reversible and does not change the other member's visibility.
create table public.community_mutes (
 id uuid primary key default gen_random_uuid(),
 muter_id uuid not null references auth.users(id) on delete cascade,
 muted_id uuid not null references auth.users(id) on delete cascade,
 label text not null,
 created_at timestamptz not null default now(),
 unique(muter_id,muted_id),check(muter_id<>muted_id)
);
alter table public.community_mutes enable row level security;
revoke all on public.community_mutes from public,anon,authenticated;
create function public.community_is_muted(viewer uuid,target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.community_mutes where muter_id=viewer and muted_id=target);
$$;
create function public.community_post_visible(pid uuid,viewer uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.community_posts p where p.id=pid and public.community_can_read(pid,viewer) and not public.community_is_muted(viewer,p.author_id));
$$;
revoke all on function public.community_is_muted(uuid,uuid),public.community_post_visible(uuid,uuid) from public,anon,authenticated;
create function public.community_response_can_read(rid uuid,viewer uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.community_responses r
 where r.id=rid and r.status='published' and public.community_post_visible(r.post_id,viewer)
 and not public.community_is_blocked(r.author_id,viewer) and not public.community_is_muted(viewer,r.author_id)
 and (r.parent_response_id is null or exists(select 1 from public.community_responses p
  where p.id=r.parent_response_id and p.post_id=r.post_id and p.status='published' and p.parent_response_id is null
  and not public.community_is_blocked(p.author_id,viewer) and not public.community_is_muted(viewer,p.author_id))));
$$;
revoke all on function public.community_response_can_read(uuid,uuid) from public,anon,authenticated;

create function public.publish_community_reply(p_post uuid,p_parent uuid,p_body text,p_type text,p_mode text,p_expected_actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); parent public.community_responses%rowtype; pid uuid;
begin
 -- Hold the post lock before reading parent or delegating to the existing policy-checked publisher.
 perform 1 from public.community_posts where id=p_post and status='published' for update;
 if not found or not public.community_can_read(p_post,actor) then raise exception 'Post unavailable'; end if;
 select * into parent from public.community_responses where id=p_parent and post_id=p_post and status='published' and parent_response_id is null for update;
 if not found or not public.community_response_can_read(p_parent,actor) then raise exception 'Response unavailable'; end if;
 pid:=public.publish_community_response(p_post,p_body,p_type,p_mode,actor);
 update public.community_responses set parent_response_id=p_parent where id=pid;
 return pid;
end $$;

create function public.search_community_posts(p_topic text default null,p_query text default null,p_limit integer default 50) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt" desc,rows.id desc),'[]'::jsonb) from (
 select p.id,p.title,p.body,p.topic,p.audience,p.allowed_responses as "allowedResponses",p.revision,
 s.identity_mode as "identityMode",s.public_label as "publicLabel",p.created_at as "createdAt",p.updated_at as "updatedAt",
 coalesce(p.author_id=auth.uid(),false) as "isMine",
 (select count(*) from public.community_responses r where r.post_id=p.id and public.community_response_can_read(r.id,auth.uid())) as "responseCount"
 from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id and s.author_id=p.author_id
 where public.community_post_visible(p.id,auth.uid()) and (p_topic is null or p.topic=p_topic)
 and (nullif(btrim(p_query),'') is null or strpos(lower(concat_ws(' ',p.title,p.body,p.topic,s.public_label)),lower(left(btrim(p_query),100)))>0)
 order by p.created_at desc,p.id desc limit least(greatest(coalesce(p_limit,50),1),100)) rows;
$$;
create or replace function public.list_community_posts(p_topic text default null,p_limit integer default 50) returns jsonb
language sql stable security definer set search_path='' as $$
 select public.search_community_posts(p_topic,null,p_limit);
$$;
create or replace function public.get_community_post(p_post uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',p.id,'title',p.title,'body',p.body,'topic',p.topic,'audience',p.audience,'allowedResponses',p.allowed_responses,
 'identityMode',s.identity_mode,'publicLabel',s.public_label,'createdAt',p.created_at,'updatedAt',p.updated_at,'revision',p.revision,
 'isMine',coalesce(p.author_id=auth.uid(),false),'responseCount',(select count(*) from public.community_responses r where r.post_id=p.id and public.community_response_can_read(r.id,auth.uid())))
 from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id and s.author_id=p.author_id where p.id=p_post and public.community_post_visible(p.id,auth.uid());
$$;

create or replace function public.list_community_responses(p_post uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt",rows.id),'[]'::jsonb) from
 (select r.id,r.parent_response_id as "parentResponseId",r.body,r.response_type as "responseType",r.identity_mode as "identityMode",r.public_label as "publicLabel",r.created_at as "createdAt",coalesce(r.author_id=auth.uid(),false) as "isMine"
 from public.community_responses r where r.post_id=p_post and public.community_response_can_read(r.id,auth.uid()) order by r.created_at,r.id limit 100) rows;
$$;

-- Hide notifications as soon as a parent/response loses visibility.
create or replace function public.list_community_notifications() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt" desc),'[]'::jsonb) from
 (select n.id,r.post_id as "postId",r.response_type as "responseType",n.created_at as "createdAt",n.read_at as "readAt" from public.community_notifications n join public.community_responses r on r.id=n.response_id
 where n.recipient_id=auth.uid() and public.community_response_can_read(r.id,auth.uid()) order by n.created_at desc limit 100) rows;
$$;

revoke all on function public.save_community_draft(uuid,integer,text,text,text,text,text,text[],uuid),public.list_community_drafts(uuid),public.delete_community_draft(uuid,integer,uuid),public.publish_community_post_v2(text,text,text,text,text,text[],uuid,integer,uuid),public.edit_community_post(uuid,integer,text,text,text,uuid),public.publish_community_reply(uuid,uuid,text,text,text,uuid),public.search_community_posts(text,text,integer) from public,anon,authenticated;
grant execute on function public.save_community_draft(uuid,integer,text,text,text,text,text,text[],uuid),public.list_community_drafts(uuid),public.delete_community_draft(uuid,integer,uuid),public.publish_community_post_v2(text,text,text,text,text,text[],uuid,integer,uuid),public.edit_community_post(uuid,integer,text,text,text,uuid),public.publish_community_reply(uuid,uuid,text,text,text,uuid) to authenticated;
grant execute on function public.search_community_posts(text,text,integer) to anon,authenticated;

create function public.mute_community_author(p_post uuid,p_response uuid,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); target uuid; label text;
begin
 if not public.community_post_visible(p_post,actor) then raise exception 'Content unavailable'; end if;
 if p_response is null then
  select p.author_id,s.public_label into target,label from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id where p.id=p_post;
 else
  select r.author_id,r.public_label into target,label from public.community_responses r where r.id=p_response and r.post_id=p_post and public.community_response_can_read(r.id,actor);
 end if;
 if target is null or target=actor then raise exception 'Content unavailable'; end if;
 insert into public.community_mutes(muter_id,muted_id,label) values(actor,target,label) on conflict(muter_id,muted_id) do nothing;
end $$;
create function public.list_community_mutes(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin select coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'createdAt',created_at) order by created_at desc),'[]'::jsonb)
 into result from public.community_mutes where muter_id=actor;
 return result;
end $$;
create function public.unmute_community_author(p_mute uuid,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin delete from public.community_mutes where id=p_mute and muter_id=actor; if not found then raise exception 'Content unavailable'; end if; end $$;
revoke all on function public.mute_community_author(uuid,uuid,uuid),public.list_community_mutes(uuid),public.unmute_community_author(uuid,uuid) from public,anon,authenticated;
grant execute on function public.mute_community_author(uuid,uuid,uuid),public.list_community_mutes(uuid),public.unmute_community_author(uuid,uuid) to authenticated;

-- Reporting and blocking a hidden reply must not reveal its author.
create or replace function public.block_community_author(p_post uuid,p_response uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); target uuid; label text;
begin
 if actor is null or not public.community_can_read(p_post,actor) then raise exception 'Content unavailable'; end if;
 if p_response is null then
   select p.author_id,s.public_label into target,label from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id where p.id=p_post;
 else
   select r.author_id,r.public_label into target,label from public.community_responses r where r.id=p_response and r.post_id=p_post and public.community_response_can_read(r.id,actor);
 end if;
 if target is null or target=actor then raise exception 'Content unavailable'; end if;
 perform public.community_lock_pair(actor,target);
 insert into public.community_blocks(blocker_id,blocked_id,label) values(actor,target,label) on conflict(blocker_id,blocked_id) do nothing;
 -- Revoke limited-audience invitations in both directions; unblock does not restore earlier access.
 update public.community_invitations i set status='revoked' from public.community_posts p where p.id=i.post_id
 and ((p.author_id=actor and i.recipient_id=target) or (p.author_id=target and i.recipient_id=actor)) and i.status in ('pending','accepted');
end $$;
create or replace function public.report_community_content(p_post uuid,p_response uuid,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or not public.community_can_read(p_post,actor) then raise exception 'Content unavailable'; end if;
 if p_response is null then
   if exists(select 1 from public.community_posts p where p.id=p_post and p.author_id=actor) then raise exception 'Cannot report your own post'; end if;
   insert into public.community_reports(reporter_id,post_id,reason) values(actor,p_post,p_reason) on conflict do nothing;
 else
   if not exists(select 1 from public.community_responses r where r.id=p_response and r.post_id=p_post and r.author_id<>actor and public.community_response_can_read(r.id,actor)) then raise exception 'Content unavailable'; end if;
   insert into public.community_reports(reporter_id,response_id,reason) values(actor,p_response,p_reason) on conflict do nothing;
 end if;
end $$;

