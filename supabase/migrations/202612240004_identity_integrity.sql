-- Harden database-side validation so direct API calls cannot bypass app validation.
alter table public.profiles drop constraint if exists username_format;
alter table public.profiles add constraint username_format check (
  username is null or (
    username = lower(username)
    and username ~ '^[a-z0-9_]{3,24}$'
    and username not in ('anonymous','admin','moderator','support','system','thevulnerable')
  )
);

create or replace function public.reject_identity_snapshot_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'Post identity snapshots are immutable';
end;
$$;

drop trigger if exists post_identity_snapshots_immutable on public.post_identity_snapshots;
create trigger post_identity_snapshots_immutable
before update or delete on public.post_identity_snapshots
for each row execute function public.reject_identity_snapshot_mutation();
