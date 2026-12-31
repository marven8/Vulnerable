# Demo restoration — milestone-4/account-access

The original Batch 2 and Batch 3 interaction designs, early TypeScript and SQL requirements, and current route architecture were reconciled into a fictional local demo. No historical SQL was applied. The real backend, staff access checks and encryption path are retained, and the main branch is not part of this change.

## Demonstration without Supabase
- Open Home and select **Try interactive demo**, or select **Create your account** / **Sign in** and **Fill practice account details** / **Fill practice sign-in details**.
- The practice account is `member@example.test` / `Practice-only-123`. A fictional address ending in @example.test is accepted with that supplied practice password. No actual account is created or authenticated. Do not enter real credentials.
- The web demo activation flag can survive reload, but every sample interaction is held only in session memory and reset on exit or reload. Do not enter real private or identifying information. The journal simulation is not encrypted or uploaded.
- Simulation is available only on builds without configured Supabase. A configured build uses the real existing service paths.

## Restored interaction checklist
| Phase | Source behavior | Acceptance |
| --- | --- | --- |
| 0 Home | Optional temporary check-in, journal and support shortcuts; no storage or sharing | Browser |
| 1 Account | Direct entry, fictional validation/sign-in, consent preview, recovery, exit | Domain + browser |
| 2 Explore | Seeded fictional posts, topic/text search, counts, detail, simulated viewer | Domain + browser |
| 3 Vent | Title/body, topic, identity, limited default, response preferences, preview | Domain + browser |
| 4 Post management | Draft/save/resume/confirm discard, owner edit/remove, immutable public identity/audience/permissions | Domain + browser |
| 5 Responses | Typed responses, one-level nested replies, response restrictions, counts | Domain + browser |
| 6 Safety | Report, mute/block and undo, limited invitation decisions and revocation, simulated audience | Domain + browser |
| 7 Journal | Prompts, title/body, search, edit/delete, date, favorite/category, draft and opt-in autosave | Domain + browser |
| 8 Profile | Fictional name/username/avatar/bio/interests/topics, identity, visibility, safe preview | Browser |
| 9 Providers | Four distinctly fictional categories, filtering, details, save, inquiry, practice application | Domain + browser |
| 10 Notifications/help | Local typed preferences, simulated response inbox, read action, help route | Domain + browser |
| 11 Quality | TypeScript, web export, domain regression tests, guest + demo browser acceptance; latest Vercel preview and iPhone still require verification | See actual CI runs |

## Test commands
```sh
npm ci
npm run typecheck
npm test
npm run build:web
npx playwright install chromium
npm run test:web
```
The new demo regression file is `tests/demo-domain.test.ts`; browser journeys are in `browser-tests/demo-journeys.spec.mjs`. The existing guest/connected suites are retained. Connected acceptance uses its existing environment configuration. Source or test existence alone is not a passing result.

## Deferred launch work (not removed)
Supabase migration and real authentication, email verification and recovery, database-backed authorized data access, encryption/key recovery, provider verification and staff moderation, real inquiries and notifications, legal/privacy review, native installation and launch approvals. Keep the production hardening backlog in docs/OUTSTANDING-WORK.md. No payment feature or real staff privilege is granted by the demo.

## Local verification, December 25, 2026
- 47 unit/regression tests passed (existing tests included), using Node with the tsx loader because the shell's tsx CLI IPC socket is restricted.
- TypeScript and Expo web export passed; an iOS bundle export also passed before the final simulated deletion cleanup. A physical iPhone was not tested.
- The eight offline guest/demo browser journeys passed across the final suite and focused rerun using a mobile viewport. The connected real-auth journey was skipped because it requires its isolated service configuration.
- The browser initially lacked Chromium, so a temporary separately installed Chromium binary was used; no test runtime dependency or lock file was added to the repository.
- Hosted deployment and connected acceptance must be confirmed against the new commit. These results apply to the isolated fictional demo, not production readiness.

## SDK 58 verified baseline, December 25
The isolated SDK 58 candidate passed 56 unit tests, eleven offline browser journeys, connected browser and disposable database acceptance; dependency audit reported zero findings and the iOS bundle exported. It was promoted unchanged to the working demo branch and Vercel reported a successful deployment. These results supersede the earlier local-only counts above. Physical-device acceptance and production infrastructure are still deferred.

## Follow-up verification
The temporary Home check-in, journal privacy and pagination hardening, and checked-state accessibility improvements passed all twelve offline browser journeys, 60 unit tests, TypeScript, web export, iOS bundle export and seven isolated SQL suites locally. Connected-browser acceptance was skipped locally without the disposable services. The prior SDK 58 canonical build passed all four GitHub workflows; new commit checks are separate. Physical device testing remains unverified.

## Demo service workarounds — follow-up
- Fictional recovery request → simulated reset link → sample-password validation and completion. No credentials are changed or retained; the supplied practice login remains valid.
- Provider application → fictional reviewer approval/rejection/suspension → application status and approved sample listing. No credential verification, real staff permissions, or provider outreach.
- Received practice messages carry unread/read state; reports enter the separate fictional review queue and can be removed without affecting real data.
- The demo help page displays a Vercel source revision when available, allowing the public build to be compared against repository CI.
- Local practice data stays session-only. No live backend, encryption claim, real notifications, payment, clinical service or production migration is enabled.

The Vercel build is explicitly demo-only; `EXPO_PUBLIC_DEMO_ONLY=1` prevents connecting to Supabase even if public service configuration accidentally exists on that hosting project. Connected development CI uses its existing non-demo build command. A future real web release requires an explicitly reviewed non-demo build/deployment configuration.

## Persistent fictional multi-account workspace (follow-up)
The public web demo stores up to 20 fictional @example.test accounts locally in the same browser; all use the supplied public practice password, not real authentication. Sign-out preserves saved content, and Home/Profile allow switching or creating accounts. Shared posts/replies, consent-gated chats, limited-audience invitations and fictional provider requests are projected per account. Private profile settings, journals, drafts, activity preferences and saved listings are account-specific. Journal content in this demo is not encrypted; never enter real information. Browser storage is not a security boundary and data does not synchronize across devices; clearing storage removes it. Older temporary practice content cannot be recovered. Connected Supabase paths remain unchanged.

## Comment and reply discoverability (candidate)
Community feed cards show the author's welcomed response types and a prominent Comment action when responses are allowed. Both Comment and Open conversation lead to the same discussion and its visible response-type chooser. The welcomed-type chips also open the same composer with that permitted type selected. Send remains disabled until a permitted response and text are selected. Perspective explicitly includes respectful disagreement; advice includes candid, constructive feedback without requiring agreeable or uniformly gentle responses. Closed conversations are explicitly read-only. Replies open next to their parent and can continue through further reply levels, with display indentation capped for smaller screens. Hidden or removed ancestors hide/remove their descendants. Registered fictional accounts retain reply threads within the same browser and eligible recipients receive local notices according to their preferences. No connected service or production deployment configuration has changed. Candidate CI and public revision confirmation are tracked separately.


## Demo UI/UX modernization candidate
- A social feed-first home with current visible practice posts, compact check-in and accessible account controls; no new sharing or popularity metrics.
- Demo tabs use their own safe-area headers, with the original five destinations, accent colors and active triangle preserved.
- Explore uses expandable topic filters and community tools. Vent exposes actual topic, identity, audience and response summaries while secondary choices are collapsed. The existing preview and publishing validation remain unchanged.
- Discussion options, reply identity, journal entry options, reflection prompts, profile editor, 15 avatars, safety controls, directory filters, and messaging consent are available through accessible disclosure panels. Closed panels do not retain focusable controls; draft values remain in the owning screen state. Press feedback and reduced-motion-aware reveal transitions are included.
- Practice message bubbles and compact directory and notification presentations retain the existing permissions, requests and moderation behavior. Tests exercise expanded and collapsed states and a narrow viewport.
- This is a public-demo presentation change, not a real service launch. Existing storage and domain rules were not changed. Candidate CI and the public revision will be verified separately.


### Focused welcome, personal Home and Community
- Signed-out entry now offers a dedicated welcome screen, with existing demo entry, registration, sign-in and guest exploration actions; no tab strip on this welcome screen.
- Signed-in Home is a personal dashboard: greeting, optional temporary check-in, community entry, journal/support shortcuts, compose and header access to notifications, messages and profile.
- The community feed and its filters/comments remain on Explore (Community); account switching/creation, exit and help remain in Profile. The five existing tab routes, accents and triangle indicator are retained.
- Existing account/session, browser-local data, safety boundaries and real-service deferrals are unchanged. Browser regression journeys now navigate account controls in Profile and cover the welcome-to-Home-to-Community separation.

### Mobile browser navigation safe area
The web document follows the dynamic/visual viewport when the browser toolbar changes size; touch navigation reserves a minimum bottom clearance, respects device safe-area insets, and has explicit room for icons and labels. Native tab padding is unchanged. The browser acceptance workflow also runs an iPhone-sized WebKit viewport-resize test; this simulates mobile sizing, not a physical Safari device.
