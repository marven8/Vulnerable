begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
 ('12000000-0000-0000-0000-000000000001','requester@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
 ('12000000-0000-0000-0000-000000000002','provider@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
 ('12000000-0000-0000-0000-000000000003','outsider@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
insert into public.provider_applications(id,user_id,category,display_name,focus,location,credential_reference,accepting_new,status,reviewed_by,verified_until)
values('12100000-0000-0000-0000-000000000001','12000000-0000-0000-0000-000000000002','peer','Fixture Provider','Fixture focus','Online','Fixture only',true,'approved','12000000-0000-0000-0000-000000000003',now()+interval '1 day');
set local role authenticated;
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
do $$ begin
 begin
  perform public.request_provider_support('12100000-0000-0000-0000-000000000001','availability','flexible','12000000-0000-0000-0000-000000000001');
  raise exception 'unexpected request without consent';
 exception when others then if sqlerrm<>'Provider unavailable' then raise; end if; end;
 begin
  perform * from public.provider_support_requests;
  raise exception 'raw request access allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
select public.set_provider_request_settings(true,'12000000-0000-0000-0000-000000000002');
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
select set_config('fixture.request',public.request_provider_support('12100000-0000-0000-0000-000000000001','introductory_consultation','weekend','12000000-0000-0000-0000-000000000001')::text,true);
do $$ declare rows jsonb;begin
 rows:=public.list_provider_support_requests('12000000-0000-0000-0000-000000000001');
 if jsonb_array_length(rows)<>1 or rows->0->>'status'<>'pending' or rows->0->>'direction'<>'outgoing' or rows::text like '%12000000-0000-0000-0000-000000000002%' then raise exception 'bad outgoing projection'; end if;
 begin
  perform public.decide_provider_support_request(current_setting('fixture.request')::uuid,'accepted','12000000-0000-0000-0000-000000000001');
  raise exception 'unexpected self approval';
 exception when others then if sqlerrm<>'Request unavailable' then raise; end if; end;
 begin
  perform public.request_provider_support('12100000-0000-0000-0000-000000000001','availability','flexible','12000000-0000-0000-0000-000000000001');
  raise exception 'duplicate request allowed';
 exception when others then if sqlerrm<>'An open request already exists' then raise; end if; end;
end $$;
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000003","role":"authenticated"}',true);
do $$ begin
 if jsonb_array_length(public.list_provider_support_requests('12000000-0000-0000-0000-000000000003'))<>0 then raise exception 'outsider saw requests'; end if;
 begin
 perform public.decide_provider_support_request(current_setting('fixture.request')::uuid,'accepted','12000000-0000-0000-0000-000000000003');
 raise exception 'outsider accepted';
 exception when others then if sqlerrm<>'Request unavailable' then raise; end if;end;
end $$;
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
do $$ declare rows jsonb; begin
 rows:=public.list_provider_support_requests('12000000-0000-0000-0000-000000000002');
 if rows->0->>'direction'<>'incoming' or rows::text like '%12000000-0000-0000-0000-000000000001%' or rows::text like '%requester@example.test%' then raise exception 'private requester data exposed';end if;
end $$;
select public.decide_provider_support_request(current_setting('fixture.request')::uuid,'accepted','12000000-0000-0000-0000-000000000002');
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
do $$ begin if public.list_provider_support_requests('12000000-0000-0000-0000-000000000001')->0->>'status'<>'accepted' then raise exception 'acceptance not visible';end if;end $$;
select public.decide_provider_support_request(current_setting('fixture.request')::uuid,'cancelled','12000000-0000-0000-0000-000000000001');
select set_config('fixture.request',public.request_provider_support('12100000-0000-0000-0000-000000000001','availability','flexible','12000000-0000-0000-0000-000000000001')::text,true);
reset role;
update public.provider_applications set status='suspended' where id='12100000-0000-0000-0000-000000000001';
do $$ begin if (select status from public.provider_support_requests where id=current_setting('fixture.request')::uuid)<>'cancelled' then raise exception 'suspension left an active request'; end if;end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','12000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"12000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
do $$ begin if public.list_provider_support_requests('12000000-0000-0000-0000-000000000001')->0->>'displayName'<>'Unavailable provider' then raise exception 'unverified provider exposed';end if;end $$;
rollback;
