begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('50000000-0000-4000-8000-000000000001','provider-fixture@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('50000000-0000-4000-8000-000000000002','reviewer-fixture@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('50000000-0000-4000-8000-000000000003','reader-fixture@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.platform_staff(user_id,role) values('50000000-0000-4000-8000-000000000002','provider_reviewer'),('50000000-0000-4000-8000-000000000002','moderator'),('50000000-0000-4000-8000-000000000001','provider_reviewer');
set local role authenticated;
set local request.jwt.claim.sub='50000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"50000000-0000-4000-8000-000000000001","role":"authenticated"}';
select set_config('test.provider',public.submit_provider_application('coach','Fixture provider','Life goals','Test location',true,'https://example.test/','Private training reference')::text,true);
select set_config('test.reportpost',public.publish_community_post('Moderation fixture',null,'community','anonymous',array[]::text[])::text,true);
do $$ begin
 begin
  perform public.submit_provider_application('coach','Wrong actor','Focus','Location',true,null,'Reference','50000000-0000-4000-8000-000000000003'::uuid);
  raise exception 'Wrong account application accepted';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise; end if; end;
 if jsonb_array_length(public.list_verified_providers())<>0 then raise exception 'Unreviewed provider publicly visible'; end if;
 begin
  perform public.review_provider_application(current_setting('test.provider')::uuid,'approved',now()+interval '1 year','self');
  raise exception 'Self-review accepted';
 exception when raise_exception then if sqlerrm<>'Application unavailable' then raise; end if; end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='50000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"50000000-0000-4000-8000-000000000003","role":"authenticated"}';
select public.report_community_content(current_setting('test.reportpost')::uuid,null,'other');
do $$ begin
 begin perform public.list_moderation_queue();raise exception 'Nonstaff moderation read';
 exception when raise_exception then if sqlerrm<>'Staff access required' then raise; end if; end;
 begin perform public.review_provider_application(current_setting('test.provider')::uuid,'approved',now()+interval '1 year','bad');raise exception 'Nonstaff provider approval';
 exception when raise_exception then if sqlerrm<>'Staff access required' then raise; end if; end;
 if public.get_own_provider_application() is not null then raise exception 'Other provider application exposed'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='50000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"50000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 begin
  perform public.review_provider_application(current_setting('test.provider')::uuid,'approved',now()+interval '1 year','Wrong actor','50000000-0000-4000-8000-000000000003'::uuid);
  raise exception 'Wrong account provider review accepted';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise; end if; end;
end $$;
select public.review_provider_application(current_setting('test.provider')::uuid,'approved',now()+interval '1 year','Test evidence checked','50000000-0000-4000-8000-000000000002'::uuid);
do $$ declare q jsonb:=public.list_moderation_queue(); begin
 if jsonb_array_length(q)<>1 then raise exception 'Staff queue missing report'; end if;
 begin
  perform public.review_community_report((q->0->>'id')::uuid,'removed','Wrong actor','50000000-0000-4000-8000-000000000003'::uuid);
  raise exception 'Wrong account report review accepted';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise; end if; end;
 perform public.review_community_report((q->0->>'id')::uuid,'removed','Fixture review','50000000-0000-4000-8000-000000000002'::uuid);
 if jsonb_array_length(public.list_moderation_queue())<>0 then raise exception 'Report still pending'; end if;
end $$;
reset role;
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ declare listing jsonb:=public.list_verified_providers('coach','Test location',true,false);begin
 if jsonb_array_length(listing)<>1 or listing->0->>'category'<>'coach' then raise exception 'Approved directory listing missing'; end if;
 if listing::text like '%Private training reference%' or listing::text like '%50000000-0000-4000-8000-000000000001%' then raise exception 'Private provider data leaked'; end if;
 if public.get_community_post(current_setting('test.reportpost')::uuid) is not null then raise exception 'Moderated post still visible'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='50000000-0000-4000-8000-000000000003';
set local request.jwt.claims='{"sub":"50000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ begin
 begin
  perform public.set_saved_provider(current_setting('test.provider')::uuid,true,'50000000-0000-4000-8000-000000000002'::uuid);
  raise exception 'Wrong account provider save accepted';
 exception when raise_exception then if sqlerrm<>'Account changed' then raise; end if; end;
end $$;
select public.set_saved_provider(current_setting('test.provider')::uuid,true,'50000000-0000-4000-8000-000000000003'::uuid);
do $$ begin if jsonb_array_length(public.list_verified_providers(null,null,false,true))<>1 then raise exception 'Saved provider missing'; end if;end $$;
reset role;
update public.provider_applications set verified_until=now()-interval '1 second' where id=current_setting('test.provider')::uuid;
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ begin if jsonb_array_length(public.list_verified_providers())<>0 then raise exception 'Expired provider publicly visible'; end if; end $$;
reset role;
do $$ begin if (select count(*) from public.moderation_actions)<>1 then raise exception 'Moderation audit missing'; end if; end $$;
rollback;
select 'PASS: independent provider review, expiry, private application, saved directory, authorized moderation and audit' as result;
