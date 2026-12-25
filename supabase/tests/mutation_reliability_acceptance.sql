begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('36000000-0000-4000-8000-000000000001','reliability-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('36000000-0000-4000-8000-000000000002','reliability-reader@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.profiles(user_id,identity_mode,username,visibility) values
('36000000-0000-4000-8000-000000000001','pseudonymous','reliability_owner','members'),
('36000000-0000-4000-8000-000000000002','pseudonymous','reliability_reader','members');
set local role authenticated;
set local request.jwt.claim.sub='36000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"36000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ declare draft jsonb; replay jsonb; payload jsonb; bad jsonb; published jsonb;
begin
 if has_table_privilege('authenticated','public.member_mutation_receipts','SELECT') or has_table_privilege('authenticated','public.member_mutation_receipts','INSERT')
 or has_function_privilege('anon','public.apply_member_mutation(text,uuid,jsonb,uuid)','EXECUTE') then raise exception 'Mutation receipts or execution exposed'; end if;
 payload:='{"title":"Reliability draft","body":"Fixture body","topic":"Life changes","audience":"community","mode":"anonymous","allowed":["support"],"draft":null,"revision":null}';
 draft:=public.apply_member_mutation('save_draft','36aaaaaa-0000-4000-8000-000000000001',payload,auth.uid());
 replay:=public.apply_member_mutation('save_draft','36aaaaaa-0000-4000-8000-000000000001',payload,auth.uid());
 if draft is distinct from replay or jsonb_array_length(public.list_community_drafts(auth.uid()))<>1 then raise exception 'Draft retry duplicated';end if;
 payload:=payload||jsonb_build_object('draft',draft->>'id','revision',1,'body','Changed fixture body');
 draft:=public.apply_member_mutation('save_draft','36aaaaaa-0000-4000-8000-000000000002',payload,auth.uid());
 if draft is distinct from public.apply_member_mutation('save_draft','36aaaaaa-0000-4000-8000-000000000002',payload,auth.uid()) or draft->>'revision'<>'2' then raise exception 'Revision retry failed';end if;
 payload:=payload||jsonb_build_object('revision',2);
 bad:=payload||jsonb_build_object('title',repeat('x',101));
 begin
  perform public.apply_member_mutation('publish_post','36aaaaaa-0000-4000-8000-000000000003',bad,auth.uid());
  raise exception 'Invalid publication succeeded';
 exception when check_violation then null;end;
 if jsonb_array_length(public.list_community_drafts(auth.uid()))<>1 or jsonb_array_length(public.search_community_posts(null,'Changed fixture body'))<>0 then raise exception 'Failed transaction consumed draft or published content';end if;
 published:=public.apply_member_mutation('publish_post','36aaaaaa-0000-4000-8000-000000000003',payload,auth.uid());
 if published is distinct from public.apply_member_mutation('publish_post','36aaaaaa-0000-4000-8000-000000000003',payload,auth.uid()) then raise exception 'Published draft retry failed';end if;
 if jsonb_array_length(public.list_community_drafts(auth.uid()))<>0 or jsonb_array_length(public.search_community_posts(null,'Changed fixture body'))<>1 then raise exception 'Publication duplicated or draft not consumed';end if;
 begin
  perform public.apply_member_mutation('publish_post','36aaaaaa-0000-4000-8000-000000000003',payload||'{"title":"different"}',auth.uid());
  raise exception 'Changed payload accepted';
 exception when raise_exception then if sqlerrm<>'Request key already used for different content' then raise;end if;end;
 begin
  perform public.apply_member_mutation('publish_post','36aaaaaa-0000-4000-8000-000000000004',payload,'36000000-0000-4000-8000-000000000002');
  raise exception 'Wrong account accepted';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise;end if;end;
 perform set_config('test.replay_post',published#>>'{}',true);
end $$;
select public.set_community_notification_preferences(true,false,false);
-- All timestamps tie in this transaction. The UUID is the required tiebreaker.
do $$ begin
 for i in 1..76 loop
  perform public.publish_community_post('feed-stress-token '||i,'Life changes','community','anonymous',array[]::text[],auth.uid());
 end loop;
 perform public.publish_community_post('feed-stress-token limited','Life changes','limited','anonymous',array[]::text[],auth.uid());
end $$;
select public.set_member_message_preferences(true,auth.uid());
reset role;
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ declare p jsonb; cursor_at timestamptz;cursor_id uuid;seen uuid[]:='{}';row jsonb;
begin
 loop
  p:=public.search_community_posts_page('Life changes','feed-stress-token',cursor_at,cursor_id,25);
  exit when jsonb_array_length(p)=0;
  for row in select value from jsonb_array_elements(p) loop
   if (row->>'id')::uuid=any(seen) or row->>'audience'<>'community' or row ?| array['author_id','authorId','user_id','email'] then raise exception 'Duplicate or unsafe feed projection';end if;
   seen:=array_append(seen,(row->>'id')::uuid);
   cursor_at:=(row->>'createdAt')::timestamptz;cursor_id:=(row->>'id')::uuid;
  end loop;
 end loop;
 if cardinality(seen)<>76 then raise exception 'Feed pages lost visible rows: %',cardinality(seen);end if;
 if jsonb_array_length(public.search_community_posts_page('Family','feed-stress-token',null,null,1000))<>0 then raise exception 'Topic filter bypassed';end if;
 if jsonb_array_length(public.search_community_posts_page('Life changes','feed-stress-token',null,null,1000))<>51 then raise exception 'Page limit not bounded';end if;
 begin
  perform public.search_community_posts_page(null,null,now(),null,25);raise exception 'Invalid cursor accepted';
 exception when raise_exception then if sqlerrm<>'Invalid feed page cursor' then raise;end if;end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='36000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"36000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ declare payload jsonb; result jsonb; first jsonb;
begin
 payload:=jsonb_build_object('post',current_setting('test.replay_post'),'parent',null,'body','Root fixture','type','support','mode','anonymous');
 first:=public.apply_member_mutation('publish_response','36aaaaaa-0000-4000-8000-000000000003',payload,auth.uid());
 if first is distinct from public.apply_member_mutation('publish_response','36aaaaaa-0000-4000-8000-000000000003',payload,auth.uid()) then raise exception 'Response replay not scoped to actor';end if;
 payload:=payload||jsonb_build_object('parent',first#>>'{}','body','Nested fixture');
 result:=public.apply_member_mutation('publish_response','36aaaaaa-0000-4000-8000-000000000005',payload,auth.uid());
 if result is distinct from public.apply_member_mutation('publish_response','36aaaaaa-0000-4000-8000-000000000005',payload,auth.uid()) or jsonb_array_length(public.list_community_responses(current_setting('test.replay_post')::uuid))<>2 then raise exception 'Nested response duplicated';end if;
end $$;
select set_config('test.replay_thread',public.request_member_message('reliability_owner',auth.uid())::text,true);
reset role;
set local role authenticated;
set local request.jwt.claim.sub='36000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"36000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin if jsonb_array_length(public.list_community_notifications())<>2 then raise exception 'Retry created duplicate notification or lost response';end if;end $$;
select public.decide_member_message(current_setting('test.replay_thread')::uuid,'accepted',auth.uid());
do $$ declare payload jsonb; sent jsonb; begin
 payload:=jsonb_build_object('thread',current_setting('test.replay_thread'),'body','Synthetic message fixture');
 sent:=public.apply_member_mutation('send_message','36aaaaaa-0000-4000-8000-000000000006',payload,auth.uid());
 if sent is distinct from public.apply_member_mutation('send_message','36aaaaaa-0000-4000-8000-000000000006',payload,auth.uid()) or jsonb_array_length(public.list_member_messages(current_setting('test.replay_thread')::uuid,auth.uid()))<>1 then raise exception 'Message retry duplicated';end if;
 perform set_config('test.observed_message',sent#>>'{}',true);
 perform set_config('test.new_message',public.send_member_message(current_setting('test.replay_thread')::uuid,'New message after fetch',auth.uid())::text,true);
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='36000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"36000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 perform public.read_member_message_through(current_setting('test.replay_thread')::uuid,current_setting('test.observed_message')::uuid,auth.uid());
 if public.list_member_message_threads(auth.uid())->0->>'unread'<>'1' then raise exception 'Unseen newer message incorrectly marked read';end if;
 perform public.read_member_message_through(current_setting('test.replay_thread')::uuid,current_setting('test.new_message')::uuid,auth.uid());
 perform public.read_member_message_through(current_setting('test.replay_thread')::uuid,current_setting('test.observed_message')::uuid,auth.uid());
 if public.list_member_message_threads(auth.uid())->0->>'unread'<>'0' then raise exception 'Stale observation regressed read cursor';end if;
 begin
  perform public.read_member_message_through(current_setting('test.replay_thread')::uuid,current_setting('test.replay_post')::uuid,auth.uid());
  raise exception 'Foreign message allowed';
 exception when raise_exception then if sqlerrm<>'Message unavailable' then raise;end if;end;
end $$;
reset role;
rollback;
select 'PASS: atomic receipt/publish rollback, replayed draft/post/root/nested/message writes, actor-scoped keys, permissions and 76-row timestamp-tie feed traversal' as result;
