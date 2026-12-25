# The Vulnerable

Expo Router / React Native application scaffold with a Supabase-backed Milestone 5 profile and identity foundation.

## Active application implementation

- Anonymous, pseudonymous, and personal identity modes.
- Optional username, display name, private profile photo storage, bio, interests and support topics.
- Public, members-only and private profile visibility.
- Authenticated-user-scoped profile service and Supabase Row Level Security.
- Server-side public-profile projection that excludes registration email, internal user ID and journal content.
- Profile editor, public-preview route and per-post identity selection in the Vent composer.
- Separate immutable post identity snapshots.
- Automated domain/service tests, database contract checks and GitHub Actions verification.

The root-level app and Supabase migrations are the active implementation for this branch.

## Earlier backend-neutral prototype

The milestone-5/ folder retains an isolated PostgreSQL/domain/API prototype with field-level visibility controls and its own tests. It is a reference implementation only; it is not mounted into the Expo app and its PostgreSQL schema is not used by the Supabase migrations. Do not apply both database schemas or wire both profile services into one runtime. The active app implementation is the root-level src/ and supabase/ code.

## Interactive demo (no backend required)

On a build without configured Supabase public URL/key, choose **Try interactive demo** on Home, or practice registration/sign-in with **Fill practice account details** or **Fill practice sign-in details**. The fictional example is `member@example.test` and `Practice-only-123`. No approval, email delivery, real account, or paid service is required.

The demo includes fictional Explore conversations, complete post/draft/response flows, simulated audience invitations and safety controls, private-in-session journal editing, profile previews, fictional provider discovery and applications, and response notification preferences. All demo writing and changes are in memory and reset on exit or reload. This is a demonstration: not encrypted journal storage, actual messaging, verified professional care, or a monitored community. Use fictional information only.

To run the demo locally, install dependencies and use `npm run web` without Supabase environment variables. The static web export is `npm run build:web`. See [demo restoration and acceptance](docs/DEMO-RESTORATION.md).

## Run locally

1. Install Node.js 20 or newer.
2. Run npm install.
3. Copy .env.example to .env and set a Supabase project URL and anon key.
4. Apply the root-level SQL migrations to a disposable development Supabase project using the Supabase CLI.
5. Run npm start.

Do not put a Supabase service-role key in the app. The app uses the authenticated user's Supabase session and database RLS.

## Development browser and native authentication

Use an isolated development project, never production. Configure its Auth redirect allowlist with the exact web preview origin followed by /auth/callback (and /auth/callback?type=recovery), and the native thevulnerable://auth/callback (and thevulnerable://auth/callback?type=recovery). Web authentication uses PKCE and the current HTTPS or localhost browser origin; verification links must be opened in the same browser or device where signup/recovery began. Native authentication retains the app scheme. Browser connected acceptance uses an isolated local Supabase instance and local mail catcher, without real inboxes or hosted credentials.

## Verify

- npm test
- npm run typecheck
- Run supabase/tests/profile_identity_contract.sql in a disposable database after applying migrations.

GitHub Actions runs the root application checks and the isolated prototype checks separately.

## Remaining integration boundaries

This repository previously contained only a README. The current root app is a clean scaffold, a partial reconciliation of the original screen fragments and starter manifests, not an exact recovery of the older 35-file source collection. The active root includes registration with versioned consent and a native PKCE callback, persisted-session adapter, protected profile/journal routes, sign-in, sign-out and password recovery. Real email/inbox and device verification remain outstanding. Community posts, permitted responses, limited invitations, blocks, reports and opt-in in-app response notifications are connected to development RPCs. Native encrypted journal storage, recovery-code setup, entry creation/edit/deletion and autosave are connected in the development branch. Browser journal key storage, physical device/recovery verification, provider and moderator operational verification, push delivery and emergency support remain unfinished. The current review branch includes a provider directory, application form and role-gated staff queues.

The community publication RPC atomically creates the post and its immutable identity snapshot. The trusted feed/read RPCs return only safe projected fields. Direct table access to community records is denied; access to limited posts requires accepted invitations and block checks. See docs/COMMUNITY-IMPLEMENTATION.md.

Profile photos are uploaded to a private storage bucket. A trusted public-profile delivery endpoint must mint scoped signed URLs for other viewers before public profile photos are enabled; the current public projection does not expose a raw private path. The image picker disables EXIF capture, but server-side image re-encoding/metadata stripping still needs to be added before production use.

The public-preview screen calls the server-side get_public_profile RPC. The raw profiles table remains owner-only under RLS. Members-only currently means any authenticated account; a separate membership/verification model is not present in this scaffold.

Do not describe anonymous posts as technically untraceable. Server-side account association may remain necessary for moderation and abuse prevention. Do not deploy or apply migrations to production until reviewed and explicitly approved.
