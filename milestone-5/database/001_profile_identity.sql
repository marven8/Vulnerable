-- Milestone 5 profile/identity schema (PostgreSQL).
-- This migration is intentionally isolated because the repository currently has no
-- established users/posts schema. Add FK constraints to the application's canonical
-- user and post tables when those identifiers and table names are confirmed.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id uuid PRIMARY KEY,
  identity_mode text NOT NULL DEFAULT 'ANONYMOUS'
    CHECK (identity_mode IN ('ANONYMOUS', 'PSEUDONYMOUS', 'PERSONAL')),
  username text,
  display_name varchar(60),
  photo_url text,
  bio varchar(240),
  interests jsonb NOT NULL DEFAULT '[]'::jsonb,
  support_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  profile_visible boolean NOT NULL DEFAULT false,
  display_name_visible boolean NOT NULL DEFAULT false,
  photo_visible boolean NOT NULL DEFAULT false,
  bio_visible boolean NOT NULL DEFAULT false,
  interests_visible boolean NOT NULL DEFAULT false,
  support_topics_visible boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT username_format CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,24}$'),
  CONSTRAINT pseudonym_requires_username CHECK (identity_mode <> 'PSEUDONYMOUS' OR username IS NOT NULL),
  CONSTRAINT interests_array CHECK (jsonb_typeof(interests) = 'array'),
  CONSTRAINT support_topics_array CHECK (jsonb_typeof(support_topics) = 'array')
);

CREATE UNIQUE INDEX IF NOT EXISTS user_profiles_username_unique
  ON user_profiles (lower(username)) WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS post_identity_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id text NOT NULL,
  owner_user_id uuid NOT NULL,
  identity_mode text NOT NULL CHECK (identity_mode IN ('ANONYMOUS', 'PSEUDONYMOUS', 'PERSONAL')),
  display_name varchar(60) NOT NULL,
  username varchar(24),
  photo_url text,
  captured_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT post_identity_snapshot_post_unique UNIQUE (post_id)
);

CREATE INDEX IF NOT EXISTS post_identity_snapshots_owner_idx
  ON post_identity_snapshots (owner_user_id);

-- Snapshot records are append-only: historical public presentation must not silently
-- change when the account's current profile or default identity changes.
CREATE OR REPLACE FUNCTION prevent_identity_snapshot_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'post identity snapshots are immutable';
END;
$$;

DROP TRIGGER IF EXISTS post_identity_snapshot_immutable ON post_identity_snapshots;
CREATE TRIGGER post_identity_snapshot_immutable
  BEFORE UPDATE OR DELETE ON post_identity_snapshots
  FOR EACH ROW EXECUTE FUNCTION prevent_identity_snapshot_mutation();

-- Enable row-level security. The API must set app.user_id transaction-locally after
-- authenticating the request. Never trust a user ID supplied by request JSON.
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS user_profiles_owner_only ON user_profiles;
CREATE POLICY user_profiles_owner_only ON user_profiles
  USING (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
  WITH CHECK (user_id = nullif(current_setting('app.user_id', true), '')::uuid);

ALTER TABLE post_identity_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_identity_snapshots FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS post_identity_snapshots_owner_read ON post_identity_snapshots;
CREATE POLICY post_identity_snapshots_owner_read ON post_identity_snapshots
  FOR SELECT USING (owner_user_id = nullif(current_setting('app.user_id', true), '')::uuid);
DROP POLICY IF EXISTS post_identity_snapshots_owner_insert ON post_identity_snapshots;
CREATE POLICY post_identity_snapshots_owner_insert ON post_identity_snapshots
  FOR INSERT WITH CHECK (owner_user_id = nullif(current_setting('app.user_id', true), '')::uuid);
