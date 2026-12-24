# Milestone 3 verification checklist

This checklist separates checks that can run in GitHub Actions from checks that require a configured Supabase development project, a test inbox, or a physical iPhone.

## Native authentication setup

1. Configure the app with the development Supabase project URL and public anon key using `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
2. In Supabase Authentication URL Configuration, add the exact redirect URL `thevulnerable://auth/callback` to the allowed redirect URLs.
3. Confirm email confirmation is enabled for the development project.
4. Keep the standard confirmation email template using Supabase's confirmation URL redirect behavior; do not hard-code a production URL into the app.
5. Apply the registration legal-acceptance migration to a disposable development database only.

The native client uses Expo SecureStore through a chunked adapter for Supabase auth storage. The adapter writes versioned chunks below 1,800 UTF-8 bytes each and commits a manifest only after all chunks are stored. The verification callback exchanges the PKCE code at `/auth/callback`. A successful exchange persists the resulting session in SecureStore. This avoids relying on a single large SecureStore item, which is important for the Expo SDK 52 dependency line.

## Development database checks

- Apply `supabase/migrations/202612240005_registration_legal_acceptance.sql` to a disposable Supabase project.
- Register a test user with matching Terms and Privacy versions; confirm one legal_acceptances row is created with server-generated timestamps.
- Attempt an insert with missing Terms acceptance, missing Privacy acknowledgement, or a mismatched Privacy version; confirm the auth-user insert is rejected.
- Confirm authenticated users can read only their own acceptance row and cannot insert, update, or delete acceptance records directly.
- Re-run the migration in a disposable reset environment to confirm it applies cleanly.

Do not run these checks against production.

## Real email and iPhone checks

- Install a development build on a physical iPhone with the development Supabase environment configured.
- Register a new test email address and confirm the message arrives.
- Open the verification link on the same iPhone; confirm it opens The Vulnerable and completes the PKCE exchange.
- Confirm the app reaches its post-verification destination.
- Force-close and reopen the app; confirm the authenticated session is restored.
- Confirm a second use of the same verification link is rejected safely.
- Repeat with an expired link and a network interruption.

## Current verification boundary

GitHub Actions covers unit tests, TypeScript typechecking, Expo public config validation, and an iOS JavaScript bundle export. The registration tests also exercise chunked session round-tripping, Unicode-safe chunk boundaries, replacement cleanup, and removal with a mock SecureStore enforcing a 2,048-byte per-item limit. These automated checks do not apply the SQL migration, send email, exercise Supabase Auth, or install/run the app on a physical iPhone.

Terms and Privacy content remains draft material pending owner/legal review. No production migration or deployment is authorized by this checklist.
