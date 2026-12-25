-- Bounded keyset collections, actor-scoped activity counts and safe nested response projection.
-- Development migration only. Legacy list RPCs remain for compatibility.
create function public.collection_page_limit(p_at timestamptz,p_id uuid,p_limit integer) returns integer
language plpgsql immutable set search_path='' as $$
begin
 if (p_at is null)<>(p_id is null) then raise exception 'Invalid collection cursor';end if;
 return least(greatest(coalesce(p_limit,26),1),51);
end $$;
revoke all on function public.collection_page_limit(timestamptz,uuid,integer) from public,anon,authenticated;

create index community_response_group_page_idx on public.community_responses(post_id,parent_response_id,created_at desc,id desc) where status='published';
create index community_notice_page_idx on public.community_notifications(recipient_id,created_at desc,id desc);
create index community_draft_page_idx on public.community_drafts(author_id,updated_at desc,id desc);
create index member_thread_requester_page_idx on public.member_message_threads(requester_id,updated_at desc,id desc);
create index member_thread_recipient_page_idx on public.member_message_threads(recipient_id,updated_at desc,id desc);
create index support_request_page_idx on public.provider_support_requests(requester_id,updated_at desc,id desc);
create index support_provider_page_idx on public.provider_support_requests(provider_id,updated_at desc,id desc);

-- Root responses and replies have independent cursors. A root always carries
-- the most recent 10 visible replies plus a sentinel; no orphan child can be
-- projected. A specific visible root can be refreshed without scanning pages.
create function public.list_community_response_page(p_post uuid,p_parent uuid,p_before_at timestamptz,p_before_id uuid,p_limit integer,p_focus uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare viewer uuid:=auth.uid(); page_size integer:=public.collection_page_limit(p_before_at,p_before_id,p_limit); result jsonb;
begin
 if p_focus is not null and (p_parent is not null or p_before_at is not null) then raise exception 'Invalid collection cursor';end if;
 if not public.community_post_visible(p_post,viewer) then
  if p_before_at is not null or p_parent is not null then raise exception 'Post unavailable';end if;
  return '[]'::jsonb;
 end if;
 if p_parent is not null and not exists(select 1 from public.community_responses r where r.id=p_parent and r.post_id=p_post and r.parent_response_id is null and public.community_response_can_read(r.id,viewer)) then raise exception 'Response unavailable';end if;
 with selected as materialized (
  select r.* from public.community_responses r
  where r.post_id=p_post and r.status='published'
   and ((p_parent is null and r.parent_response_id is null) or r.parent_response_id=p_parent)
   and (p_focus is null or r.id=p_focus)
   and (p_before_at is null or (r.created_at,r.id)<(p_before_at,p_before_id))
   and public.community_response_can_read(r.id,viewer)
  order by r.created_at desc,r.id desc limit page_size
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'parentResponseId',r.parent_response_id,'body',r.body,'responseType',r.response_type,'identityMode',r.identity_mode,'publicLabel',r.public_label,'createdAt',r.created_at,'isMine',coalesce(r.author_id=viewer,false),
  'replies',case when p_parent is not null then '[]'::jsonb else coalesce((select jsonb_agg(to_jsonb(c) order by c."createdAt" desc,c.id desc) from (
   select x.id,x.parent_response_id as "parentResponseId",x.body,x.response_type as "responseType",x.identity_mode as "identityMode",x.public_label as "publicLabel",x.created_at as "createdAt",coalesce(x.author_id=viewer,false) as "isMine"
   from public.community_responses x where x.post_id=p_post and x.parent_response_id=r.id and x.status='published' and public.community_response_can_read(x.id,viewer)
   order by x.created_at desc,x.id desc limit 11) c),'[]'::jsonb) end) order by r.created_at desc,r.id desc),'[]'::jsonb)
 into result from selected r;
 return result;
end $$;
revoke all on function public.list_community_response_page(uuid,uuid,timestamptz,uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.list_community_response_page(uuid,uuid,timestamptz,uuid,integer,uuid) to anon,authenticated;

create function public.list_member_message_threads_page(p_expected_actor uuid,p_before_at timestamptz,p_before_id uuid,p_limit integer,p_focus uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); page_size integer:=public.collection_page_limit(p_before_at,p_before_id,p_limit);result jsonb;
begin
 if p_focus is not null and p_before_at is not null then raise exception 'Invalid collection cursor';end if;
 with selected as materialized (
 select t.* from public.member_message_threads t where actor in(t.requester_id,t.recipient_id)
 and (p_focus is null or t.id=p_focus) and (p_before_at is null or (t.updated_at,t.id)<(p_before_at,p_before_id))
 and public.member_message_can_read(t.id,actor) order by t.updated_at desc,t.id desc limit page_size
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'label',case when t.requester_id=actor then t.recipient_label else t.requester_label end,'status',t.status,'incoming',t.recipient_id=actor,'createdAt',t.created_at,'updatedAt',t.updated_at,
 'unread',(select count(*) from public.member_messages m where m.thread_id=t.id and m.sender_id<>actor and m.status='published' and m.created_at>coalesce(case when actor=t.requester_id then t.requester_read_at else t.recipient_read_at end,'-infinity'::timestamptz))) order by t.updated_at desc,t.id desc),'[]'::jsonb)
 into result from selected t;return result;
end $$;
create function public.list_member_messages_page(p_thread uuid,p_expected_actor uuid,p_before_at timestamptz,p_before_id uuid,p_limit integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);page_size integer:=public.collection_page_limit(p_before_at,p_before_id,p_limit);result jsonb;
begin
 if not public.member_message_can_read(p_thread,actor) then raise exception 'Conversation unavailable';end if;
 select coalesce(jsonb_agg(to_jsonb(r) order by r."createdAt" desc,r.id desc),'[]'::jsonb) into result from (
 select m.id,m.body,m.sender_id=actor as "isMine",m.created_at as "createdAt" from public.member_messages m
 where m.thread_id=p_thread and m.status='published' and (p_before_at is null or (m.created_at,m.id)<(p_before_at,p_before_id))
 order by m.created_at desc,m.id desc limit page_size) r;
 return result;
end $$;
revoke all on function public.list_member_message_threads_page(uuid,timestamptz,uuid,integer,uuid),public.list_member_messages_page(uuid,uuid,timestamptz,uuid,integer) from public,anon,authenticated;
grant execute on function public.list_member_message_threads_page(uuid,timestamptz,uuid,integer,uuid),public.list_member_messages_page(uuid,uuid,timestamptz,uuid,integer) to authenticated;

create function public.list_community_notifications_page(p_expected_actor uuid,p_before_at timestamptz,p_before_id uuid,p_limit integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);page_size integer:=public.collection_page_limit(p_before_at,p_before_id,p_limit);result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(q) order by q."createdAt" desc,q.id desc),'[]'::jsonb) into result from (
 select n.id,r.post_id as "postId",r.response_type as "responseType",n.created_at as "createdAt",n.read_at as "readAt" from public.community_notifications n join public.community_responses r on r.id=n.response_id
 where n.recipient_id=actor and (p_before_at is null or (n.created_at,n.id)<(p_before_at,p_before_id)) and public.community_response_can_read(r.id,actor)
 order by n.created_at desc,n.id desc limit page_size) q;
 return result;
end $$;
create function public.list_community_drafts_page(p_expected_actor uuid,p_before_at timestamptz,p_before_id uuid,p_limit integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);page_size integer:=public.collection_page_limit(p_before_at,p_before_id,p_limit);result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(q) order by q."updatedAt" desc,q.id desc),'[]'::jsonb) into result from (
 select id,title,body,topic,audience,identity_mode as identity,allowed_responses as "allowedResponses",revision,created_at as "createdAt",updated_at as "updatedAt"
 from public.community_drafts where author_id=actor and (p_before_at is null or (updated_at,id)<(p_before_at,p_before_id))
 order by updated_at desc,id desc limit page_size) q;
 return result;
end $$;
create function public.list_provider_support_requests_page(p_expected_actor uuid,p_before_at timestamptz,p_before_id uuid,p_limit integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);page_size integer:=public.collection_page_limit(p_before_at,p_before_id,p_limit);result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(r) order by r."updatedAt" desc,r.id desc),'[]'::jsonb) into result from (
 select q.id,case when q.requester_id=actor then 'outgoing' else 'incoming' end as direction,
 case when q.requester_id=actor and a.status='approved' and a.verified_until>now() and a.reviewed_by is not null then a.display_name when q.requester_id=actor then 'Unavailable provider' else 'Member inquiry' end as "displayName",
 q.kind,q.time_preference as "timePreference",case when q.status in ('pending','accepted') and (a.status<>'approved' or a.verified_until is null or a.verified_until<=now() or a.reviewed_by is null) then 'cancelled' else q.status end as status,
 q.created_at as "createdAt",q.updated_at as "updatedAt"
 from public.provider_support_requests q join public.provider_applications a on a.id=q.provider_id
 where actor in(q.requester_id,a.user_id) and not public.community_is_blocked(q.requester_id,a.user_id)
 and (p_before_at is null or (q.updated_at,q.id)<(p_before_at,p_before_id))
 order by q.updated_at desc,q.id desc limit page_size) r;
 return result;
end $$;
revoke all on function public.list_community_notifications_page(uuid,timestamptz,uuid,integer),public.list_community_drafts_page(uuid,timestamptz,uuid,integer),public.list_provider_support_requests_page(uuid,timestamptz,uuid,integer) from public,anon,authenticated;
grant execute on function public.list_community_notifications_page(uuid,timestamptz,uuid,integer),public.list_community_drafts_page(uuid,timestamptz,uuid,integer),public.list_provider_support_requests_page(uuid,timestamptz,uuid,integer) to authenticated;

-- Count across all visible rows, not just the first 100 of each list.
-- Honor opt-in preferences in the same snapshot and do not query disabled categories.
create function public.get_member_activity_summary(p_expected_actor uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); prefs jsonb:=public.get_activity_preferences(actor);
 response_total bigint; message_total bigint:=0; request_total bigint:=0; support_total bigint:=0;
begin
 select count(*) into response_total from public.community_notifications n where n.recipient_id=actor and n.read_at is null and public.community_response_can_read(n.response_id,actor);
 if (prefs->>'messages')::boolean then
  select count(*) filter(where t.recipient_id=actor and t.status='pending'),coalesce(sum((select count(*) from public.member_messages m where m.thread_id=t.id and m.sender_id<>actor and m.status='published'
   and m.created_at>coalesce(case when actor=t.requester_id then t.requester_read_at else t.recipient_read_at end,'-infinity'::timestamptz))),0)
  into request_total,message_total from public.member_message_threads t where actor in(t.requester_id,t.recipient_id) and public.member_message_can_read(t.id,actor);
 end if;
 if (prefs->>'providers')::boolean then
  select count(*) into support_total from public.provider_support_requests q join public.provider_applications a on a.id=q.provider_id
  where actor in(q.requester_id,a.user_id) and not public.community_is_blocked(q.requester_id,a.user_id)
   and q.status in ('pending','accepted') and a.status='approved' and a.verified_until>now() and a.reviewed_by is not null;
 end if;
 return jsonb_build_object('preferences',prefs,'summary',jsonb_build_object('responses',response_total,'messages',message_total,'requests',request_total,'support',support_total));
end $$;
revoke all on function public.get_member_activity_summary(uuid) from public,anon,authenticated;
grant execute on function public.get_member_activity_summary(uuid) to authenticated;
