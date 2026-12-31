-- Version 2 encrypts the entire structured payload; key checks remain version 1.
alter table public.encrypted_journal_entries drop constraint encrypted_journal_entries_format_version_check;
alter table public.encrypted_journal_entries add constraint encrypted_journal_entries_format_version_check check(format_version in (1,2));
create or replace function public.enforce_journal_entry_update() returns trigger language plpgsql set search_path='' as $$
begin
 if new.id<>old.id or new.user_id<>old.user_id or new.created_at<>old.created_at or new.format_version<old.format_version then raise exception 'Journal envelope identity is immutable'; end if;
 new.updated_at=clock_timestamp();
 return new;
end $$;
