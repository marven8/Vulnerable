# Source recovery — Milestones 1–3 (2026-12-24)

## Evidence
- Uploaded `vulnerable_rebuild_foundation (1).zip` and `(2).zip` are byte-identical (SHA-256 123ba5f06ca20b4281aaa35eea052c7fcafd7b3d454d46a751f29e23fd5f4b43). Archive integrity passed. The archive expressly describes itself as an early rebuild and its mobile/App.tsx is a placeholder five-tab shell; its database migration directory is empty. Its FastAPI health endpoint does not implement registration or privacy.
- Uploaded `preview.tsx` and `preview (1).tsx` are byte-identical (SHA-256 993561f828e2e92c4fe9e8fd1ccac11d16206b78d2828d66e325a88f832f283f). They contain the Explore screen, not a cumulative Batch 2/3 app.
- Uploaded package.json v0.2.0, app.json v0.1.0, strict tsconfig, README, CHANGELOG, and DEVELOPMENT_TRACKER recover the original starter configuration and Milestone 2 acceptance intent. Neither App.batch2.tsx nor App.batch3.tsx was present in the files or exact-name Library search.
- Original requirements: five primary tabs, cream/lavender/sage theme, anonymous/pseudonymous/personal identity, community/limited audiences, private journal separate, public browsing and authentication for protected services. No real identity forced; journal server must receive only ciphertext, not keys or plaintext.

## Reconciled implementation
- Preserve active Expo Router entry, current version, Supabase migrations, account flows, profile implementation, and strict TypeScript configuration. Restore cream splash, platform scripts/settings, typography, Home shortcuts and Explore topic layout. No duplicate app entry or nonfunctional Explore chevrons.
- Restore the intended audience selection alongside independent post identity as a preview only; default limited. No invitations, posts, or journal storage are claimed implemented.
- Explicit native PKCE configuration matching the code-exchange callback, backed by native secure random / SHA-256 where missing. Regression test checks real Supabase client request shape against a mock transport. Prevent duplicate in-flight registration submissions and separate policy links from the consent checkbox.
- Preserve the newer SQL and tests. See the Milestones 1–2 closure audit for database testing boundaries. No hosted DB, production deployment, signed developer build, physical iPhone, or email delivery verified here. Original Batch files remain missing; do not mark exact source recovery complete.

## Follow-up: user-supplied Files 4–8
- File 4 Home: restore the greeting, gentle check-in, reassurance and reminder; preserve actual tab shortcuts, registration and (on Milestone 4) sign-in.
- File 5 Explore: already recovered; preserve six topic cards without pretending they open live conversations.
- File 6 Vent: restore labeled multiline composer, character counter, blank-input validation and clear no-publish warning. Keep per-post identity selection and limited-by-default audience.
- File 7 Journal: restore reflection prompts and card; preserve private/login gate where implemented. No editing, encryption, or storage is implied.
- File 8 Profile: preserve actual editor, authentication and public profile preview. Restore original profile wording and safe settings links only; blocked-member management and provider discovery are still unavailable. Key the authenticated editor by account and reject mismatched sessions before saving. Retain existing photo until profile update succeeds; cleanup after save is best-effort.
- Markdown/HTML copy artifacts (escaped JSX brackets and linked spacing.sm values) were not copied into executable files. The original cumulative Batch 2 and 3 files remain missing. These five screen fragments are not proof of the other original batches.

The auth-session provider now also gates the Profile and Journal tabs in Milestone 3; Vent draft state is remounted on account changes in both branches. New profiles initially select private visibility (existing preferences remain unchanged). Photos selected but abandoned before a successful save may still require orphan cleanup; actual device photo behavior is unverified.
