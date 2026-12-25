-- Development-only bounded provider discovery and staff queues. Legacy RPCs are retained.
create function public.list_verified_providers_page(p_category text,p_search text,p_accepting_only boolean,p_saved_only boolean,p_expected_actor uuid,p_after_name text,p_after_id uuid,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; page_size integer:=least(greatest(coalesce(p_limit,26),1),51);
begin
 if auth.uid() is distinct from p_expected_actor then raise exception 'Account changed';end if;
 if (p_after_name is null)<>(p_after_id is null) then raise exception 'Invalid collection cursor';end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."displayName" collate pg_catalog."C",rows.id),'[]'::jsonb) into result from (
 select a.id,a.category,a.display_name as "displayName",a.focus,a.location,a.accepting_new as "acceptingNew",a.contact_url as "contactUrl",a.verified_until as "verifiedUntil",
 public.provider_request_available(a.id) and (auth.uid() is null or (a.user_id<>auth.uid() and not public.community_is_blocked(auth.uid(),a.user_id))) as "allowsRequests",
 exists(select 1 from public.saved_providers s where s.provider_id=a.id and s.user_id=auth.uid()) as saved
 from public.provider_applications a where a.status='approved' and a.verified_until>now() and a.reviewed_by is not null
 and (p_category is null or a.category=p_category) and (not coalesce(p_accepting_only,false) or a.accepting_new)
 and (p_search is null or position(lower(p_search) in lower(a.display_name||' '||a.focus||' '||a.location))>0)
 and (not coalesce(p_saved_only,false) or exists(select 1 from public.saved_providers s where s.provider_id=a.id and s.user_id=auth.uid()))
 and (p_after_name is null or (a.display_name collate pg_catalog."C",a.id)>(p_after_name collate pg_catalog."C",p_after_id))
 order by a.display_name collate pg_catalog."C",a.id limit page_size) rows;
 return result;
end;
$$;

create function public.list_provider_review_queue_page(p_expected_actor uuid,p_pending_only boolean,p_after_at timestamptz,p_after_id uuid,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); page_size integer:=public.collection_page_limit(p_after_at,p_after_id,p_limit); result jsonb;
begin
 if not public.platform_has_role(actor,'provider_reviewer') then raise exception 'Staff access required'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."updatedAt",rows.id),'[]'::jsonb) into result from (
 select id,category,display_name as "displayName",focus,location,accepting_new as "acceptingNew",contact_url as "contactUrl",credential_reference as "credentialReference",status,verified_until as "verifiedUntil",updated_at as "updatedAt"
 from public.provider_applications where status in ('pending','approved','suspended') and (not coalesce(p_pending_only,true) or status='pending') and user_id<>actor and (p_after_at is null or (updated_at,id)>(p_after_at,p_after_id)) order by updated_at,id limit page_size) rows;
 return result;
end; $$;

create function public.list_moderation_queue_page(p_expected_actor uuid,p_after_at timestamptz,p_after_id uuid,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); page_size integer:=public.collection_page_limit(p_after_at,p_after_id,p_limit); result jsonb;
begin
 if not public.platform_has_role(actor,'moderator') then raise exception 'Staff access required'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt",rows.id),'[]'::jsonb) into result from (
 select r.id,r.reason,r.created_at as "createdAt",case when r.response_id is null then 'post' else 'response' end as kind,
 coalesce(c.body,p.body) as body,coalesce(c.public_label,i.public_label) as "publicLabel"
 from public.community_reports r left join public.community_posts p on p.id=r.post_id left join public.post_identity_snapshots i on i.post_id=p.id
 left join public.community_responses c on c.id=r.response_id where r.status='pending' and (p_after_at is null or (r.created_at,r.id)>(p_after_at,p_after_id)) order by r.created_at,r.id limit page_size) rows;
 return result;
end; $$;

create function public.list_member_message_reports_page(p_expected_actor uuid,p_after_at timestamptz,p_after_id uuid,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor); page_size integer:=public.collection_page_limit(p_after_at,p_after_id,p_limit); result jsonb;
begin
 if not public.platform_has_role(actor,'moderator') then raise exception 'Staff access required'; end if;
 select coalesce(jsonb_agg(to_jsonb(rows) order by rows."createdAt",rows.id),'[]'::jsonb) into result from
 (select r.id,r.reason,r.created_at as "createdAt",case when m.status='published' then m.body else null end as body,
 case when m.sender_id=t.requester_id then t.requester_label else t.recipient_label end as "publicLabel"
 from public.member_message_reports r join public.member_messages m on m.id=r.message_id join public.member_message_threads t on t.id=m.thread_id
 where r.status='pending' and (p_after_at is null or (r.created_at,r.id)>(p_after_at,p_after_id)) order by r.created_at,r.id limit page_size) rows;
 return result;
end; $$;

revoke all on function public.list_verified_providers_page(text,text,boolean,boolean,uuid,text,uuid,integer) from public,anon,authenticated;
grant execute on function public.list_verified_providers_page(text,text,boolean,boolean,uuid,text,uuid,integer) to anon,authenticated;
revoke all on function public.list_provider_review_queue_page(uuid,boolean,timestamptz,uuid,integer),public.list_moderation_queue_page(uuid,timestamptz,uuid,integer),public.list_member_message_reports_page(uuid,timestamptz,uuid,integer) from public,anon,authenticated;
grant execute on function public.list_provider_review_queue_page(uuid,boolean,timestamptz,uuid,integer),public.list_moderation_queue_page(uuid,timestamptz,uuid,integer),public.list_member_message_reports_page(uuid,timestamptz,uuid,integer) to authenticated;

create index provider_directory_page_idx on public.provider_applications(display_name collate pg_catalog."C",id) where status='approved';
create index provider_review_page_idx on public.provider_applications(updated_at,id) where status in ('pending','approved','suspended');
create index community_report_page_idx on public.community_reports(created_at,id) where status='pending';
create index member_report_page_idx on public.member_message_reports(created_at,id) where status='pending';
