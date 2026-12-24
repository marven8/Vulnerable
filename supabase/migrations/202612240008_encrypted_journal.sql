-- Encrypted journal envelope only. No plaintext body, key, recovery phrase, title, category or topic columns.
create table public.journal_key_checks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  format_version integer not null default 1 check(format_version=1),
  nonce text not null check(nonce ~ '^[0-9a-f]{48}$'),
  ciphertext text not null check(ciphertext ~ '^[0-9a-f]+),
  created_at timestamptz not null default now()
);
create table public.encrypted_journal_entries (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  format_version integer not null default 1 check(format_version=1),
  nonce text not null check(nonce ~ '^[0-9a-f]{48}$'),
  ciphertext text not null check(ciphertext ~ '^[0-9a-f]+$' and char_length(ciphertext) between 32 and 100000 and length(ciphertext)%2=0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(user_id) references public.journal_key_checks(user_id) on delete cascade
);
create index encrypted_journal_user_idx on public.encrypted_journal_entries(user_id,updated_at desc);
alter table public.journal_key_checks enable row level security;
alter table public.encrypted_journal_entries enable row level security;
revoke all on public.journal_key_checks,public.encrypted_journal_entries from public,anon,authenticated;
grant select,insert on public.journal_key_checks to authenticated;
grant select,insert,update,delete on public.encrypted_journal_entries to authenticated;
create policy journal_key_owner_select on public.journal_key_checks for select to authenticated using(user_id=auth.uid());
create policy journal_key_owner_insert on public.journal_key_checks for insert to authenticated with check(user_id=auth.uid());
create policy journal_owner_select on public.encrypted_journal_entries for select to authenticated using(user_id=auth.uid());
create policy journal_owner_insert on public.encrypted_journal_entries for insert to authenticated with check(user_id=auth.uid());
create policy journal_owner_update on public.encrypted_journal_entries for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy journal_owner_delete on public.encrypted_journal_entries for delete to authenticated using(user_id=auth.uid());
create function public.enforce_journal_entry_update() returns trigger language plpgsql set search_path='' as $$
begin
 if new.id<>old.id or new.user_id<>old.user_id or new.created_at<>old.created_at or new.format_version<>old.format_version then raise exception 'Journal envelope identity is immutable'; end if;
 new.updated_at=clock_timestamp();
 return new;
end $$;
create trigger encrypted_journal_before_update before update on public.encrypted_journal_entries for each row execute function public.enforce_journal_entry_update();
 and char_length(ciphertext) between 64 and 256 and length(ciphertext)%2=0),
  created_at timestamptz not null default now()
);
create table public.encrypted_journal_entries (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  format_version integer not null default 1 check(format_version=1),
  nonce text not null check(nonce ~ '^[0-9a-f]{48}$'),
  ciphertext text not null check(ciphertext ~ '^[0-9a-f]+$' and char_length(ciphertext) between 32 and 100000 and length(ciphertext)%2=0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(user_id) references public.journal_key_checks(user_id) on delete cascade
);
create index encrypted_journal_user_idx on public.encrypted_journal_entries(user_id,updated_at desc);
alter table public.journal_key_checks enable row level security;
alter table public.encrypted_journal_entries enable row level security;
revoke all on public.journal_key_checks,public.encrypted_journal_entries from public,anon,authenticated;
grant select,insert on public.journal_key_checks to authenticated;
grant select,insert,update,delete on public.encrypted_journal_entries to authenticated;
create policy journal_key_owner_select on public.journal_key_checks for select to authenticated using(user_id=auth.uid());
create policy journal_key_owner_insert on public.journal_key_checks for insert to authenticated with check(user_id=auth.uid());
create policy journal_owner_select on public.encrypted_journal_entries for select to authenticated using(user_id=auth.uid());
create policy journal_owner_insert on public.encrypted_journal_entries for insert to authenticated with check(user_id=auth.uid());
create policy journal_owner_update on public.encrypted_journal_entries for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy journal_owner_delete on public.encrypted_journal_entries for delete to authenticated using(user_id=auth.uid());
create function public.enforce_journal_entry_update() returns trigger language plpgsql set search_path='' as $$
begin
 if new.id<>old.id or new.user_id<>old.user_id or new.created_at<>old.created_at or new.format_version<>old.format_version then raise exception 'Journal envelope identity is immutable'; end if;
 new.updated_at=clock_timestamp();
 return new;
end $$;
create trigger encrypted_journal_before_update before update on public.encrypted_journal_entries for each row execute function public.enforce_journal_entry_update();
