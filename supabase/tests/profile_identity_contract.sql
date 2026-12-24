-- Manual database contract checks. Run after applying all migrations in a disposable Supabase test project.
begin;

do $$
begin
  if not exists (select 1 from information_schema.tables where table_schema='public' and table_name='profiles') then
    raise exception 'profiles table missing';
  end if;
  if not exists (select 1 from information_schema.tables where table_schema='public' and table_name='post_identity_snapshots') then
    raise exception 'post_identity_snapshots table missing';
  end if;
  if not exists (select 1 from pg_class where relname='profiles' and relrowsecurity) then
    raise exception 'profiles RLS must be enabled';
  end if;
  if not exists (select 1 from pg_class where relname='post_identity_snapshots' and relrowsecurity) then
    raise exception 'snapshot RLS must be enabled';
  end if;
  if not exists (select 1 from pg_trigger where tgname='post_identity_snapshots_immutable' and not tgisinternal) then
    raise exception 'snapshot immutability trigger missing';
  end if;
end;
$$;

rollback;
