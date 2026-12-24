-- Milestone 5: profile, visibility and immutable per-post identity snapshots.
-- Apply with the Supabase CLI to a development database first; never run against production without review.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  identity_mode text not null default 'anonymous' check (identity_mode in ('anonymous','pseudonymous','personal')),
  username text unique,
  display_name text,
  photo_url text,
  bio text,
  interests text[] not null default '{}',
  support_topics text[] not null default '{}',
  visibility text not null default 'public' check (visibility in ('public','members','private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[a-z0-9_]{3,24}$'),
  constraint display_name_length check (display_name is null or char_length(display_name) <= 50),
  constraint bio_length check (bio is null or char_length(bio) <= 240),
  constraint interests_count check (cardinality(interests) <= 12),
  constraint support_topics_count check (cardinality(support_topics) <= 12),
  constraint pseudonymous_requires_username check (identity_mode <> 'pseudonymous' or username is not null)
);

create table if not exists public.post_identity_snapshots (
  post_id uuid primary key,
  author_id uuid not null references auth.users(id) on delete cascade,
  identity_mode text not null check (identity_mode in ('anonymous','pseudonymous','personal')),
  public_label text not null,
  public_photo_url text,
  created_at timestamptz not null default now(),
  constraint snapshot_label_length check (char_length(public_label) between 1 and 50),
  constraint anonymous_snapshot_label check (identity_mode <> 'anonymous' or (public_label = 'Anonymous' and public_photo_url is null))
);

create index if not exists profiles_visibility_idx on public.profiles (visibility);
create index if not exists post_identity_author_idx on public.post_identity_snapshots (author_id);

create or replace function public.set_profile_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_profile_updated_at();

alter table public.profiles enable row level security;
alter table public.post_identity_snapshots enable row level security;

drop policy if exists "profile owner can read own profile" on public.profiles;
create policy "profile owner can read own profile" on public.profiles
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "profile owner can insert own profile" on public.profiles;
create policy "profile owner can insert own profile" on public.profiles
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "profile owner can update own profile" on public.profiles;
create policy "profile owner can update own profile" on public.profiles
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "profile owner can delete own profile" on public.profiles;
create policy "profile owner can delete own profile" on public.profiles
for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "author can read own identity snapshots" on public.post_identity_snapshots;
create policy "author can read own identity snapshots" on public.post_identity_snapshots
for select to authenticated using (auth.uid() = author_id);

drop policy if exists "author can create own identity snapshots" on public.post_identity_snapshots;
create policy "author can create own identity snapshots" on public.post_identity_snapshots
for insert to authenticated with check (auth.uid() = author_id);

-- Deliberately no client UPDATE/DELETE policy for snapshots: historical presentation is immutable.
-- Public profile and post projections must be served by a trusted API that applies visibility rules
-- and returns only the safe fields. Do not expose the profiles table through unrestricted views.
