begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('32000000-0000-4000-8000-000000000001','message-sender@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('32000000-0000-4000-8000-000000000002','message-receiver@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('32000000-0000-4000-8000-000000000003','message-moderator@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.profiles(user_id,identity_mode,username,visibility) values
('32000000-0000-4000-8000-000000000001','pseudonymous','message_sender','members'),
('32000000-0000-4000-8000-000000000002','pseudonymous','message_receiver','members'),
('32000000-0000-4000-8000-000000000003','anonymous',null,'private');
insert into public.platform_staff(user_id,role) values('32000000-0000-4000-8000-000000000003','moderator');
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin
 if public.get_member_message_preferences(auth.uid())->>'allowRequests'<>'false' then raise exception 'Opt-in default wrong'; end if;
 begin
 perform public.request_member_message('message_receiver',auth.uid());raise exception 'Unsolicited request accepted';
 exception when raise_exception then if sqlerrm<>'Member unavailable for messaging' then raise; end if; end;
 if has_table_privilege('authenticated','public.member_messages','SELECT') or has_function_privilege('anon','public.list_member_message_threads(uuid)','EXECUTE') then raise exception 'Raw or guest access exposed'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000002","role":"authenticated"}';
select public.set_member_message_preferences(true,auth.uid());
reset role;
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('test.thread',public.request_member_message('message_receiver',auth.uid())::text,true);
do $$ begin
 begin perform public.send_member_message(current_setting('test.thread')::uuid,'Not consented',auth.uid());raise exception 'Message sent before consent';
 exception when raise_exception then if sqlerrm<>'Conversation unavailable' then raise; end if; end;
 begin perform public.decide_member_message(current_setting('test.thread')::uuid,'accepted',auth.uid());raise exception 'Requester accepted own request';
 exception when raise_exception then if sqlerrm<>'Conversation unavailable' then raise; end if; end;
 begin perform public.request_member_message('message_receiver',auth.uid());raise exception 'Duplicate request sent';
 exception when raise_exception then if sqlerrm<>'Member unavailable for messaging' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000002","role":"authenticated"}';
select public.decide_member_message(current_setting('test.thread')::uuid,'accepted',auth.uid());
select set_config('test.message',public.send_member_message(current_setting('test.thread')::uuid,'Synthetic message fixture',auth.uid())::text,true);
reset role;
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ declare messages jsonb:=public.list_member_messages(current_setting('test.thread')::uuid,auth.uid()); begin
 if jsonb_array_length(messages)<>1 or messages->0->>'body'<>'Synthetic message fixture' or messages->0->>'isMine'<>'false' then raise exception 'Message missing'; end if;
 if messages::text like '%32000000-0000-4000-8000-000000000002%' or messages->0 ?| array['sender_id','senderId','email'] then raise exception 'Account identity exposed'; end if;
 if public.list_member_message_threads(auth.uid())->0->>'unread'<>'1' then raise exception 'Unread count incorrect'; end if;
 begin perform public.list_member_message_reports(auth.uid());raise exception 'Ordinary user read reports';
 exception when raise_exception then if sqlerrm<>'Staff access required' then raise; end if; end;
end $$;
select public.read_member_message_thread(current_setting('test.thread')::uuid,auth.uid());
select public.report_member_message(current_setting('test.message')::uuid,'harassment',auth.uid());
select public.report_member_message(current_setting('test.message')::uuid,'harassment',auth.uid());
do $$ begin if public.list_member_message_threads(auth.uid())->0->>'unread'<>'0' then raise exception 'Read state incorrect'; end if; end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ declare reports jsonb; begin
 if jsonb_array_length(public.list_member_message_threads(auth.uid()))<>0 then raise exception 'Third-party thread exposed'; end if;
 begin perform public.list_member_messages(current_setting('test.thread')::uuid,auth.uid());raise exception 'Staff accessed private thread';
 exception when raise_exception then if sqlerrm<>'Conversation unavailable' then raise; end if; end;
 reports:=public.list_member_message_reports(auth.uid());
 if jsonb_array_length(reports)<>1 or reports->0->>'body'<>'Synthetic message fixture' then raise exception 'Report projection not scoped/deduplicated'; end if;
 perform public.review_member_message_report((reports->0->>'id')::uuid,'removed','Synthetic review only',auth.uid());
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='32000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"32000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin if jsonb_array_length(public.list_member_messages(current_setting('test.thread')::uuid,auth.uid()))<>0 then raise exception 'Moderated message still visible'; end if; end $$;
select public.block_member_message_thread(current_setting('test.thread')::uuid,auth.uid());
do $$ begin if jsonb_array_length(public.list_member_message_threads(auth.uid()))<>0 then raise exception 'Blocked thread still visible'; end if; end $$;
select public.unblock_community_author((public.list_community_blocks()->0->>'id')::uuid);
do $$ begin
 if public.list_member_message_threads(auth.uid())->0->>'status'<>'closed' then raise exception 'Unblock restored consent'; end if;
 begin perform public.send_member_message(current_setting('test.thread')::uuid,'Reopen attempt',auth.uid());raise exception 'Closed thread writable';
 exception when raise_exception then if sqlerrm<>'Conversation unavailable' then raise; end if; end;
end $$;
reset role;
rollback;
select 'PASS: opt-in, consent, scoped messaging, read status, moderation and block closure' as result;
