# The Vulnerable

Expo Router / React Native application scaffold with Milestone 5 profile and identity foundations.

## Milestone 5 implementation

- Anonymous, pseudonymous, and personal identity modes.
- Optional username, display name, private profile photo storage, bio, interests and support topics.
- Public, members-only and private profile visibility.
- Owner-scoped profile service and Supabase Row Level Security.
- Server-side safe public-profile projection that excludes registration email, internal user ID and journal content.
- Profile editor, public-preview route and per-post identity selection in the Vent composer.
- Separate immutable post identity snapshots, with account deletion cleanup still permitted.
- Automated domain/service tests, database contract checks and GitHub Actions verification.

## Run locally

1. Install Node.js 20 or newer.
2. Run npm install.
3. Copy .env.example to .env and set a Supabase project URL and anon key.
4. Apply the SQL migrations to a disposable development Supabase project using the Supabase CLI.
5. Run npm start.

Do not put a Supabase service-role key in the app. The app uses the authenticated user's Supabase session and database RLS.

## Verify

- npm test
- npm run typecheck
- Run supabase/tests/profile_identity_contract.sql in a disposable database after applying migrations.

GitHub Actions runs the TypeScript tests and typecheck on this development branch and pull requests targeting main.

## Important integration boundaries

This repository previously contained only a README. The current branch is a clean application scaffold, not a recovery of the older 35-file source collection. Community post creation, response APIs, authentication screens, journal encryption, professional verification, moderation, and emergency support are not implemented by this milestone scaffold.

The post_identity_snapshots table is an integration seam because no existing community-post table was present to attach it to. The Vent composer captures the intended identity choice, but it does not yet publish a post or persist the snapshot. A future community-post transaction must create its post row and identity snapshot atomically, and public post reads must join through a trusted API projection.

Profile photos are uploaded to a private storage bucket. A trusted public-profile delivery endpoint must mint scoped signed URLs for other viewers before public profile photos are enabled beyond the owner's preview. The image picker disables EXIF capture, but server-side image re-encoding/metadata stripping still needs to be added before production use.

The profile-preview screen calls the server-side get_public_profile RPC. The raw profiles table remains owner-only under RLS. Members-only currently means any authenticated account; a separate membership/verification model is not present in this scaffold.

Do not describe anonymous posts as technically untraceable. Server-side account association may remain necessary for moderation and abuse prevention. Do not deploy or apply migrations to production until reviewed and explicitly approved.
