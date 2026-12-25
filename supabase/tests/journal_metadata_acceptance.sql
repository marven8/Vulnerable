begin;
insert into auth.users(id,email,aud,role,raw_user_meta_data) values
 ('13000000-0000-0000-0000-000000000001','journal-owner@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}'),
 ('13000000-0000-0000-0000-000000000002','journal-other@example.test','authenticated','authenticated','{"terms_accepted":true,"privacy_notice_acknowledged":true,"terms_version":"2026-12-24-draft-1","privacy_notice_version":"2026-12-24-draft-1"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','13000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"13000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
insert into public.journal_key_checks(user_id,nonce,ciphertext) values('13000000-0000-0000-0000-000000000001',repeat('a',48),repeat('b',64));
insert into public.encrypted_journal_entries(id,user_id,nonce,ciphertext) values('13100000-0000-0000-0000-000000000001','13000000-0000-0000-0000-000000000001',repeat('c',48),repeat('d',64));
update public.encrypted_journal_entries set format_version=2,nonce=repeat('e',48),ciphertext=repeat('f',64) where id='13100000-0000-0000-0000-000000000001';
do $$ begin
 if (select format_version from public.encrypted_journal_entries where id='13100000-0000-0000-0000-000000000001')<>2 then raise exception 'upgrade failed';end if;
 begin update public.encrypted_journal_entries set format_version=1 where id='13100000-0000-0000-0000-000000000001';raise exception 'downgrade allowed';exception when others then if sqlerrm<>'Journal envelope identity is immutable' then raise;end if;end;
end $$;
-- Exercise the same stable sort and keyset predicate as the native page
-- request, including ties in updated_at. No plaintext enters the database.
insert into public.encrypted_journal_entries(id,user_id,format_version,nonce,ciphertext,updated_at)
select ('13100000-0000-0000-0000-'||lpad(to_hex(n),12,'0'))::uuid,
 '13000000-0000-0000-0000-000000000001',2,repeat('c',48),repeat('d',64),'2026-01-01T00:00:00Z'::timestamptz
from generate_series(2,46) n;
do $$ declare boundary_id uuid; boundary_time timestamptz; first_count integer; second_count integer; begin
 select count(*) into first_count from (select id from public.encrypted_journal_entries order by updated_at desc,id desc limit 40) p;
 select id,updated_at into boundary_id,boundary_time from public.encrypted_journal_entries order by updated_at desc,id desc offset 39 limit 1;
 select count(*) into second_count from public.encrypted_journal_entries where updated_at<boundary_time or (updated_at=boundary_time and id<boundary_id);
 if first_count<>40 or second_count<>6 then raise exception 'Journal keyset pages omitted or duplicated owner rows';end if;
end $$;
select set_config('request.jwt.claim.sub','13000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"13000000-0000-0000-0000-000000000002","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.encrypted_journal_entries) then raise exception 'cross-owner journal disclosure';end if;
 if exists(select 1 from public.journal_key_checks where user_id='13000000-0000-0000-0000-000000000001') then raise exception 'cross-owner key check disclosure';end if;
end $$;
rollback;
