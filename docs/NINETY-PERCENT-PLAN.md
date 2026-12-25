# Restoration and 90% readiness plan

Targets chosen by the owner: interactive demo 100%; application development 90%; backend development 90%; overall production readiness 90%. These are goals, not verified percentages. Production readiness includes release-critical safeguards, real deployment and operational checks; they cannot be marked complete by simulated behavior.

## Work sequence
| # | Work package | Current evidence / next action |
|---|---|---|
| 1 | Permanent data and synchronization | Added development migration 010 for account-owned drafts, revision-checked updates/deletion, atomic publication, safe immutable post editing, optional titles, server-filtered search. Frontend composer, feed and detail wired. Existing and new community SQL suites passed in an isolated PostgreSQL-compatible runtime with stub auth principals; full disposable Supabase CI required. |
| 2 | Private messaging and member interactions | One-level nested responses, parent same-post constraint, hidden parent access, report/block visibility and reversible owner-only mute added in migration 010. Consent-based private messaging requires a dedicated opt-in, block/report, retention and moderator-access implementation; do not expose real direct messaging before these controls are tested. |
| 3 | Professional support and appointments | Existing four-category verified directory, applications, saved providers and separate role-gated reviews remain. Next: explicit inquiry consent, status tracking, provider response and cancellation, independent verification; no booking/payment or clinical record collection until approved. |
| 4 | Administration and moderation | Existing role-gated queues preserved; post/reply visibility improved and browser-safe confirmation added. Next: queue filters, independent review audit, reported-message scope, report status, operational review. |
| 5 | Journal security and privacy | Existing encrypted native envelope retained. Next: compatible encrypted metadata, lock/recovery/key lifecycle and physical-device tests. Browser journal remains guarded without reviewed secure key storage. |
| 6 | Notification expansion | Existing response preference/inbox preserved; hidden-parent and muted-response notices filtered. Next: opt-in followed discussion, inquiry and message notifications; no live external delivery configured. |
| 7 | Mobile UI/visual refinement | Guest/demo navigation and connected edit/confirmation improved. Verify responsive layout, keyboard/focus, accessibility and physical phone acceptance. |
| 8 | Performance, reliability and security | Revision conflict handling, authorization tests, search bounds, 48 unit tests, TypeScript and browser acceptance. Full connected and DB workflow must pass; dependency audit, migration rollback/backup and end-to-end release review still needed. |

## Demo acceptance target
The restored demo already passed eight browser journeys and the owner confirmed the Vercel link works. Demo data is fictional and resets on exit/reload. Confirm every feature on the deployed desktop/mobile view, including privacy controls, provider examples, notifications, help and navigation before calling it 100%.

## Release boundary
All new SQL is development-only. Do not apply it to a hosted or production database or modify main without explicit authorization. No subscription/payment, real professional credentials, emergency monitoring or external messaging is enabled by this change.
