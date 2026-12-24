# 18-step recovery and verification ledger — 2026-12-24
The numbering follows the current audit work packages, not milestone numbers. Green means passed in a disposable/local verification environment, not an app-store release or hosted acceptance.

| Step | Scope | State / evidence |
|---|---|---|
| 1 | Repository inspection | Local verification passed; root Expo Router is authoritative. |
| 2 | Original source reconciliation | Partial: recovered Files 4–8, manifests, screen previews and theme; original App.batch2.tsx, App.batch3.tsx and exact older source collection unavailable. Keep active implementation. |
| 3 | Dependency security | Partial: install still reports 19 advisories (18 moderate, 1 high), primarily Expo transitive dependencies; do not force incompatible changes. |
| 4 | Application integration | Partial: provider directory, application and staff queues added; connected browser and device testing pending. |
| 5 | Backend functionality | Partial: community, journal, provider and moderation migrations present; local database passed at a9ca55e; additional role assertions retesting. |
| 6 | Community privacy and publishing | Local pass: run 51647956648; hosted two-account checks remain. |
| 7 | Notifications and moderation | In-app response preferences and moderation staff UI exist; push, private messages/inquiries, followed-discussion notifications and operating procedures remain. |
| 8 | Encrypted private journal | Native crypto and owner-only envelope tested; recovery on another physical device, biometric lock/recovery, key rotation and secure web storage remain. |
| 9 | Database migrations | Nine migrations passed clean disposable startup on a9ca55e; added account-guard tests retesting. |
| 10 | Hosted development database configuration | Blocked on authorized development project connection and application of reviewed migrations. |
| 11 | Database acceptance | All nine migrations and five suites passed on a9ca55e; new account-guard assertions had a test delimiter error, repaired at 38812fd, retesting. |
| 12 | App-to-server connection | Local connected browser workflow added; first runner hit CLI format incompatibility, corrective retry. Hosted URL/key and redirect configuration outstanding. |
| 13 | Navigation/routing | Five-tab and provider guest browser journeys pass; web PKCE redirect and in-app Vent confirmation corrections added; connected journey pending. |
| 14 | Account access/recovery | Screens and domain tests pass; actual mail and recovery flow planned in local CI; hosted inbox and physical iPhone pending. |
| 15 | TypeScript/application compilation | Pass: run 51649894777; 41/41 tests, config and iOS JS export. |
| 16 | Automated integration | 41/41 application tests, three guest browser journeys; connected browser and new SQL role assertions pending. |
| 17 | Test environment preparation | Disposable database and browser workflows present; new CLI supports config.jsonc, corrective conversion added; hosted preview outstanding. |
| 18 | Live preview/iPhone | Web export/browser passed. No hosted preview update, signing or physical installation yet. |

## Evidence
- Baseline database: https://github.com/marven8/Vulnerable/actions/runs/51647956648 (pass)
- Provider app: https://github.com/marven8/Vulnerable/actions/runs/51649413898 (39 tests passed)
- Updated app: https://github.com/marven8/Vulnerable/actions/runs/51649894777 (41 tests passed)
- Updated guest browser: https://github.com/marven8/Vulnerable/actions/runs/51649894806 (pass)
- First connected workflow: https://github.com/marven8/Vulnerable/actions/runs/51649894735 (setup error before any authenticated tests; corrected, not counted as a pass)
- PR 2 is registration; PR 3 is the stacked integration branch. Both require reviewer/user merge. No deployment, production migration or signed build performed.
