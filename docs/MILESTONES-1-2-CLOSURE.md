# Milestones 1–2 closure audit

## Milestone 1
- Current root application has one Expo Router entry and five named tabs. Preserve this integrated scaffold; it is not an exact recovery of the earlier source collection.
- Partial recovery: supplied starter/milestone-2 manifests, tracker, changelog, Explore source and duplicate rebuild ZIPs are reconciled in SOURCE-RECOVERY-1-3.md. Full original 11/14/35-file collections and Batch 2/3 app source remain unavailable. No older app entry overwrites the active router.
- iOS JS bundle export is a build check, not an install. A signed native build (or an SDK-compatible development client) and an actual iPhone are required to check launch, tabs, and relaunch. No signing account/device was available. Do not upload, publish, or initiate paid builds without authorization.

## Milestone 2
- Align client and server public visibility. Hide private projections from everyone including their owner; the owner can still read their raw profile through RLS.
- Hide raw photo paths from public projections and future public identity snapshots until a trusted photo-serving endpoint is available. The raw path includes an account ID. Existing profile-photo storage remains private; profile preview no longer promises an unavailable public image.
- Explicit table grants, owner-only row policies and database-side photo path ownership.
- Community, limited audience, drafts and private journal domain rules are covered by tests. They are not a substitute for real community publishing or encrypted journal persistence; those features remain unimplemented in this scaffold.
- Disposable Supabase CI applies all migrations and checks real PostgreSQL roles, owner/cross-user access, public projection, storage object metadata isolation, immutable snapshots, and registration consent when its migration is present. Fixture data is rolled back. No production credentials or linked database are used.
- Full acceptance remains conditional on actual test results and end-to-end account/app tests. Never claim hosted Supabase, email delivery, device testing or encrypted journal checks passed based on CI alone.
- New ownership constraint is NOT VALID for migration compatibility; review existing rows and validate it before production rollout.

## Manual iPhone acceptance (when a device/build is available)
1. Install a compatible signed development build onto the authorized iPhone.
2. Open Home, Explore, Vent, Journal and Profile, then return Home; no crashes or broken routing.
3. Close and reopen, verify session and permissions, verify registration callback and recovery link using a development test inbox.
4. Record device/OS, build commit, actual results, failures, and screenshots without real account details.
