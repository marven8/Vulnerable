-- Disposable fixtures only. Traverse every bounded directory and staff queue.
begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data)
select ('39000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'staff-page-'||n||'@example.test','authenticated','authenticated',
 '{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'::jsonb
from generate_series(1,216) n;
insert into public.platform_staff(user_id,role) values
 ('39000000-0000-4000-8000-000000000001','moderator'),('39000000-0000-4000-8000-000000000001','provider_reviewer');
insert into public.provider_applications(id,user_id,category,display_name,focus,location,credential_reference,accepting_new,status,reviewed_by,verified_until,updated_at)
select ('39100000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,('39000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 'peer','Tied provider name','Fixture focus','Online','Private fixture',true,case when n<=110 then 'approved' else 'pending' end,
 case when n<=110 then '39000000-0000-4000-8000-000000000001'::uuid end,case when n<=110 then now()+interval '1 day' end,'2026-01-01Z'::timestamptz
from generate_series(5,216) n;
insert into public.saved_providers(user_id,provider_id) values('39000000-0000-4000-8000-000000000002','39100000-0000-4000-8000-000000000005');

set local role authenticated;
set local request.jwt.claim.sub='39000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"39000000-0000-4000-8000-000000000003","role":"authenticated"}';
select set_config('test.staff_page_post',public.publish_community_post('Staff queue fixture',null,'community','anonymous',array['support'],auth.uid())::text,true);
reset role;
insert into public.community_reports(reporter_id,post_id,reason,created_at)
select ('39000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,current_setting('test.staff_page_post')::uuid,'other','2026-01-01Z'
from generate_series(5,110) n;
insert into public.member_message_threads(id,requester_id,recipient_id,requester_label,recipient_label,status)
values('39200000-0000-4000-8000-000000000001','39000000-0000-4000-8000-000000000003','39000000-0000-4000-8000-000000000004','Sender','Receiver','accepted');
insert into public.member_messages(id,thread_id,sender_id,body,created_at)
select ('39300000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'39200000-0000-4000-8000-000000000001','39000000-0000-4000-8000-000000000003','Synthetic report message '||n,'2026-01-01Z'
from generate_series(5,110) n;
insert into public.member_message_reports(message_id,reporter_id,reason,created_at)
select id,'39000000-0000-4000-8000-000000000004','other','2026-01-01Z' from public.member_messages where thread_id='39200000-0000-4000-8000-000000000001';

set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$
declare page jsonb; item jsonb; name_cursor text; id_cursor uuid; seen uuid[]:='{}';
begin
 loop
  page:=public.list_verified_providers_page('peer','Fixture focus',true,false,null,name_cursor,id_cursor,17);
  exit when jsonb_array_length(page)=0;
  for item in select * from jsonb_array_elements(page) loop
   if (item->>'id')::uuid=any(seen) or item ?| array['credentialReference','user_id','reviewed_by'] then raise exception 'Duplicate or private directory projection'; end if;
   seen:=array_append(seen,(item->>'id')::uuid);name_cursor:=item->>'displayName';id_cursor:=(item->>'id')::uuid;
  end loop;
  if cardinality(seen)>106 then raise exception 'Unexpected directory rows'; end if;
 end loop;
 if cardinality(seen)<>106 then raise exception 'Incomplete provider directory: %',cardinality(seen);end if;
 if jsonb_array_length(public.list_verified_providers_page(null,null,false,false,null,null,null,999))<>51 then raise exception 'Unbounded directory page';end if;
 if has_function_privilege('anon','public.list_provider_review_queue_page(uuid,boolean,timestamptz,uuid,integer)','EXECUTE') or has_function_privilege('anon','public.list_moderation_queue_page(uuid,timestamptz,uuid,integer)','EXECUTE') or has_function_privilege('anon','public.list_member_message_reports_page(uuid,timestamptz,uuid,integer)','EXECUTE') then raise exception 'Guest queue exposure'; end if;
end $$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub='39000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"39000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_verified_providers_page('peer',null,true,true,auth.uid(),null,null,26))<>1 then raise exception 'Saved filter broken'; end if;
 if jsonb_array_length(public.list_verified_providers_page('licensed',null,true,false,auth.uid(),null,null,26))<>0 then raise exception 'Category filter broken';end if;
 begin perform public.list_verified_providers_page(null,null,false,false,null,null,null,26);raise exception 'Expected actor omitted'; exception when raise_exception then if sqlerrm<>'Account changed' then raise;end if;end;
 begin perform public.list_verified_providers_page(null,null,false,false,auth.uid(),'cursor',null,26);raise exception 'Incomplete cursor accepted'; exception when raise_exception then if sqlerrm<>'Invalid collection cursor' then raise;end if;end;
 begin perform public.list_provider_review_queue_page(auth.uid(),true,null,null,26);raise exception 'Nonstaff provider queue exposed';exception when raise_exception then if sqlerrm<>'Staff access required' then raise;end if;end;
 begin perform public.list_moderation_queue_page(auth.uid(),null,null,26);raise exception 'Nonstaff community queue exposed';exception when raise_exception then if sqlerrm<>'Staff access required' then raise;end if;end;
 begin perform public.list_member_message_reports_page(auth.uid(),null,null,26);raise exception 'Nonstaff message queue exposed';exception when raise_exception then if sqlerrm<>'Staff access required' then raise;end if;end;
end $$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub='39000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"39000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
declare page jsonb; item jsonb; at_cursor timestamptz; id_cursor uuid; seen uuid[]; queue text; expected integer;
begin
 foreach queue in array array['pending','all','community','message'] loop
  at_cursor:=null;id_cursor:=null;seen:='{}';expected:=case when queue='all' then 212 else 106 end;
  loop
   page:=case queue when 'pending' then public.list_provider_review_queue_page(auth.uid(),true,at_cursor,id_cursor,17)
   when 'all' then public.list_provider_review_queue_page(auth.uid(),false,at_cursor,id_cursor,17)
   when 'community' then public.list_moderation_queue_page(auth.uid(),at_cursor,id_cursor,17)
   else public.list_member_message_reports_page(auth.uid(),at_cursor,id_cursor,17) end;
   exit when jsonb_array_length(page)=0;
   for item in select * from jsonb_array_elements(page) loop
    if (item->>'id')::uuid=any(seen) then raise exception 'Duplicate in %',queue;end if;
    if queue='pending' and item->>'status'<>'pending' then raise exception 'Nonpending entry crowded pending queue';end if;
    if item ?| array['user_id','reporter_id','sender_id','thread_id','email'] then raise exception 'Private identifier exposed';end if;
    seen:=array_append(seen,(item->>'id')::uuid);at_cursor:=(item->>case when queue in ('pending','all') then 'updatedAt' else 'createdAt' end)::timestamptz;
    id_cursor:=(item->>'id')::uuid;
   end loop;
   if cardinality(seen)>expected then raise exception 'Unexpected queue rows';end if;
  end loop;
  if cardinality(seen)<>expected then raise exception 'Incomplete % queue: %',queue,cardinality(seen);end if;
 end loop;
 begin perform public.list_moderation_queue_page('39000000-0000-4000-8000-000000000002',null,null,26);raise exception 'Wrong actor';exception when raise_exception then if sqlerrm<>'Account changed' then raise;end if;end;
end $$;
reset role;
delete from public.platform_staff where user_id='39000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
 begin perform public.list_provider_review_queue_page(auth.uid(),true,'2026-01-01Z','39100000-0000-4000-8000-000000000111',26);raise exception 'Revoked staff continuation accepted';exception when raise_exception then if sqlerrm<>'Staff access required' then raise;end if;end;
 begin perform public.list_moderation_queue_page(auth.uid(),'2026-01-01Z','39100000-0000-4000-8000-000000000111',26);raise exception 'Revoked staff continuation accepted';exception when raise_exception then if sqlerrm<>'Staff access required' then raise;end if;end;
 begin perform public.list_member_message_reports_page(auth.uid(),'2026-01-01Z','39100000-0000-4000-8000-000000000111',26);raise exception 'Revoked staff continuation accepted';exception when raise_exception then if sqlerrm<>'Staff access required' then raise;end if;end;
end $$;
rollback;
