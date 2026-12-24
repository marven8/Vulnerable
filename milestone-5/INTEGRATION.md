# Milestone 5 integration contract

## API endpoints

All routes require authentication middleware. The server derives the account ID exclusively from the verified session/token; never accept an owner ID from the request body.

- `POST /v1/me/profile` — create the authenticated user's profile; default identity is anonymous.
- `GET /v1/me/profile` — read own private profile/settings.
- `PATCH /v1/me/profile` — update own profile and visibility.
- `GET /v1/me/profile/preview` — return only the public projection currently visible to other people.

The handlers are represented by `src/profile-api.ts`. Map domain errors to HTTP statuses (400 validation, 401 unauthenticated, 403 unauthorized, 404 missing profile, 409 duplicate profile/username). Never return raw database errors.

## Database

Apply `database/001_profile_identity.sql` to PostgreSQL. The migration creates isolated tables and RLS policies because this repository has no canonical account/post schema yet. Once those schemas are restored, add foreign keys from `user_profiles.user_id` and `post_identity_snapshots.owner_user_id` to the real user table, and from `post_identity_snapshots.post_id` to the real post table.

Use `PostgresProfileRepository` and `PostgresPostRepository` with a parameterized SQL client. Each authenticated request must run in a transaction and set `SET LOCAL app.user_id = '<verified subject>'`. Do not use a database role that bypasses RLS for ordinary user requests.

For post creation, write the post and call `capturePostIdentity` using the same transaction. The snapshot insert must succeed or the post transaction must roll back. Never update a historical snapshot when a profile changes.

## Frontend

`app/ProfileIdentityScreen.tsx` is a React Native screen with an injected `ProfileScreenApi`. Implement that adapter using the authenticated API client and mount it under the existing Expo Router Profile route. The original repository has no app router or package configuration, so this screen is not yet wired into the app.

Photo URL entry is a temporary integration seam, not a secure upload implementation. Before enabling photo changes, implement authenticated upload to private object storage, validate MIME type and size server-side, strip EXIF metadata, generate controlled public thumbnails, and store only the server-issued asset URL.

## Privacy and safety

- Anonymous public presentation is the literal label "Anonymous"; it does not promise technical untraceability.
- Do not expose registration email, legal name, internal user IDs, credentials, or journal data in public projections.
- Profile visibility is enforced in the server projection and database access layer, not only by switches in the UI.
- Username uniqueness is enforced by a database unique index; translate conflicts to HTTP 409.
- Snapshot immutability is enforced by a database trigger. Any legally required deletion/anonymization workflow must be designed explicitly and audited rather than silently rewriting history.

## Validation status

The code and tests are committed to this branch. Automated tests, migration execution, API integration, photo upload, and device testing remain unverified because the repository does not yet contain the actual app/backend runtime or a configured database.
