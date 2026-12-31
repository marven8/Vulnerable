-- Synthetic large collections, same-timestamp ties, scoped counts, and revoked access.
begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data)
select ('37000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'collection-'||n||'@example.test','authenticated','authenticated',
 '{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'::jsonb
from generate_series(1,109) n;
set local role authenticated;
set local request.jwt.claim.sub='37000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"37000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('test.collection_post',public.publish_community_post('Collection fixture',null,'community','anonymous',array['support'],auth.uid())::text,true);
select set_config('test.collection_limited',public.publish_community_post('Limited fixture',null,'limited','anonymous',array['support'],auth.uid())::text,true);
reset role;
insert into public.community_responses(id,post_id,author_id,body,response_type,identity_mode,public_label,created_at)
select ('37100000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,current_setting('test.collection_post')::uuid,'37000000-0000-4000-8000-000000000002',
 'Synthetic root '||n,'support','anonymous','Anonymous','2026-01-01Z'::timestamptz from generate_series(1,125) n;
insert into public.community_responses(post_id,parent_response_id,author_id,body,response_type,identity_mode,public_label,created_at)
select current_setting('test.collection_post')::uuid,'37100000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000002',
 'Synthetic reply '||n,'support','anonymous','Anonymous','2026-01-01Z'::timestamptz from generate_series(1,36) n;
insert into public.community_notifications(recipient_id,response_id,created_at)
select '37000000-0000-4000-8000-000000000001',id,'2026-01-01Z'::timestamptz from public.community_responses where post_id=current_setting('test.collection_post')::uuid;
insert into public.community_drafts(author_id,body,audience,identity_mode,allowed_responses,updated_at)
select '37000000-0000-4000-8000-000000000001','Synthetic draft '||n,'community','anonymous',array['support'],'2026-01-01Z'::timestamptz from generate_series(1,112) n;
insert into public.member_message_threads(id,requester_id,recipient_id,requester_label,recipient_label,status,updated_at) values
('37200000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000002','Fixture owner','Fixture peer','accepted','2026-01-01Z');
insert into public.member_message_threads(requester_id,recipient_id,requester_label,recipient_label,status,updated_at)
select id,'37000000-0000-4000-8000-000000000001','Fixture peer','Fixture owner','pending','2026-01-01Z'
from auth.users where email like 'collection-%@example.test' and id>'37000000-0000-4000-8000-000000000003';
insert into public.member_messages(thread_id,sender_id,body,created_at)
select '37200000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000002','Synthetic message '||n,'2026-01-01Z'::timestamptz from generate_series(1,106) n;
insert into public.provider_applications(id,user_id,category,display_name,focus,location,credential_reference,accepting_new,status,reviewed_by,verified_until)
values('37300000-0000-4000-8000-000000000001','37000000-0000-4000-8000-000000000001','peer','Fixture Provider','Fixture focus','Online','Fixture only',true,'approved','37000000-0000-4000-8000-000000000003',now()+interval '1 day');
insert into public.provider_support_requests(provider_id,requester_id,kind,time_preference,status,updated_at)
select '37300000-0000-4000-8000-000000000001',id,'availability','flexible','pending','2026-01-01Z'
from auth.users where email like 'collection-%@example.test' and id>'37000000-0000-4000-8000-000000000003';

set local role authenticated;
set local request.jwt.claim.sub='37000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"37000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
declare page jsonb; item jsonb; at_cursor timestamptz; id_cursor uuid; seen uuid[]; category text; stamp text; expected integer;
begin
 -- Every list is traversed to exhaustion without duplicates, with identical timestamps.
 foreach category in array array['roots','replies','notices','drafts','threads','messages','providers'] loop
  at_cursor:=null;id_cursor:=null;seen:='{}';
  stamp:=case when category in ('drafts','threads','providers') then 'updatedAt' else 'createdAt' end;
  expected:=case category when 'roots' then 125 when 'replies' then 36 when 'notices' then 161 when 'drafts' then 112 when 'threads' then 107 when 'messages' then 106 else 106 end;
  loop
   page:=case category
    when 'roots' then public.list_community_response_page(current_setting('test.collection_post')::uuid,null,at_cursor,id_cursor,25,null)
    when 'replies' then public.list_community_response_page(current_setting('test.collection_post')::uuid,'37100000-0000-4000-8000-000000000001',at_cursor,id_cursor,10,null)
    when 'notices' then public.list_community_notifications_page(auth.uid(),at_cursor,id_cursor,25)
    when 'drafts' then public.list_community_drafts_page(auth.uid(),at_cursor,id_cursor,25)
    when 'threads' then public.list_member_message_threads_page(auth.uid(),at_cursor,id_cursor,25,null)
    when 'messages' then public.list_member_messages_page('37200000-0000-4000-8000-000000000001',auth.uid(),at_cursor,id_cursor,25)
    else public.list_provider_support_requests_page(auth.uid(),at_cursor,id_cursor,25) end;
   exit when jsonb_array_length(page)=0;
   if jsonb_array_length(page)>(case when category='replies' then 10 else 25 end) then raise exception 'Unbounded page: %',category;end if;
   for item in select value from jsonb_array_elements(page) loop
    if (item->>'id')::uuid=any(seen) then raise exception 'Duplicate %',category;end if;
    if item ?| array['authorId','author_id','senderId','sender_id','requesterId','recipientId','user_id','email'] then raise exception 'Private identity exposed: %',category;end if;
    id_cursor:=(item->>'id')::uuid;at_cursor:=(item->>stamp)::timestamptz;seen:=array_append(seen,id_cursor);
   end loop;
  end loop;
  if cardinality(seen)<>expected then raise exception 'Incomplete %: % vs %',category,cardinality(seen),expected;end if;
 end loop;
 page:=public.list_community_response_page(current_setting('test.collection_post')::uuid,null,null,null,26,'37100000-0000-4000-8000-000000000001');
 if jsonb_array_length(page)<>1 or jsonb_array_length(page->0->'replies')<>11 then raise exception 'Focused root or bounded reply preview failed';end if;
 page:=public.list_member_message_threads_page(auth.uid(),null,null,26,'37200000-0000-4000-8000-000000000001');
 if jsonb_array_length(page)<>1 or page->0->>'unread'<>'106' then raise exception 'Focused thread or unread count incorrect';end if;
 if jsonb_array_length(public.list_community_drafts_page(auth.uid(),null,null,999))<>51 then raise exception 'Server page cap failed';end if;
 begin perform public.list_community_drafts_page(auth.uid(),now(),null,25);raise exception 'Invalid cursor accepted';
 exception when raise_exception then if sqlerrm<>'Invalid collection cursor' then raise;end if;end;
 page:=public.get_member_activity_summary(auth.uid());
 if page->'summary'<>'{"responses":161,"messages":0,"requests":0,"support":0}'::jsonb then raise exception 'Opt-out or response count wrong: %',page;end if;
 perform public.set_activity_preference('messages',true,auth.uid());
 perform public.set_activity_preference('providers',true,auth.uid());
 page:=public.get_member_activity_summary(auth.uid());
 if page->'summary'<>'{"responses":161,"messages":106,"requests":106,"support":106}'::jsonb then raise exception 'Aggregate truncated: %',page;end if;
end $$;

set local request.jwt.claim.sub='37000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"37000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_drafts_page(auth.uid(),null,null,26))<>0 or jsonb_array_length(public.list_community_notifications_page(auth.uid(),null,null,26))<>0
 or jsonb_array_length(public.list_member_message_threads_page(auth.uid(),null,null,26,'37200000-0000-4000-8000-000000000001'))<>0
 or jsonb_array_length(public.list_provider_support_requests_page(auth.uid(),null,null,26))<>0 then raise exception 'Outsider saw private collection';end if;
 begin perform public.list_member_messages_page('37200000-0000-4000-8000-000000000001',auth.uid(),null,null,26);raise exception 'Outsider accessed history';
 exception when raise_exception then if sqlerrm<>'Conversation unavailable' then raise;end if;end;
 begin perform public.get_member_activity_summary('37000000-0000-4000-8000-000000000001');raise exception 'Spoofed summary';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise;end if;end;
end $$;
reset role;
update public.community_responses set status='removed' where id='37100000-0000-4000-8000-000000000001';
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ begin
 if jsonb_array_length(public.list_community_response_page(current_setting('test.collection_limited')::uuid,null,null,null,26,null))<>0 then raise exception 'Guest saw limited content';end if;
 begin perform public.list_community_response_page(current_setting('test.collection_post')::uuid,'37100000-0000-4000-8000-000000000001',null,null,11,null);raise exception 'Removed root still accessible';
 exception when raise_exception then if sqlerrm<>'Response unavailable' then raise;end if;end;
 if has_function_privilege('anon','public.get_member_activity_summary(uuid)','EXECUTE') or has_function_privilege('anon','public.list_member_messages_page(uuid,uuid,timestamptz,uuid,integer)','EXECUTE') or has_function_privilege('authenticated','public.collection_page_limit(timestamptz,uuid,integer)','EXECUTE') then raise exception 'Private function exposed';end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='37000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"37000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin
 if public.get_member_activity_summary(auth.uid())->'summary'->>'responses'<>'124' then raise exception 'Removed parent or orphan replies included in totals';end if;
end $$;
select public.block_member_message_thread('37200000-0000-4000-8000-000000000001',auth.uid());
do $$ begin
 if public.get_member_activity_summary(auth.uid())->'summary'<>'{"responses":0,"messages":0,"requests":106,"support":106}'::jsonb then raise exception 'Blocked data included in totals';end if;
 begin perform public.list_member_messages_page('37200000-0000-4000-8000-000000000001',auth.uid(),'2026-01-01Z',gen_random_uuid(),26);raise exception 'Blocked older page visible';
 exception when raise_exception then if sqlerrm<>'Conversation unavailable' then raise;end if;end;
end $$;
rollback;
select 'PASS: seven paged collections, tied timestamps, scoped totals, opt-outs and revocation' as result;
