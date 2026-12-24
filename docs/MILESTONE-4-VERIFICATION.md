# Milestone 4 — Account access verification

## Implemented in this branch

- Email/password sign-in through Supabase Auth.
- Sign-out from the authenticated profile screen.
- Password-reset email request with a native deep-link return URL.
- Recovery callback code exchange and dedicated new-password screen.
- Password update through the authenticated Supabase session.
- Shared auth-session state from Supabase's persisted session.
- Sign-in gating for the Profile and Journal tabs while leaving public Home and Explore previews available.
- Allowlisted post-sign-in return paths to prevent open redirects.
- Automated tests for password policy, recovery redirect, and safe return-path handling.

## Automated checks

GitHub Actions should run:
- `npm test`
- `npm run typecheck`
- `npx expo config --type public`
- `npx expo export --platform ios`

## External integration checks still required

Use a disposable development Supabase project and test email inbox. Do not use production.

1. Sign in with a confirmed test user and verify the Profile and Journal gates open.
2. Sign out and verify the private tabs return to their signed-out state.
3. Request password recovery and verify the email arrives.
4. Open the recovery link on the same iPhone and verify it opens the app at the new-password screen.
5. Update the password and verify the new password works while the old password no longer works.
6. Force-close and reopen the app to verify session restoration and sign-out persistence.
7. Try an expired or reused recovery link and confirm the app fails safely.

The app's current journal is still a non-persistent preview. Authentication gating does not mean journal storage or end-to-end encryption has been implemented. Do not enter sensitive journal content until those protections are built and independently reviewed.

## Dependency and release note

The previous dependency installation reported 26 advisories. Identify and triage affected packages before release; do not apply broad dependency upgrades without compatibility testing.

No production migration, deployment, or real-world account operation is authorized by this document.
