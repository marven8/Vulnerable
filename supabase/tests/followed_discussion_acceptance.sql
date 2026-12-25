begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('15000000-0000-4000-8000-000000000001','follow-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('15000000-0000-4000-8000-000000000002','follower@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('15000000-0000-4000-8000-000000000003','follow-other@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.profiles(user_id,identity_mode,username,visibility) values
('15000000-0000-4000-8000-000000000001','anonymous',null,'private'),
('15000000-0000-4000-8000-000000000002','pseudonymous','fixture_follower','members'),
('15000000-0000-4000-8000-000000000003','anonymous',null,'private');
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('fixture.public',public.publish_community_post_v2('Follow fixture','Synthetic public discussion',null,'community','anonymous',array['support'],null,null,auth.uid())::text,true);
select set_config('fixture.limited',public.publish_community_post_v2('Limited fixture','Synthetic limited discussion',null,'limited','anonymous',array['support'],null,null,auth.uid())::text,true);
select public.publish_community_response(current_setting('fixture.public')::uuid,'Earlier response','support','anonymous',auth.uid());
do $$ begin
 if has_table_privilege('authenticated','public.followed_discussions','SELECT') or has_function_privilege('anon','public.list_followed_discussions(uuid)','EXECUTE') then raise exception 'raw follow data exposed';end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000002","role":"authenticated"}';
select public.set_discussion_follow(current_setting('fixture.public')::uuid,true,auth.uid());
do $$ declare rows jsonb:=public.list_followed_discussions(auth.uid());begin
 if jsonb_array_length(rows)<>1 or rows->0->>'unread'<>'0' or rows::text like '%15000000-0000-4000-8000-000000000001%' then raise exception 'old activity or identity exposed';end if;
 begin perform public.set_discussion_follow(current_setting('fixture.limited')::uuid,true,auth.uid());raise exception 'limited follow incorrectly accepted';exception when others then if sqlerrm<>'Post unavailable' then raise;end if;end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000001","role":"authenticated"}';
select public.invite_community_member(current_setting('fixture.limited')::uuid,'fixture_follower');
select set_config('fixture.reply',public.publish_community_response(current_setting('fixture.public')::uuid,'New visible response','support','anonymous',auth.uid())::text,true);
reset role;
update public.community_responses set created_at=clock_timestamp() where id=current_setting('fixture.reply')::uuid;
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000002","role":"authenticated"}';
select set_config('fixture.invite',public.list_community_invitations()->0->>'id',true);
select public.decide_community_invitation(current_setting('fixture.invite')::uuid,'accepted');
select public.set_discussion_follow(current_setting('fixture.limited')::uuid,true,auth.uid());
do $$ declare r jsonb;begin
 select v into r from jsonb_array_elements(public.list_followed_discussions(auth.uid())) v where v->>'postId'=current_setting('fixture.public');
 if r->>'unread'<>'1' then raise exception 'new update not detected';end if;
 perform set_config('fixture.through',r->>'through',true);
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000001","role":"authenticated"}';
select public.decide_community_invitation(current_setting('fixture.invite')::uuid,'revoked');
select set_config('fixture.second',public.publish_community_response(current_setting('fixture.public')::uuid,'Later visible response','support','anonymous',auth.uid())::text,true);
reset role;
update public.community_responses set created_at=clock_timestamp() where id=current_setting('fixture.second')::uuid;
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000002","role":"authenticated"}';
select public.read_followed_discussion(current_setting('fixture.public')::uuid,current_setting('fixture.through')::timestamptz,auth.uid());
do $$ declare rows jsonb:=public.list_followed_discussions(auth.uid());begin
 if jsonb_array_length(rows)<>1 or rows->0->>'unread'<>'1' then raise exception 'revoked follow or newer response lost';end if;
end $$;
select public.block_community_author(current_setting('fixture.public')::uuid,null);
do $$ begin if jsonb_array_length(public.list_followed_discussions(auth.uid()))<>0 then raise exception 'blocked discussion leaked';end if;end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='15000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"15000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ begin
 if public.get_discussion_follow(current_setting('fixture.public')::uuid,auth.uid()) then raise exception 'other member follow exposed';end if;
 begin perform public.set_discussion_follow(current_setting('fixture.public')::uuid,false,'15000000-0000-4000-8000-000000000002');raise exception 'actor spoof accepted';exception when others then if sqlerrm<>'Account changed' then raise;end if;end;
end $$;
rollback;
