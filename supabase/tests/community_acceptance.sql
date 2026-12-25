begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('30000000-0000-4000-8000-000000000001','community-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('30000000-0000-4000-8000-000000000002','community-guest@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('30000000-0000-4000-8000-000000000003','community-other@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.profiles(user_id,identity_mode,username,display_name,visibility) values
('30000000-0000-4000-8000-000000000001','personal','community_owner','Original Name','private'),
('30000000-0000-4000-8000-000000000002','pseudonymous','community_guest',null,'members'),
('30000000-0000-4000-8000-000000000003','pseudonymous','community_other',null,'private');

set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('test.public_post',public.publish_community_post('A public fixture','Life changes','community','anonymous',array['support'])::text,true);
select set_config('test.limited_post',public.publish_community_post('A limited fixture',null,'limited','personal',array['support','perspective'])::text,true);
select public.set_community_notification_preferences(true,false,false);
select public.invite_community_member(current_setting('test.limited_post')::uuid,'community_guest');
do $$ begin
 if jsonb_array_length(public.list_community_posts())<>2 then raise exception 'Owner feed missing'; end if;
 if jsonb_array_length(public.list_community_invitations())<>1 then raise exception 'Invitation missing'; end if;
 begin
   perform public.invite_community_member(current_setting('test.limited_post')::uuid,'community_other');
   raise exception 'Private username invited';
 exception when raise_exception then if sqlerrm <> 'This member cannot be invited' then raise; end if; end;
 begin
   perform public.publish_community_post('   ',null,'limited','anonymous',array['support']);
   raise exception 'Empty post accepted';
 exception when check_violation then null; end;
 if has_table_privilege('authenticated','public.community_posts','SELECT') or has_function_privilege('authenticated','public.community_can_read(uuid,uuid)','EXECUTE') then raise exception 'Raw data or helper exposed'; end if;
end $$;
update public.profiles set display_name='Changed Name' where user_id=auth.uid();
do $$ begin
 if not exists(select 1 from jsonb_array_elements(public.list_community_posts()) v where v->>'publicLabel'='Original Name') then raise exception 'Historical name overwritten'; end if;
end $$;
reset role;
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ declare feed jsonb:=public.list_community_posts(); begin
 if jsonb_array_length(feed)<>1 or feed->0->>'publicLabel'<>'Anonymous' then raise exception 'Anon feed invalid: %',feed; end if;
 if feed::text like '%30000000-0000-4000-8000-000000000001%' or (feed->0) ?| array['author_id','authorId','user_id','email','photoUrl'] then raise exception 'Identity leaked'; end if;
 if jsonb_array_length(public.list_community_responses(current_setting('test.limited_post')::uuid))<>0 then raise exception 'Limited responses exposed'; end if;
 if has_function_privilege('anon','public.publish_community_post(text,text,text,text,text[],uuid)','EXECUTE') then raise exception 'Anon publish granted'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_posts())<>1 or public.get_community_post(current_setting('test.limited_post')::uuid) is not null then raise exception 'Pending invitation granted access'; end if;
 begin
 perform public.publish_community_post('wrong account',null,'limited','anonymous',array[]::text[],'30000000-0000-4000-8000-000000000001');
 raise exception 'Mismatched actor accepted';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise; end if; end;
 begin
   perform public.publish_community_response(current_setting('test.limited_post')::uuid,'No access','support','anonymous');
   raise exception 'Unauthorized response allowed';
 exception when raise_exception then if sqlerrm<>'Post unavailable' then raise; end if; end;
end $$;
select set_config('test.invitation',(public.list_community_invitations()->0->>'id'),true);
select public.decide_community_invitation(current_setting('test.invitation')::uuid,'accepted');
do $$ begin
 if jsonb_array_length(public.list_community_posts())<>2 then raise exception 'Accepted invitation did not grant access'; end if;
 begin
   perform public.publish_community_response(current_setting('test.public_post')::uuid,'Unrequested advice','advice','personal');
   raise exception 'Unrequested response allowed';
 exception when raise_exception then if sqlerrm<>'This response type is not invited' then raise; end if; end;
end $$;
select set_config('test.response',public.publish_community_response(current_setting('test.public_post')::uuid,'Supportive fixture','support','pseudonymous')::text,true);
select public.report_community_content(current_setting('test.public_post')::uuid,null,'other');
select public.report_community_content(current_setting('test.public_post')::uuid,null,'other');
reset role;
set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_posts())<>1 then raise exception 'Non-invitee got limited content'; end if;
 begin
   perform public.decide_community_invitation(current_setting('test.invitation')::uuid,'revoked');
   raise exception 'Third party changed invitation';
 exception when raise_exception then if sqlerrm<>'Invitation unavailable' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ declare n jsonb:=public.list_community_notifications(); begin
 if jsonb_array_length(n)<>1 or n->0->>'responseType'<>'support' then raise exception 'Notification preference integration failed'; end if;
 if jsonb_array_length(public.list_community_responses(current_setting('test.public_post')::uuid))<>1 then raise exception 'Response missing'; end if;
 perform public.read_community_notification((n->0->>'id')::uuid);
end $$;
select public.decide_community_invitation(current_setting('test.invitation')::uuid,'revoked');
select public.block_community_author(current_setting('test.public_post')::uuid,current_setting('test.response')::uuid);
do $$ begin
 if jsonb_array_length(public.list_community_responses(current_setting('test.public_post')::uuid))<>0 then raise exception 'Blocked response displayed'; end if;
 if jsonb_array_length(public.list_community_notifications())<>0 then raise exception 'Blocked notification displayed'; end if;
 if jsonb_array_length(public.list_community_blocks())<>1 then raise exception 'Block missing'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_posts())<>0 then raise exception 'Reverse block failed'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated"}';
select public.unblock_community_author((public.list_community_blocks()->0->>'id')::uuid);
select public.remove_community_post(current_setting('test.public_post')::uuid);
reset role;
set local role authenticated;
set local request.jwt.claim.sub='30000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_posts())<>0 then raise exception 'Revoked/removed post leaked'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from public.community_reports where reporter_id='30000000-0000-4000-8000-000000000002')<>1 then raise exception 'Report deduplication failed'; end if;
 if exists(select 1 from public.community_posts p join public.post_identity_snapshots s on s.post_id=p.id where s.author_id<>p.author_id) then raise exception 'Snapshot not linked'; end if;
end $$;
rollback;
select 'PASS: community publishing, historical identity, audience invitations, response policy, reports, blocks, notification preferences' as result;
