# The Vulnerable

An Expo Router / React Native community-support and private-reflection application. This development branch preserves the original five-tab navigation (Home, Explore, Vent, Journal, Profile) and includes a fictional interactive demo that does not require a hosted backend.

## Try the interactive demo

On a demo build with no Supabase public URL/key configured, choose **Try interactive demo** from Home. You can also practice registration, sign-in and password recovery using the supplied fictional details: `member@example.test` / `Practice-only-123`. No actual account, email, administrator approval or payment is required.

- Optional, transient Home check-in and navigation to reflection/support.
- Fictional community browsing and search, posts/drafts, chosen identity, limited invitations, three response types and nested replies.
- Reports, mute/block, followed discussions, local notification preferences and fictional moderation exercises.
- Consent-based practice member messaging, professional categories, fictional directory, saved listings, applications and structured requests.
- Practice journal prompts, categories, favorites, dates, search, drafts, editing and deletion.
- Profile settings, protected identity visibility preview, practice account recovery and help.

Only the demo activation flag can persist across a browser reload. The fictional writing, personal choices and activity reset on exit or reload. The optional check-in is never stored or sent and clears when leaving Home. **Use fictional data only.** The demo journal is not encrypted, nothing is submitted to staff or real professionals, and the demo is not a monitored or emergency service.

## Connected development mode

The root Expo app and ordered root Supabase migrations are authoritative. A build configured with a development Supabase URL and public/anonymous key uses the connected paths instead of the fictional demo.

- Account registration with versioned consent, PKCE email confirmation, sign-in, sign-out and password recovery.
- Anonymous, pseudonymous and personal identity selection; optional profile fields, owner-only profile storage and safe public projections; immutable published post identity.
- Community drafts, publication/edit/removal, audience invitations, server-enforced reply permissions, one-level nested responses, block/mute, reporting, followed discussions, opt-in activity and paginated Explore search.
- Account-scoped retry receipts protect selected writes when a mounted composer retries the same content after a lost acknowledgment. No across-reload automatic resend.
- Member-message consent and scoped access. Messages are account-restricted, not end-to-end encrypted.
- Distinct support-provider categories, reviewed listings, applications, saved providers, structured requests and role-gated review queues. No real appointment scheduling, billing or clinical records.
- Native journal encryption of title, body, category, favorite and status; the server receives ciphertext and limited envelope metadata only. Device-local search and paginated older entries. Foreground/focus locking invalidates stale unlock requests; actual physical-device and recovery testing remain required.

Web connected journal access remains deliberately guarded until secure browser key storage is reviewed. The private photo bucket does not expose paths in public-profile projections; scoped other-viewer image delivery and server-side metadata handling remain release work. Anonymous identity is not technically untraceable. Member/staff roles are not granted by the demo.

## Run locally

1. Install a supported Node.js version (CI uses Node 22).
2. Run `npm ci` to install the committed, audited SDK 58 dependency lockfile.
3. For a fictional demo, leave Supabase environment variables unset. Run `npm run web` or `npm start`.
4. For **isolated development only**, set the development project public URL/anon key from `.env.example` if present. Apply the reviewed root SQL migrations to a disposable development Supabase project using the Supabase CLI. Never add a service-role key to the app.
5. Build static web output with `npm run build:web` (output: `dist-web`).

Development Auth redirect allowlists must use the exact web preview origin with `/auth/callback` (and `/auth/callback?type=recovery`) and native `thevulnerable://auth/callback` (and the recovery variant). Web PKCE links must open in the browser that initiated the request. CI uses a disposable local Supabase instance and local mail catcher, not real inboxes or hosted credentials.

## Verification

```sh
npm ci
npm test
npm run typecheck
npm audit
npm run build:web
npx playwright install chromium
npm run test:web
npx expo export --platform ios
```

The four GitHub workflows cover application checks, guest/demo browser acceptance, disposable database privacy policies, and connected browser acceptance. A JavaScript/Hermes bundle export does not establish that a signed native app installs or works on a physical phone.

- [Demo walkthrough and boundaries](docs/DEMO-RESTORATION.md)
- [Development and release ledger](docs/OUTSTANDING-WORK.md)
- [Readiness plan](docs/NINETY-PERCENT-PLAN.md)
- [Reliability, concurrency and isolated recovery verification](docs/RELIABILITY-VERIFICATION.md)

## Source recovery and release boundaries

Earlier recovered prototypes and supplied SQL are reference designs, not additional active schema or runtime. The isolated `milestone-5/` prototype, if present, must not be mounted or applied alongside the root app. The exact original 35-file source set was not fully recovered; the active root reconciles available sources and newer verified functionality.

Do not apply migrations to hosted/production databases, enable real professional or emergency operations, change main, activate paid infrastructure or submit an app-store release without explicit authorization. The demo is intended for presentation and evaluation; see the release ledger for the remaining real-device, operational, privacy and security gates.
