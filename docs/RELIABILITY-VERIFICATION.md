# Development reliability and integrity pass

Working definition: development-only improvements to the existing app and its disposable database. No change to runtime dependencies or main. The repair revision builds on verified commit b41f48ed22b5398f2c6a0aa500679456569563d2 (all four remote workflows and Vercel deployment succeeded).

## Implemented behavior and limits

- Migration 016 adds account-scoped, atomic mutation receipts for community publication (including publishing a saved draft), draft save/update, root/nested responses and member messages. A UUID is held in memory by the mounted composer until a successful result or changed request. On ambiguous network errors the app offers a manual retry with unchanged content; it never automatically replays on app reload. The database returns the original result for matching retries, rejects changed payloads with the same key, and does not duplicate the underlying record or its side effects. Receipt rows are inaccessible to client roles, contain only a private SHA-256 payload fingerprint, UUIDs, result metadata and creation time (no extra plaintext message/post copies), and cascade on account deletion. Fingerprints are not encryption. Receipts are retained in the development schema; a production retention policy is not implied. Existing legacy RPCs are retained for compatibility and do not offer retry-key semantics.
- The connected Explore feed uses stable 25-item keyset pages (timestamp + UUID), server-side audience/block/mute/search filtering, and a per-topic published index. Explicit refresh replaces the cached feed. An older-page network failure retains the already loaded page and exposes a retry. Changing filters or leaving the tab invalidates outstanding requests. Response counts are evaluated for bounded, selected posts only.
- Connected message read receipts advance through the exact latest returned message, not the clock at the time of acknowledgment. Message creation timestamps advance monotonically per locked conversation; an unseen later message remains unread and older read acknowledgments cannot move the cursor backward.
- Busy identity selectors, message inputs, conversation navigation and edit controls prevent modifications during selected write operations. Existing revision checks and mounted-screen guards remain.

## 15-task development ledger

| # | Area | Status / evidence |
|---|---|---|
| 1 | Interrupted connections | Implemented replay-safe manual retry for four write classes; connected browser intentionally loses an acknowledgment after server commit. Cross-restart retry remains out of this scope. |
| 2 | Duplicate writes | Implemented transaction-scoped receipts and regression checks; real concurrent CI scenario is separate. |
| 3 | Loading, error and navigation behavior | Improved connected feed retry and mutation feedback; guarded selected in-flight controls. |
| 4 | Automated feature testing | Added four unit tests, one SQL suite, connected fault injection and independent-session CI concurrency script. Existing acceptance suites retained. |
| 5 | Large collection loading/search | 25-row feed pages; 76 equal-timestamp visible rows traversed without omission or duplication. Other large collections still need individual review. |
| 6 | Concurrent multi-user writes | CI script tests eight identical post attempts, eight identical response attempts, sixteen intentionally distinct responses, two competing draft edits and independent actor key ownership. |
| 7 | Database validation/permissions | Strict actor scope, key reuse validation, revoked direct receipt access, bounded cursors; existing policies are used by every replay-safe operation. |
| 8 | Indexes/query performance | Added published topic/time/id index; existing status/time index covers unfiltered feed. Count work bounded before aggregation. Broad benchmark not claimed. |
| 9 | Failed/interrupted transactions | Invalid publication rolls back without consuming draft or recording the retry key. Same key can be used for a valid request after failure. |
| 10 | Unauthorized private access | Guest/actor permission assertions; private feed post excluded; existing role and journal suites rerun. |
| 11 | Source quality | Scoped audit of publishing, reply, feed and messaging code. Complete repository-wide audit remains open. |
| 12 | Automated stress | Bounded data traversal and multi-session collision test; this is not a load capacity certification. |
| 13 | Stronger error handling | Explicit ambiguous-save feedback and retained results on failed older-page load. |
| 14 | Isolated recovery | New in-memory PostgreSQL-compatible snapshot restored synthetic private post, journal ciphertext, actor permissions and retry receipt to a fresh database. Not a hosted backup or full Supabase recovery. |
| 15 | Regression/security checks | New tests included in existing application, connected browser and database workflows. Fresh remote verification reported separately. |

## Reproduce

Application checks: `npm run typecheck`, `npm test`, `npm run build:web`, `npm run test:web`.
Full Supabase development database checks run on the disposable GitHub Actions stack. The concurrency script is deliberately hard-wired to its localhost:54322 test DB and uses randomized fixture accounts.

Optional isolated SQL + snapshot rehearsal (no application dependency change):
```sh
npm install --prefix /tmp/vulnerable-recovery-deps --no-save --no-package-lock --ignore-scripts @electric-sql/pglite@0.6.4
PGLITE_MODULE_DIR=/tmp/vulnerable-recovery-deps/node_modules/@electric-sql/pglite node scripts/test-isolated-database.mjs
```
The rehearsal uses stub Auth and storage schemas with real PostgreSQL-compatible roles and policies. It cannot verify full Supabase authentication/storage services or actual device encryption. All records are synthetic.

## Local verification

64/64 unit tests, TypeScript, web export, 12/12 offline browser journeys, 16 migrations, 12 SQL suites, and fresh snapshot restore passed. Connected browser and independent-session concurrency require the disposable remote stack. The production-readiness estimates are not certification or a performance capacity claim.

## Expanded collections follow-up

See [COLLECTION-VERIFICATION.md](COLLECTION-VERIFICATION.md) for migration 017, seven paged collections, a permission-filtered activity summary, and large synthetic fixtures. All 67 local tests and 13 isolated SQL suites passed; no hosted migration was applied.
