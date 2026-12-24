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
