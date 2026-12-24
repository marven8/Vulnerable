-- Disposable Supabase only. Run via psql -v ON_ERROR_STOP=1.
-- Actual PostgreSQL RLS roles, Auth UID claims and storage metadata policies.
begin;
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
('10000000-0000-4000-8000-000000000001','owner-privacy-fixture@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('10000000-0000-4000-8000-000000000002','viewer-privacy-fixture@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('10000000-0000-4000-8000-000000000003','other-privacy-fixture@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');

-- Verify registration integration if the consent migration exists.
do $$
begin
  if to_regclass('public.legal_acceptances') is not null then
    if (select count(*) from public.legal_acceptances where user_id in ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003')) <> 3 then
      raise exception 'Registration consent records missing';
    end if;
    begin
      insert into auth.users (id,email,raw_user_meta_data) values ('10000000-0000-4000-8000-000000000004','invalid-consent@example.test','{}');
      raise exception 'Missing consent was accepted';
    exception when raise_exception then
      if sqlerrm not like 'Terms acceptance and Privacy Notice acknowledgement are required%' then raise; end if;
    end;
  end if;
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';

insert into public.profiles (user_id, identity_mode, username, display_name, photo_url, bio, visibility, interests, support_topics)
values ('10000000-0000-4000-8000-000000000001','personal','privacy_owner','Owner label','10000000-0000-4000-8000-000000000001/123.jpg','Profile bio','public',array['art'],array['support']);
insert into public.post_identity_snapshots (post_id,author_id,identity_mode,public_label)
values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','personal','Original label');
insert into storage.objects (bucket_id,name) values ('profile-photos','10000000-0000-4000-8000-000000000001/123.jpg');

do $$
declare p jsonb;
begin
  if (select count(*) from public.profiles) <> 1 then raise exception 'Owner read failed'; end if;
  if (select count(*) from public.post_identity_snapshots) <> 1 then raise exception 'Owner snapshot read failed'; end if;
  if (select count(*) from storage.objects where bucket_id='profile-photos') <> 1 then raise exception 'Owner photo metadata read failed'; end if;
  p := public.get_public_profile('10000000-0000-4000-8000-000000000001');
  if p is null or p->>'displayName' is distinct from 'Owner label' or p->>'photoUrl' is not null
     or p ?| array['user_id','userId','email','registrationEmail','journal','legalName'] then raise exception 'Public projection leaked data or omitted public label: %',p; end if;
  if p::text like '%10000000-0000-4000-8000-000000000001%' then raise exception 'Internal UUID leaked'; end if;
  begin
    update public.profiles set photo_url='10000000-0000-4000-8000-000000000002/123.jpg';
    raise exception 'Foreign photo path accepted';
  exception when check_violation then null;
  end;
  begin
    update public.profiles set username='admin';
    raise exception 'Reserved username accepted';
  exception when check_violation then null;
  end;
  begin
    update public.post_identity_snapshots set public_label='Modified';
    raise exception 'Snapshot update accepted';
  exception when insufficient_privilege then null;
  end;
  update public.profiles set display_name='Updated label';
  if not found then raise exception 'Owner update failed'; end if;
  if (select public_label from public.post_identity_snapshots limit 1) is distinct from 'Original label' then raise exception 'Historical label changed'; end if;
end $$;
reset role;

-- Another authenticated account must never read or change raw private data,
-- or create a profile or photo object under another user's ID.
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$
declare p jsonb;
begin
  if exists(select 1 from public.profiles) then raise exception 'Cross-account profile read allowed'; end if;
  if exists(select 1 from public.post_identity_snapshots) then raise exception 'Cross-account snapshot read allowed'; end if;
  if exists(select 1 from storage.objects where bucket_id='profile-photos') then raise exception 'Cross-account photo metadata read allowed'; end if;
  update public.profiles set display_name='Unauthorized' where user_id='10000000-0000-4000-8000-000000000001';
  if found then raise exception 'Cross-account profile update allowed'; end if;
  delete from public.profiles where user_id='10000000-0000-4000-8000-000000000001';
  if found then raise exception 'Cross-account profile delete allowed'; end if;
  begin
    insert into public.profiles (user_id) values ('10000000-0000-4000-8000-000000000003');
    raise exception 'Cross-account profile insert allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.post_identity_snapshots (post_id,author_id,identity_mode,public_label) values ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','anonymous','Anonymous');
    raise exception 'Cross-account snapshot insert allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id,name) values ('profile-photos','10000000-0000-4000-8000-000000000001/456.jpg');
    raise exception 'Cross-account photo insert allowed';
  exception when insufficient_privilege then null;
  end;
  p := public.get_public_profile('10000000-0000-4000-8000-000000000001');
  if p->>'displayName' is distinct from 'Updated label' or p->>'photoUrl' is not null then raise exception 'Safe public projection failed'; end if;
  if to_regclass('public.legal_acceptances') is not null then
    if (select count(*) from public.legal_acceptances) <> 1 then raise exception 'Consent RLS incorrect'; end if;
    begin
      update public.legal_acceptances set policy_version='changed';
      raise exception 'Consent mutation allowed';
    exception when insufficient_privilege then null;
    end;
  end if;
end $$;
reset role;

-- Members visibility: anonymous viewer blocked, signed-in viewer allowed.
update public.profiles set visibility='members' where user_id='10000000-0000-4000-8000-000000000001';
set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  if auth.uid() is not null then raise exception 'Anonymous fixture unexpectedly authenticated'; end if;
  if public.get_public_profile('10000000-0000-4000-8000-000000000001') is not null then raise exception 'Members-only profile exposed anonymously'; end if;
  if has_table_privilege('anon','public.profiles','SELECT') or has_table_privilege('anon','public.post_identity_snapshots','SELECT') then raise exception 'Anonymous raw table privilege present'; end if;
end $$;
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
  if public.get_public_profile('10000000-0000-4000-8000-000000000001')->>'displayName' is distinct from 'Updated label' then raise exception 'Authenticated member could not read permitted projection'; end if;
end $$;
reset role;

-- Private hides the public projection even from its owner; raw owner access remains.
update public.profiles set visibility='private' where user_id='10000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ begin
  if public.get_public_profile('10000000-0000-4000-8000-000000000001') is not null then raise exception 'Private public preview exposed owner'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'Private owner access failed'; end if;
end $$;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
  if public.get_public_profile('10000000-0000-4000-8000-000000000001') is not null then raise exception 'Private profile exposed to member'; end if;
end $$;
reset role;

-- The two remaining identity presentations mask account-specific fields.
update public.profiles set visibility='public', identity_mode='anonymous' where user_id='10000000-0000-4000-8000-000000000001';
set local role anon;
set local request.jwt.claim.sub = '';
set local request.jwt.claims = '{"role":"anon"}';
do $$
declare p jsonb;
begin
  p := public.get_public_profile('10000000-0000-4000-8000-000000000001');
  if p is distinct from '{"identityMode":"anonymous","username":null,"displayName":null,"photoUrl":null,"bio":null,"interests":[],"supportTopics":[]}'::jsonb then raise exception 'Anonymous identity leaked fields: %',p; end if;
end $$;
reset role;
update public.profiles set identity_mode='pseudonymous' where user_id='10000000-0000-4000-8000-000000000001';
set local role anon;
do $$
declare p jsonb;
begin
  p := public.get_public_profile('10000000-0000-4000-8000-000000000001');
  if p->>'username' is distinct from 'privacy_owner' or p->>'displayName' is not null or p->>'photoUrl' is not null then raise exception 'Pseudonym privacy failed: %',p; end if;
end $$;
reset role;

do $$ begin
  begin
    update public.post_identity_snapshots set public_label='Owner rewrite' where post_id='20000000-0000-4000-8000-000000000001';
    raise exception 'Snapshot trigger failed';
  exception when raise_exception then
    if sqlerrm <> 'Post identity snapshots cannot be edited' then raise; end if;
  end;
end $$;
rollback;
select 'PASS: identity privacy, RLS, consent integration, storage metadata, immutable identity' as result;
