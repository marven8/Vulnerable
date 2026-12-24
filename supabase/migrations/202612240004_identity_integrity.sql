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
  raise exception 'Post identity snapshots cannot be edited';
end;
$$;

drop trigger if exists post_identity_snapshots_immutable on public.post_identity_snapshots;
-- Existing snapshots cannot be changed. Deletion remains available to account-cascade cleanup.
create trigger post_identity_snapshots_immutable
before update on public.post_identity_snapshots
for each row execute function public.reject_identity_snapshot_mutation();
