-- Private, opt-in, in-app discussion activity. No external notifications or follower identity projection.
create table public.followed_discussions (
 follower_id uuid not null references auth.users(id) on delete cascade,
 post_id uuid not null references public.community_posts(id) on delete cascade,
 followed_at timestamptz not null default clock_timestamp(),
 last_seen_at timestamptz not null default clock_timestamp(),
 primary key(follower_id,post_id)
);
create index followed_discussions_post_idx on public.followed_discussions(post_id,follower_id);
alter table public.followed_discussions enable row level security;
revoke all on public.followed_discussions from public,anon,authenticated;
create function public.set_discussion_follow(p_post uuid,p_follow boolean,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); owner_id uuid;
begin
 if p_follow is null then raise exception 'Invalid preference';end if;
 if not p_follow then delete from public.followed_discussions where follower_id=actor and post_id=p_post;return;end if;
 select author_id into owner_id from public.community_posts where id=p_post for update;
 if not found or owner_id=actor then raise exception 'Post unavailable';end if;
 perform public.community_lock_pair(actor,owner_id);
 if not public.community_post_visible(p_post,actor) then raise exception 'Post unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text||':follow-discussions',0));
 if exists(select 1 from public.followed_discussions where follower_id=actor and post_id=p_post) then return;end if;
 if (select count(*) from public.followed_discussions where follower_id=actor)>=100 then raise exception 'Follow limit reached';end if;
 insert into public.followed_discussions(follower_id,post_id) values(actor,p_post);
end $$;
create function public.get_discussion_follow(p_post uuid,p_expected_actor uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 return public.community_post_visible(p_post,actor) and exists(select 1 from public.followed_discussions where follower_id=actor and post_id=p_post);
end $$;
create function public.list_followed_discussions(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(q) order by q."followedAt" desc,q."postId"),'[]'::jsonb) into result from (
 select f.post_id as "postId",p.title,p.topic,f.followed_at as "followedAt",a.unread,a.through
 from public.followed_discussions f join public.community_posts p on p.id=f.post_id
 cross join lateral (select count(*) as unread,max(r.created_at) as through from public.community_responses r
 where r.post_id=f.post_id and r.created_at>f.last_seen_at and r.author_id<>actor and public.community_response_can_read(r.id,actor)) a
 where f.follower_id=actor and public.community_post_visible(f.post_id,actor)
 order by f.followed_at desc,f.post_id limit 100) q;
 return result;
end $$;
-- The cutoff is the latest update actually projected to the viewer, not an unconditional mark-through-now.
create function public.read_followed_discussion(p_post uuid,p_through timestamptz,p_expected_actor uuid) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 if p_through is null or p_through>clock_timestamp() or not public.community_post_visible(p_post,actor) then raise exception 'Post unavailable';end if;
 update public.followed_discussions set last_seen_at=greatest(last_seen_at,p_through)
 where follower_id=actor and post_id=p_post;
 if not found then raise exception 'Post unavailable';end if;
end $$;
-- Revoke a follow after a privacy boundary changes; previous follows do not silently resume.
create function public.drop_inaccessible_discussion_follows() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='community_blocks' then
  delete from public.followed_discussions f using public.community_posts p where f.post_id=p.id and
  ((f.follower_id=new.blocker_id and p.author_id=new.blocked_id) or (f.follower_id=new.blocked_id and p.author_id=new.blocker_id));
 elsif tg_table_name='community_mutes' then
  delete from public.followed_discussions f using public.community_posts p where f.post_id=p.id and f.follower_id=new.muter_id and p.author_id=new.muted_id;
 elsif tg_table_name='community_invitations' then
  if tg_op='DELETE' then
   delete from public.followed_discussions where post_id=old.post_id and follower_id=old.recipient_id;
  elsif old.status='accepted' and new.status<>'accepted' then
   delete from public.followed_discussions where post_id=new.post_id and follower_id=new.recipient_id;
  end if;
 elsif tg_table_name='community_posts' and new.status<>'published' then
  delete from public.followed_discussions where post_id=new.id;
 end if;
 return null;
end $$;
revoke all on function public.drop_inaccessible_discussion_follows() from public,anon,authenticated;
create trigger discussion_follow_block after insert on public.community_blocks for each row execute function public.drop_inaccessible_discussion_follows();
create trigger discussion_follow_mute after insert on public.community_mutes for each row execute function public.drop_inaccessible_discussion_follows();
create trigger discussion_follow_invite after update of status or delete on public.community_invitations for each row execute function public.drop_inaccessible_discussion_follows();
create trigger discussion_follow_removed after update of status on public.community_posts for each row execute function public.drop_inaccessible_discussion_follows();
revoke all on function public.set_discussion_follow(uuid,boolean,uuid),public.get_discussion_follow(uuid,uuid),public.list_followed_discussions(uuid),public.read_followed_discussion(uuid,timestamptz,uuid) from public,anon,authenticated;
grant execute on function public.set_discussion_follow(uuid,boolean,uuid),public.get_discussion_follow(uuid,uuid),public.list_followed_discussions(uuid),public.read_followed_discussion(uuid,timestamptz,uuid) to authenticated;
