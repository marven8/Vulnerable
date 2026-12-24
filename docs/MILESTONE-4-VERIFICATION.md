# Milestone 4 — Account access verification

## Implemented in this branch

- Email/password sign-in through Supabase Auth.
- Sign-out from the authenticated profile screen, with user-facing failure handling.
- Password-reset email request with a native deep-link return URL.
- Recovery callback code exchange and dedicated new-password screen.
- Password update through the authenticated Supabase session.
- Shared auth-session state from Supabase's persisted session, protecting against an initial session lookup overwriting a newer auth event.
- Sign-in gating for the Profile and Journal tabs while leaving public Home and Explore previews available.
- Allowlisted post-sign-in return paths to prevent open redirects.
- Recovery-mode gating before a password can be changed.
- Automated tests for password policy, recovery redirect, and safe return-path handling.

## Latest verified automated checks

Commit: `c036c44329e7f43bd3a3dd189422e1793bf60cd4`

GitHub Actions push run #104 completed successfully. All steps passed:
- `npm install`
- Dependency audit report
- `npm test`
- `npm run typecheck`
- `npx expo config --type public`
- `npx expo export --platform ios`

The workflow run is a push run; it is not evidence of a successful PR-targeted run.

## Dependency audit

The latest CI installation reported 20 advisories: 19 moderate and 1 high, with no critical advisory in that run. The high advisory is in the transitive `image-size` dependency (JXL/HEIF and ICNS parser denial-of-service issues). A compatible upgrade has not been verified; a previous attempted override broke Expo Metro image processing and was reverted. The moderate advisories are primarily in the Expo SDK 52 toolchain and transitive packages. Do not apply a broad Expo major upgrade as part of this milestone without a dedicated compatibility upgrade and device validation.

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

## Branch and release boundaries

PR #3 is stacked on PR #2 and must remain based on the Milestone 3 branch until the prerequisite is reviewed. The Milestone 3 branch has advanced since the current Milestone 4 base; GitHub currently reports the branches as diverged (Milestone 4 is 8 commits behind and 28 commits ahead). Resolve that synchronization carefully before considering the PR mergeable. Neither PR is to be merged without explicit owner approval.

No production migration, deployment, or real-world account operation is authorized by this document.
