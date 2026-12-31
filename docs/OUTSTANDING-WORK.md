# 18-step recovery and verification ledger — December 25, 2026

Canonical development branch: `milestone-4/account-access`. The previous verified SDK 58 baseline is commit `b1ce35a6f2f3f262761ec60ffac6d06b8d066337`. All four workflows passed on both the isolated candidate and canonical branch after promotion, and Vercel reported a successful deployment. The follow-up revision passed local tests as recorded below; its fresh remote checks are separate. Green means the named development/disposable test passed; it does not mean a hosted database, signed app or live safety operation was verified.

| Step | Scope | Current state / remaining work |
|---|---|---|
| 1 | Repository inspection | Root Expo Router and root migrations authoritative; preserve canonical branch and main. |
| 2 | Original source reconciliation | Available files/archives cross-referenced and interactions restored; exact 35-file collection remains incomplete. |
| 3 | Dependency security | Expo SDK 58, reproducible lockfile, zero npm audit findings at verified baseline; scoped fingerprint override tested. Continue monitoring. |
| 4 | Application integration | Community, profile, activity, followed discussions, member messages, provider directory, applications, structured requests, journal, and staff review integrated; local/CI acceptance. |
| 5 | Backend functionality | Seventeen development migrations; disposable full SQL and connected browser passed. Hosted configuration remains deferred. |
| 6 | Community privacy/publishing | Audience invitations, immutable identity, owner edits, typed/nested responses, mute/block visibility and reporting covered by disposable SQL tests. Hosted multi-account verification remains. |
| 7 | Notifications/moderation | Response preferences, private followed discussions, message/provider activity, role-gated queues and audit actions. External delivery and real moderation operations deferred. |
| 8 | Encrypted journal | Native client-side authenticated encryption, owner-only envelopes, recovery, foreground-lock hardening and paginated local search. Secure web key storage and physical-device/recovery verification remain. |
| 9 | Database migrations | Seventeen ordered development migrations passed local isolated startup; do not apply to hosted systems without authorization. |
| 10 | Hosted database configuration | Deferred pending explicit authorization and reviewed configuration, backup/restore rehearsal. |
| 11 | Database acceptance | Full disposable Supabase permission/contract suite passed SDK 58 baseline. Added pagination regression with equal timestamps and cross-owner checks; Seven isolated SQL suites passed locally; confirm in fresh full Supabase CI. |
| 12 | App-to-server connection | Connected disposable browser passed real local signup, verification, profile, community and password recovery. Hosted credentials/redirects and real mail remain. |
| 13 | Navigation/routing | Five-tab and provider navigation, focused web scene accessibility, corrected sign-out, optional check-in and mobile browser tests; physical-device and manual demo review remain. |
| 14 | Account access/recovery | Fictional registration/sign-in/recovery and real disposable auth checked; physical phone and real inbox remain. |
| 15 | TypeScript/bundling | SDK 58 CI: 56/56 tests, TypeScript and iOS export passed at baseline. Follow-up local: 60/60 unit tests, TypeScript and iOS export passed. |
| 16 | Automated integration | SDK 58: 11 offline journeys + connected disposable workflow passed. Follow-up local: all 12 offline journeys passed, including check-in and checked-state regression; connected browser skipped without isolated service configuration. |
| 17 | Test environment | Disposable database/mail catcher and browser CI. Reproducible npm ci; avoid repeated external rate-limit retries. |
| 18 | Preview/iPhone | Canonical Vercel demo deployed successfully. Native JS/Hermes bundle exported; signed installation or physical iPhone test remains unverified. |

## Baseline evidence

- Application CI (56 unit tests, TypeScript, zero audit findings, iOS bundle): https://github.com/marven8/Vulnerable/actions/runs/51794783870
- Offline browser: https://github.com/marven8/Vulnerable/actions/runs/51794783836
- Database privacy: https://github.com/marven8/Vulnerable/actions/runs/51794783838
- Connected browser: https://github.com/marven8/Vulnerable/actions/runs/51794783869
- Canonical Vercel deployment: https://vercel.com/vulner/vulnerable/HASW6zxDxno4ZeAW27LgBCv6VEY8

## Follow-up local verification

- 60 unit/regression tests, TypeScript, web export, iOS bundle export, 12 offline browser journeys and seven isolated SQL suites passed. The connected browser journey requires the disposable service configuration and was skipped locally.
- Initial Home check-in test detected a missing browser checked state; explicit aria-checked across radio and checkbox controls corrected it, and the full suite passed.
- No signed iPhone installation, hosted service, or real email was tested in this pass.

## Reliability follow-up

See [RELIABILITY-VERIFICATION.md](RELIABILITY-VERIFICATION.md) for the 15-task development ledger. The new revision locally passed 64 unit tests, 12 offline browser journeys, 16 migrations and 12 SQL suites plus a fresh in-memory snapshot restore. The prior revision b41f48ed passed all four remote workflows (51796014550, 51796014553, 51796014542, 51796014531) and Vercel. Fresh remote concurrent and fault-injection acceptance is separate.

## Deferred release gates

- Hosted Supabase configuration and approved migration plan, verified backups, isolated restore rehearsal, monitoring and rollback instructions.
- Real email delivery and redirect verification; real authenticated multi-device and physical iOS/Android acceptance.
- Native journal device recovery, key lifecycle/recovery, screen exposure and biometric/passcode evaluation; reviewed secure browser key storage before enabling web journal.
- Scoped delivery and server-side metadata stripping of private profile photos.
- Operational provider verification, scheduling if approved, support and moderation staffing, incident response, retention/privacy and legal reviews.
- External notifications and any actual professional/messaging service delivery beyond the connected development simulation.
- Native signing, app-store approval and release authorization; payment/subscriptions only if needed and explicitly approved.

No production data or live services were changed. Readiness percentages are planning estimates, not certified test scores.

## Expanded collections follow-up

Seven additional connected collections now support bounded cursor traversal, retry, and current-session permission checks. Complete activity counts no longer inherit list truncation. See [COLLECTION-VERIFICATION.md](COLLECTION-VERIFICATION.md) for the new acceptance scope and refresh limitations. PR #4 merged into the canonical branch at b4301515867deb1ff548e8792a83f298d2691459. All four post-merge workflows passed.

- Application CI: https://github.com/marven8/Vulnerable/actions/runs/51849270636
- Browser acceptance: https://github.com/marven8/Vulnerable/actions/runs/51849270659
- Database privacy acceptance: https://github.com/marven8/Vulnerable/actions/runs/51849270888
- Connected browser acceptance: https://github.com/marven8/Vulnerable/actions/runs/51849270687

Repository-wide audit and remaining provider/staff collection repair are recorded in [FINAL-CURRENT-SCOPE-AUDIT.md](FINAL-CURRENT-SCOPE-AUDIT.md). PR #6 passed all four candidate workflows and merged into the canonical branch; the final post-merge check links and sign-off criteria are in that report. The previously deferred release gates remain unchanged.

