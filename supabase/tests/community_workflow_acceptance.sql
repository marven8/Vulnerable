begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('31000000-0000-4000-8000-000000000001','workflow-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('31000000-0000-4000-8000-000000000002','workflow-reader@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.profiles(user_id,identity_mode,username,display_name,visibility) values
('31000000-0000-4000-8000-000000000001','personal','workflow_owner','Original Label','private'),
('31000000-0000-4000-8000-000000000002','pseudonymous','workflow_reader',null,'members');

set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('test.draft',(public.save_community_draft(null,null,'Practice draft','',null,'limited','personal',array['support'],auth.uid())->>'id'),true);
select public.save_community_draft(current_setting('test.draft')::uuid,1,'Practice draft','Private fixture body',null,'limited','personal',array['support'],auth.uid());
do $$ begin
 if jsonb_array_length(public.list_community_drafts(auth.uid()))<>1 then raise exception 'Draft missing'; end if;
 if jsonb_array_length(public.search_community_posts(null,'Private fixture body'))<>0 then raise exception 'Draft leaked'; end if;
 if has_table_privilege('authenticated','public.community_drafts','SELECT') or has_function_privilege('authenticated','public.community_response_can_read(uuid,uuid)','EXECUTE') then raise exception 'Raw data or helper exposed'; end if;
 begin
 perform public.save_community_draft(current_setting('test.draft')::uuid,1,'Stale','stale',null,'limited','anonymous',array[]::text[],auth.uid());
 raise exception 'Stale draft accepted';
 exception when raise_exception then if sqlerrm<>'Draft unavailable or changed' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_drafts(auth.uid()))<>0 then raise exception 'Other owner draft exposed'; end if;
 begin
 perform public.publish_community_post_v2('Hijack','stolen',null,'community','anonymous',array[]::text[],current_setting('test.draft')::uuid,2,auth.uid());
 raise exception 'Other account published draft';
 exception when raise_exception then if sqlerrm<>'Draft unavailable or changed' then raise; end if; end;
 begin
 perform public.delete_community_draft(current_setting('test.draft')::uuid,2,auth.uid());
 raise exception 'Other account deleted draft';
 exception when raise_exception then if sqlerrm<>'Draft unavailable or changed' then raise; end if; end;
end $$;

reset role;
set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('test.limited',public.publish_community_post_v2('Limited title','Private fixture body',null,'limited','personal',array['support'],current_setting('test.draft')::uuid,2,auth.uid())::text,true);
select set_config('test.post',public.publish_community_post_v2('Searchable original','Public fixture body','Life changes','community','anonymous',array['support'],null,null,auth.uid())::text,true);
select public.edit_community_post(current_setting('test.post')::uuid,1,'Edited searchable title','Edited public fixture','Life changes',auth.uid());
do $$ declare p jsonb:=public.get_community_post(current_setting('test.post')::uuid); begin
 if jsonb_array_length(public.list_community_drafts(auth.uid()))<>0 then raise exception 'Published draft not consumed'; end if;
 if p->>'publicLabel'<>'Anonymous' or p->>'audience'<>'community' or p->>'revision'<>'2' or p->>'title'<>'Edited searchable title' or p->'allowedResponses'<>'["support"]'::jsonb then raise exception 'Edit did not preserve snapshot or permissions'; end if;
 begin
 perform public.edit_community_post(current_setting('test.post')::uuid,1,'Stale','overwrite',null,auth.uid());raise exception 'Stale post edit accepted';
 exception when raise_exception then if sqlerrm<>'Post unavailable or changed' then raise; end if; end;
end $$;
select public.set_community_notification_preferences(true,false,false);
reset role;
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ declare rows jsonb:=public.search_community_posts(null,'searchable title'); begin
 if jsonb_array_length(rows)<>1 or rows->0->>'title'<>'Edited searchable title' then raise exception 'Search projection incorrect'; end if;
 if jsonb_array_length(public.search_community_posts(null,'Limited title'))<>0 then raise exception 'Limited post leaked via search'; end if;
 if rows::text like '%31000000-0000-4000-8000-000000000001%' or (rows->0) ?| array['author_id','authorId','user_id','email'] then raise exception 'Search identity leaked'; end if;
 if has_function_privilege('anon','public.list_community_drafts(uuid)','EXECUTE') then raise exception 'Guest draft access granted'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 begin
 perform public.edit_community_post(current_setting('test.post')::uuid,2,'Hijack','change',null,auth.uid());raise exception 'Unauthorized edit accepted';
 exception when raise_exception then if sqlerrm<>'Post unavailable or changed' then raise; end if; end;
end $$;
select set_config('test.parent',public.publish_community_response(current_setting('test.post')::uuid,'Root reply','support','pseudonymous',auth.uid())::text,true);
select set_config('test.child',public.publish_community_reply(current_setting('test.post')::uuid,current_setting('test.parent')::uuid,'Nested reply','support','anonymous',auth.uid())::text,true);
do $$ begin
 if not exists(select 1 from jsonb_array_elements(public.list_community_responses(current_setting('test.post')::uuid)) r where r->>'parentResponseId'=current_setting('test.parent') and r->>'id'=current_setting('test.child')) then raise exception 'Child projection missing'; end if;
 begin
 perform public.publish_community_reply(current_setting('test.post')::uuid,current_setting('test.child')::uuid,'Too deep','support','anonymous',auth.uid());raise exception 'Deep nesting accepted';
 exception when raise_exception then if sqlerrm<>'Response unavailable' then raise; end if; end;
 begin
 perform public.publish_community_reply(current_setting('test.post')::uuid,current_setting('test.parent')::uuid,'Advice','advice','anonymous',auth.uid());raise exception 'Unwanted advice accepted';
 exception when raise_exception then if sqlerrm<>'This response type is not invited' then raise; end if; end;
end $$;
select set_config('test.other',public.publish_community_post('Another fixture',null,'community','anonymous',array['support'],auth.uid())::text,true);
do $$ begin
 begin
 perform public.publish_community_reply(current_setting('test.other')::uuid,current_setting('test.parent')::uuid,'Cross post','support','anonymous',auth.uid());raise exception 'Cross-post parent accepted';
 exception when raise_exception then if sqlerrm<>'Response unavailable' then raise; end if; end;
end $$;
select public.remove_community_response(current_setting('test.parent')::uuid);
reset role;
set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin
 if jsonb_array_length(public.list_community_responses(current_setting('test.post')::uuid))<>0 then raise exception 'Orphan reply visible'; end if;
 if public.get_community_post(current_setting('test.post')::uuid)->>'responseCount'<>'0' then raise exception 'Hidden replies counted'; end if;
 if jsonb_array_length(public.list_community_notifications())<>0 then raise exception 'Hidden reply notification leaked'; end if;
end $$;
select public.mute_community_author(current_setting('test.other')::uuid,null,auth.uid());
select set_config('test.mute',(public.list_community_mutes(auth.uid())->0->>'id'),true);
do $$ begin
 if public.get_community_post(current_setting('test.other')::uuid) is not null then raise exception 'Muted post displayed'; end if;
 if jsonb_array_length(public.search_community_posts(null,'Another fixture'))<>0 then raise exception 'Muted post searchable'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if public.get_community_post(current_setting('test.post')::uuid) is null then raise exception 'Mute incorrectly blocked reverse access'; end if;
 if jsonb_array_length(public.list_community_mutes(auth.uid()))<>0 then raise exception 'Other mute list exposed'; end if;
 begin
 perform public.unmute_community_author(current_setting('test.mute')::uuid,auth.uid());raise exception 'Other owner unmuted';
 exception when raise_exception then if sqlerrm<>'Content unavailable' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='31000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"31000000-0000-4000-8000-000000000001","role":"authenticated"}';
select public.unmute_community_author(current_setting('test.mute')::uuid,auth.uid());
do $$ begin
 if public.get_community_post(current_setting('test.other')::uuid) is null then raise exception 'Unmute did not restore permitted content'; end if;
end $$;
reset role;
rollback;
select 'PASS: draft ownership/version, atomic publish, immutable edit, privacy-preserving search, nested replies and hidden-parent behavior' as result;
