begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
('40000000-0000-4000-8000-000000000001','journal-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
('40000000-0000-4000-8000-000000000002','journal-viewer@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
set local role authenticated;
set local request.jwt.claim.sub='40000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}';
insert into public.journal_key_checks(user_id,nonce,ciphertext) values(auth.uid(),repeat('ab',24),repeat('cd',32));
insert into public.encrypted_journal_entries(id,user_id,nonce,ciphertext) values('41000000-0000-4000-8000-000000000001',auth.uid(),repeat('bc',24),repeat('de',40));
do $$ begin
 if (select count(*) from public.encrypted_journal_entries)<>1 then raise exception 'Journal owner read failed'; end if;
 begin
  update public.journal_key_checks set ciphertext=repeat('f0',32);
  raise exception 'Key check mutable';
 exception when insufficient_privilege then null; end;
 begin
  update public.encrypted_journal_entries set ciphertext='plaintext';
  raise exception 'Plaintext shape accepted';
 exception when check_violation then null; end;
 update public.encrypted_journal_entries set nonce=repeat('11',24),ciphertext=repeat('22',40);
 if not found then raise exception 'Owner edit failed'; end if;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='40000000-0000-4000-8000-000000000002';
set local request.jwt.claims='{"sub":"40000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if exists(select 1 from public.encrypted_journal_entries) or exists(select 1 from public.journal_key_checks) then raise exception 'Journal cross-account read'; end if;
 update public.encrypted_journal_entries set ciphertext=repeat('aa',40);
 if found then raise exception 'Journal cross-account update'; end if;
 delete from public.encrypted_journal_entries;
 if found then raise exception 'Journal cross-account deletion'; end if;
 begin
  insert into public.encrypted_journal_entries(id,user_id,nonce,ciphertext) values('41000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000001',repeat('ab',24),repeat('cd',40));
  raise exception 'Foreign journal insert';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role anon;
set local request.jwt.claim.sub='';
set local request.jwt.claims='{"role":"anon"}';
do $$ begin if has_table_privilege('anon','public.encrypted_journal_entries','SELECT') or has_table_privilege('anon','public.journal_key_checks','SELECT') then raise exception 'Anonymous journal privilege'; end if; end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='40000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}';
delete from public.encrypted_journal_entries where id='41000000-0000-4000-8000-000000000001';
do $$ begin if exists(select 1 from public.encrypted_journal_entries) then raise exception 'Owner delete failed'; end if; end $$;
rollback;
select 'PASS: encrypted journal envelope constraints and owner-only database roles' as result;
