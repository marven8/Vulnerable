# The Vulnerable — Milestone 5: Profile and Identity

This folder contains an isolated TypeScript domain implementation for the supplied Milestone 5 specification. It is intentionally not wired into the application because the checked repository currently contains no application source, package manifest, database schema, or backend project to integrate with.

## Implemented domain behavior

- Three identity modes: `ANONYMOUS`, `PSEUDONYMOUS`, and `PERSONAL`.
- Username normalization and basic validation.
- Field-level public profile projection.
- Anonymous and pseudonymous identity presentation.
- Per-post identity snapshots, separate from the account's default identity.
- Service methods that derive the account being changed from the authenticated user ID, rather than trusting a user ID in request data.
- Tests for privacy projection and historical identity stability.

## Important integration requirements

1. Merge these types and functions into the existing backend rather than creating a second identity system.
2. Implement persistence with unique username constraints and immutable post identity snapshot columns.
3. Enforce authorization in the API and database layer; UI hiding is not authorization.
4. Add an authenticated HTTP controller and DTO validation using the application's actual framework.
5. Add profile creation, editing, visibility controls, and a preview screen to the existing Expo Router app.
6. Bind post creation to `capturePostIdentity` in the same transaction as post creation.
7. Define account deletion and username-change behavior for historical content.
8. Never expose registration email, private account identifiers, session data, or journal content in public profile responses.
9. Validate photo uploads and URLs; do not trust arbitrary client-supplied media URLs.
10. Do not describe anonymous content as technically untraceable. Internal moderation/audit access must be separately authorized.

## Test command after integration

The test file uses Vitest. Once the real project manifest and dependencies are restored, add Vitest and run:

```sh
npx vitest run milestone-5/tests/profile-identity.test.ts
```

These tests have not been executed in this repository. The repository has no package manifest or installed dependencies. This is a domain-layer implementation, not a completed or production-ready Milestone 5.
