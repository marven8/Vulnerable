begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
 ('14000000-0000-0000-0000-000000000001','activity-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
 ('14000000-0000-0000-0000-000000000002','activity-other@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','14000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"14000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
do $$ begin
 if public.get_activity_preferences('14000000-0000-0000-0000-000000000001')<>'{"messages":false,"providers":false}'::jsonb then raise exception 'activity default not private';end if;
end $$;
select public.set_community_notification_preferences(true,false,true);
select public.set_activity_preference('messages',true,'14000000-0000-0000-0000-000000000001');
select public.set_activity_preference('providers',true,'14000000-0000-0000-0000-000000000001');
select public.set_activity_preference('messages',false,'14000000-0000-0000-0000-000000000001');
do $$ begin
 if public.get_activity_preferences('14000000-0000-0000-0000-000000000001')<>'{"messages":false,"providers":true}'::jsonb then raise exception 'preference updates overwrote each other';end if;
 if public.get_community_notification_preferences()<>'{"support":true,"perspective":false,"advice":true}'::jsonb then raise exception 'response preferences overwritten';end if;
end $$;
select public.set_community_notification_preferences(false,true,false);
do $$ begin if public.get_activity_preferences('14000000-0000-0000-0000-000000000001')<>'{"messages":false,"providers":true}'::jsonb then raise exception 'response prefs overwrote activity';end if;end $$;
select set_config('request.jwt.claim.sub','14000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"14000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
do $$ begin
 if public.get_activity_preferences('14000000-0000-0000-0000-000000000002')<>'{"messages":false,"providers":false}'::jsonb then raise exception 'cross account prefs leaked';end if;
 begin perform public.set_activity_preference('messages',true,'14000000-0000-0000-0000-000000000001');raise exception 'actor spoof succeeded';exception when others then if sqlerrm<>'Account changed' then raise;end if;end;
end $$;
rollback;
