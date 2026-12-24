-- Record explicit Terms acceptance and Privacy Notice acknowledgement at account creation.
-- Apply only to a reviewed development/staging Supabase project before production use.

create table if not exists public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  policy_version text not null,
  terms_accepted_at timestamptz not null default now(),
  privacy_notice_acknowledged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint legal_acceptances_user_version_unique unique (user_id, policy_version)
);

alter table public.legal_acceptances enable row level security;

drop policy if exists legal_acceptances_read_own on public.legal_acceptances;
create policy legal_acceptances_read_own
  on public.legal_acceptances
  for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.legal_acceptances from anon, authenticated;
grant select on public.legal_acceptances to authenticated;

create or replace function public.record_registration_legal_acceptance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  accepted_version text := metadata ->> 'terms_version';
begin
  if metadata ->> 'terms_accepted' is distinct from 'true'
     or metadata ->> 'privacy_notice_acknowledged' is distinct from 'true'
     or metadata ->> 'privacy_notice_version' is distinct from accepted_version
     or accepted_version is null
     or length(trim(accepted_version)) = 0 then
    raise exception 'Terms acceptance and Privacy Notice acknowledgement are required to register.';
  end if;

  insert into public.legal_acceptances (user_id, policy_version)
  values (new.id, accepted_version)
  on conflict on constraint legal_acceptances_user_version_unique do nothing;

  return new;
end;
$$;

revoke all on function public.record_registration_legal_acceptance() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_record_legal_acceptance on auth.users;
create trigger on_auth_user_created_record_legal_acceptance
  after insert on auth.users
  for each row execute function public.record_registration_legal_acceptance();
