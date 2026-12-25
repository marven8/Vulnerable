# Collection reliability – development acceptance

Migration 017 expands the bounded collection approach from Explore to seven additional connected views. It is additive and retains the legacy RPCs. No hosted database change is performed by this work.

- Community roots are ordered newest-first by timestamp and UUID; each root includes at most ten visible replies and a sentinel. The reply list has its own cursor. A focused root lookup preserves a selected older conversation after a reply.
- Drafts, response notifications, message threads, message history and professional support requests all use 25-item client pages with a server cap. Message history is rendered chronologically and can load older records. Thread lookup is independently scoped to the member, not limited to the current inbox page.
- A generation guard ignores stale requests after screen blur, refresh or query changes. Ordinary older-page failures preserve the loaded records and offer retry; explicit access-loss errors discard the affected cached list. Refresh retrieves current content rather than treating an earlier page as a live subscription.
- Activity summary uses complete permission-filtered counts in one database statement snapshot, with optional message/provider categories disabled by default. Counts no longer depend on a truncated list.
- SQL acceptance tests use fictional accounts only: 125 roots, 36 child replies, 161 notices, 112 drafts, 107 threads, 106 messages and 106 support requests. Verify same-timestamp cursors, no duplicate or missing rows, page caps, focused lookups, opt-outs, hidden parent replies, outsiders, actor mismatch and blocking. This is a functional test, not a throughput benchmark.
- Connected browser acceptance exercises real local publication of more than one response page and injects a one-time failure on the next-page RPC. It checks the first page remains visible and retries to retrieve the earlier root and its reply.
- Local verification: all 67 TypeScript unit tests passed, TypeScript checked clean, all 17 ordered migrations and 13 SQL suites passed, including fresh isolated snapshot restore. Full disposable stack and browser acceptance are checked separately by CI. No physical device or hosted service testing is implied.

Limit: keyset pages are deterministic for a static ordered collection. Mutable collections can change between requests; explicit refresh reconciles current state. This is not a live subscription or a transactional snapshot across all pages.
