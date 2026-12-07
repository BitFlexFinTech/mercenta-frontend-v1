# PROJECT_STATUS.md — mercenta-frontend-v1 (THE PLATFORM — source of truth)

> **A NEW CHAT RESUMES BY READING THIS FILE.** The project's rules
> (`.clinerules/operating-model.md` §12) say chat is not project memory; this file is the memory.
> Read: this block → "THE PLAN" → the starting point it names. Do not ask the owner to re-explain.

## CURRENT RESUME STATE
LAST COMPLETED TASK:      **INTEGRATIONS PHASE 4 — THE TWO AMAZON CARDS (2026-12-07) — BUILT AND LIVE-VERIFIED, but the phase is NOT COMPLETE: the mandatory deployed click-through still fails (blocker (b) below).** (a) **The cards got their credential fields.** `amazon_sp_api` and `amazon_ads` both declared `authMethod: 'oauth'` with `fields: []`, so an operator had NO WAY to enter the credential Mercenta actually holds — an LWA REFRESH TOKEN plus the app client id and secret. Both now render a form (refresh token + client id + client secret), store it in Vault, and carry a `serverSecretName` so the allowlist and the registry stay pinned equal. (b) **The live test is EVIDENCED, not invented:** probed 2026-12-07, `POST https://api.amazon.com/auth/o2/token` answers `401 {"error":"invalid_client"}` for a bad credential AND accepts the parameters as a QUERY STRING, so no request-body plumbing was needed. (c) Allowlist 15→17; declared tests 18→20; homepage `validate:all` **219 PASS / 0 FAIL**. (d) **LIVE 3/3** through the deployed `integration-connect`: both cards reach Login With Amazon and Amazon itself answers. (e) The click-through spec was EXTENDED to cover this phase's UI, as the rule requires. (f) THREE MORE GUARDS added for the data-shape blocker (a PO with no `brandId`; a message with no `createdAt`).
CURRENT VERIFIED STATE:   **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE (§Integrations Phase 4 is PARTIAL).** The cards, fields, tests and live proof are done and deployed; **the mandatory deployed click-through FAILS INTERMITTENTLY** on blocker (b), so per `.clinerules/ui-phase-clickthrough-verification.md` the phase cannot be called complete. **Stage 0 CONTINUES: 17 are UNPORTED** of the 82 client `/api/*` paths.
CURRENT BRANCH:           platform repo: `feat/ai-studio-suite`; homepage repo (`/Users/tadii/Desktop/1. Mercenta`): `main`
LAST VERIFIED COMMIT:     platform: `5089a69` · homepage: `20a7c07` (§Integrations Phase 4). Never trust a hash written here over `git log`.
GITHUB PUSH:              PUSHED — homepage `origin/main` @ `20a7c07`; platform `origin/feat/ai-studio-suite` @ `5089a69`
DEMO DEPLOYMENT:          DEPLOYED (2026-12-07, §Integrations-4) — both hosts serve `assets/index-CHA02Xz_.js` (the EXACT local size), asset size audit **0 mismatches on BOTH hosts**. Same safe order (assets first, `index.html` LAST).
LIVE VERIFICATION:        **PARTIAL.** (1) **Phase 4's own deliverable IS verified, 3/3, through the deployed `integration-connect`** (temporary operator JWT created and deleted in the same run): both Amazon cards reach **Login With Amazon** and Amazon itself answers `401 Client authentication failed`; `integration-secrets-status` answers for both. (2) **THE MANDATORY DEPLOYED CLICK-THROUGH DOES NOT PASS.** `npx playwright test --config=e2e/playwright.deployed.config.ts` fails **intermittently**: sometimes the Integrations screen renders and the Rotate test passes; sometimes the **admin overview crashes at the app-root error boundary before the screen is reached**. The crash site MOVES — observed at `some`, `localeCompare`, `split`, `slice`, `toUpperCase`. **This is NOT a Phase 4 defect**; it is blocker (b). **The spec is CORRECT to fail: it is the gate working.**
OUTSTANDING BLOCKER:      **(a) THE OPERATOR SESSION — unchanged.** A successful connect/rotate from the UI needs a Supabase OPERATOR session; the demo establishes only the app's own session, so the server refuses `OPERATOR_REQUIRED`. The UI reports it honestly, but **the action cannot complete**. **(b) THE DATA-SHAPE CLASS — now the HARD blocker, because every UI phase depends on the console rendering at all.** The live tables do not match the domain types: `purchase_orders` has **no `line_items` column**; a PO can have **no `brand_id`**; `messages` rows have **no `createdAt`**. The admin overview reads such fields **unguarded**, so it crashes on load — **five sites, ONE class**. Three were guarded; **guarding them one at a time is the WRONG fix and has been proven so three times.** **THE RIGHT FIX and the exact next action: make each DB-backed read shape-safe in ONE place per entity (a normaliser, as `fetchPurchaseOrders` now does for `lineItems`), OR align the schema (add + backfill the columns).** This must be done BEFORE more UI phases. **(c)** `palletline`, `delta_fulfillment`, `rakazo` have NO evidenced endpoint — manual connect. **(d)** The static host THROTTLES large transfers — ALWAYS re-audit sizes after a deploy. **(e) DHL is still the only integration with no credentials anywhere on this machine.**
NEXT TASK:                **FIX BLOCKER (b) — the data-shape class — BEFORE any further UI phase.** Give every DB-backed read the same guarantee `fetchPurchaseOrders` now gives for `lineItems`, so a row missing a field yields the domain type's safe default instead of `undefined`. Then re-run the click-through until it passes **REPEATEDLY** (it is intermittent, so one green run is NOT proof). **Only then Phase 5** (the OpenRouter key box in the AI panel — which SUPERSEDES §0.4y's option-B decision and must correct that record — plus the 8 OpenRouter paths) and **Phase 6** (the 9 Amazon/Printful paths, simulated) — then RESUME the original plan: the remaining 17 `/api/*` paths, then Stage 0.4/0.5 deploy + verify.
EXACT NEXT STARTING POINT: (1) **the new rule**: `.clinerules/ui-phase-clickthrough-verification.md`; (2) **the click-through**: `e2e/playwright.deployed.config.ts` + `e2e/deployed-integrations-rotate.spec.ts` (run: `npx playwright test --config=e2e/playwright.deployed.config.ts`); (3) the rotate client: `src/lib/integrations/connectClient.ts`; (4) the console screens: `src/next/screens/admin/AdminIntegrationsScreen.tsx` + `AdminIntegrationsView.tsx`; (5) run `npm run validate:all` in the homepage, and `npm run validate:all` + `npm run typecheck` in the platform.
PLAIN SUMMARY (OWNER-FACING): **The two Amazon cards are built and working** — each now has a box for the three credentials Mercenta actually holds, and I proved live that both reach Amazon and that Amazon itself replies. **But I am NOT calling this phase finished, because your new rule says I cannot.** The rule requires me to open the real site in a real browser and check — and when I do, **the console sometimes crashes on load**. I traced it: the live database's tables are **missing fields the code expects** (one table has no line-items column at all, some orders have no brand, messages have no timestamp), and the overview screen reads those fields without checking. I fixed three; the crash simply moved to the next one. **Chasing them one at a time is the wrong fix — proved three times — so I stopped and am telling you instead.** The right fix is to make each database read hand back a safe, complete shape in ONE place. **That is the next job, and it must come before any more UI work**, because nothing on the console can be browser-verified while the overview crashes. The Amazon cards themselves are done and live. **No action needed from you.**
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer (the Amazon cards, the live 3/3, the guards) + senior-software-architect (root cause vs symptom — stopping the one-at-a-time chase) + project-manager (a gate that is CORRECT to fail must be reported as failing, never waived) · WHY: the owner said "continue"; the recorded NEXT TASK was Phase 4, and the new click-through rule governs whether it may be called complete.

---

## THE PLAN — 10 STAGES (each verified live before the next)

Work one stage at a time: implement → verify with real evidence → report → next.

**STAGE 0 — Supabase as the single back-end (no VPS).**
CONFIRMED CAUSE of the "Unexpected token '<'" JSON error and the `NETWORK_ERROR`s: a static host
runs no back-end, so `/api/*` returns the `index.html` page; the app then tries to read HTML as JSON.
Supabase is already configured (URL + keys; the homepage repo holds `supabase/migrations/`, 30
migrations; this repo has `src/lib/supabase.ts`). Supabase's own Functions host the server-side calls
and hold the secrets, so no VPS is needed.
DO: point every `/api/*` call at Supabase (Functions or the database) behind the existing seam, keep
the mock path working with no credentials, then verify: a screen that used to error loads real rows.

**PROGRESS (2026-12-06) — SET 0.3 reads + ALL DHL writes + the footer-badge path + the admin writes (0.3z–0.4m) + ALL partner actions (0.4p–0.4q) + the 5 SP-API governance ACTIONS (0.4r) + the 7 AGENCY paths (0.4s) + the 3 TALENT CONCEPT paths (0.4t) + the 3 TALENT STORE + MOCKUP paths (0.4u) + the admin APPEARANCE write (0.4v) + the sign-out endpoint and the CDN image proxy (0.4w) + the Super-Admin AI-keys read AND config write (0.4x–0.4y) DONE. 17 `/api/*` paths remain unported (a measured UPPER BOUND — see validate:api-port).**
· **0.1 DONE** — the platform's browser-safe Supabase pair (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`;
  values in the gitignored `.env.local`, names added to `.env.example`). **Proved**: `auth/v1/health` → 200 and a
  REAL row read from the `brands` table. The platform's Supabase client is live.
· **0.2 DONE** — ONE `/api/*` base owner (`src/lib/api/apiBase.ts`; default `/api`, one switch `VITE_API_BASE`) and
  `apiRequest` now **FAILS CLOSED** on a non-JSON reply — the "Unexpected token '<'" screen crash is FIXED. Gate:
  `scripts/validate-api-seam.mjs`, wired into `validate:all`, mutation-proved.
· **0.3a DONE** — the LIVE database was **9 migrations behind** the repo (021–030 had never been applied), and
  three tables the persistence port referenced had NO migration at all. `supabase db push` applied 021–030, and the
  new, additive **031** (`031_create_domain_persistence_gaps.sql`, homepage `5f56465`) created the three gap tables.
  **Proved**: `supabase migration list --linked` shows Local == Remote **001–031**; the new tables answer HTTP 200;
  `brand_onboarding` no longer 404s (was PGRST205). Guard declarations (documented, NOT weakened): `STAGE0_SCHEMA_SCOPE`
  in the E6 guard (read by F5/F5b/F6) + F4 repointed, E5 J1 repointed, an exact-file `:(exclude)` in
  `validate-data-preservation`. An UNDECLARED new migration still FAILS F4 (mutation-proved).
· **0.3b DONE** — the admin OVERVIEW is served by Supabase. `platform_admin_state` (migration **032**; RLS with an
  admin + brand policy and NO blanket allow-all) holds the platform's demo admin fixtures, seeded with **103 rows
  GENERATED from `server/platformState.ts`** (tenants 23, agencies 18, cases 5, liveMessages 7, purchaseOrders 7,
  campaigns 5, payouts 7, crmNotes 3, commercialSettings 23). The **`platform-admin-overview`** Edge Function reads the
  table with the SERVICE key (the browser publishable key returns **0 rows** — VERIFIED) and returns the overview.
  **Proved**: the function returns **HTTP 200** with the full real overview, and `fetchAdminOverview` now routes to it
  when Supabase is configured. Guards declared (documented, NOT weakened): `STAGE0_SCHEMA_SCOPE` extended, F4/J1
  repointed, `validate-data-preservation` gained exact-file `:(exclude)`s + the function-count floor 18 → 19, and the
  shared `_shared/rateLimit.ts` gained this function's bucket + policy.
· **0.3c DONE** — the DHL shipments/pickups read is served by the **`platform-dhl-shipments`** Edge Function (same
  pattern: `dhlShipments`/`dhlPickups` collections in `platform_admin_state`, migration **033**, seeded from
  `server/dhlApiProxy.ts`). **Proved**: the function returns **HTTP 200** `{ok:true, shipments:2, pickups:1}`;
  `fetchDhlShipments` now routes to it when Supabase is configured.
· **0.3d DONE** — the DHL collection-addresses read is served by `platform-collection-addresses` (flattened from the
  seeded `tenants` payloads; NO new table/migration). **Proved**: HTTP 200 with **23 addresses** (all tenants);
  `?brandId=brand-astonish` → **1**.
· **0.3e DONE** — the Marketing Studio read is served by `platform-marketing-studio` (`socialPosts`/`emailCampaigns`
  collections, migration **034**, seeded from `server/platformState.ts`). **Proved**: HTTP 200 `{socialPosts:3, emailCampaigns:2}`.
· **0.3f DONE** — `/api/admin/platform-config` is served by `platform-platform-config` (the `platformConfig` row;
  clientId/region/configured only — NEVER `clientSecret`/`refreshToken`). **Proved**: HTTP 200 `{platformMode:demo, …}`.
· **0.3g DONE** — session issuance is served by `platform-auth-session` (mints the SAME token shape; uses a Supabase
  FUNCTION SECRET set via `--env-file`, never in the repo/bundle; validates role/vertical + a registered brand tenant;
  a **tight** 30/min budget because it mints a credential). **Proved**: admin → token + tier `admin_staff`;
  brand-astonish → `partner:brand-astonish`; invalid role → HTTP 400 refused.
· **0.3h DONE** — `/api/partner/summary` is served by `platform-partner-summary`: it VERIFIES the caller's session token
  (HMAC with the same `MERCENTA_SESSION_SECRET`) and returns ONLY that brand's rows, with internal resale/margin/commission
  fields STRIPPED. **Proved**: a brand-astonish token → tenant `brand-astonish`, internal fields ABSENT, POs=1 (no
  `internalResaleValueGbp`), payouts=1, cases=1, liveMessages=1; **no token → HTTP 401**.
· **0.3i DONE** — `/api/dhl/commission` is served by `platform-dhl-commission`: it VERIFIES the session token and
  REQUIRES tier `super_admin` (matching the server). **Proved**: Super Admin → 200 (`mode: percentage`, `ratePct: 12.5`);
  brand → **403**; no token → **401**.
· **0.3j DONE** — the platform functions are DEMO-GATED: `supabaseFunctionsBase()` (the ONE owner of the
  `/functions/v1` base) resolves ONLY in demo mode, so the demo fixtures can never appear on the LIVE address.
  Gate: `validate-api-seam` asserts it (confined to the function body), mutation-proved.
· **0.3k DONE** — `/api/dhl/track/:waybill` is served by `platform-dhl-track`: session-verified, brand-scoped, and
  SANITISED to the server's whitelist (only non-brand viewers get `_internal`). **Proved**: owner brand → 200 (internal
  fields ABSENT); other brand → **403** cross-tenant; no token → **401**.
· **0.3l DONE** — `/api/admin/spapi/governance` is served by `platform-spapi-governance` (vault STATUS only — no secret
  VALUE; `asinOwnership` derived from the seeded tenants, stored once). **Proved**: HTTP 200 (staffAccess 4, incidents 1,
  vulns 2, piiBuffer 3, auditLog 2, asinOwnership 23).
· **0.3m DONE** — `/api/dhl/documents/:waybill/:docType` is served by `platform-dhl-document`: session-verified,
  brand-scoped, and the SAME tier-sanitised template (only a non-brand viewer sees the carrier base + commission).
  **Proved**: owner brand label → 200 (no Carrier Base); staff invoice → shows Carrier Base; other brand → **403**;
  no token → **401**.
· **0.3o DONE** — `/api/dhl/calculate-po` (the DHL rate/landed-cost quote) is served by `platform-dhl-calculate-po`.
  **Proved byte-identical to the original server calculator** (pieces 24 · chargeable 196.1 kg · P=673.67 / Y=815.96 /
  K=958.24 · commission 58.35); a brand's cross-tenant quote is refused (403); a token-less call is 401.
  **Discoveries fixed at source in the same step:** (i) the function first called `rateLimitGuard` with the wrong
  signature and an undeclared bucket (500) — corrected; (ii) its bearer check was case-sensitive (401) — corrected;
  (iii) it read `rows[0].payload` as an array although `platform_admin_state` is keyed `PRIMARY KEY (collection, id)`
  (one item per row) — corrected (404 → 200); (iv) the SERVER's `/api/dhl/calculate-po` `return`ed WITHOUT responding
  when a brand had no resolved tenant (a hang) — fixed in `server.ts` too; (v) the homepage `.env`'s
  `SUPABASE_SECRET_KEY` was invalid for project `jcjevaepsweoeiawfurr` — replaced (value never printed; REST 200 proved)
  and a NEW gate `validate-supabase-env-coherence` (auto-discovered; proved able to fail; sha256 `773caa8b…`) ends the class.
· **SET 0.3 (the READ path) is COMPLETE.** The remaining groups are DECLARED, not undefined: **(a) the DHL WRITES**
  (`book-po`/`book-storage`/`pickup`/address POST/DELETE/commission POST) — they CHANGE state and need a **PERSISTENCE**
  design; **(b) the ACCOUNTING endpoints** (`/api/accounting/*`) — **HMRC/Xero provider integrations**. Then
  **0.4**/**0.5** (deploy + live verification).
· **0.3p DONE — THE FIRST WRITE: the DHL booking.** `/api/dhl/book-po` + `/api/dhl/book-storage` are served by
  `platform-dhl-book`. **The persistence design:** the booking → `dhlShipments`, the pickup → `dhlPickups`, an audit row
  → `auditLog`, the PO status → the existing `purchaseOrders` row, and the commission ledger → `dhlCommission` — written
  in a documented ORDER with a COMPENSATING rollback (a failed step deletes what was already written; a partial booking
  is never left behind; the caller gets 500 naming the failed step). **PROVED live**: shipments 2 → 3, pickups 1 → 2,
  the audit row written, commission `412.80 → 471.15` (exactly +`58.35`); a brand's cross-tenant PO is 403; no token is
  401. **The test booking was then DELETED and the ledger restored** (shipments back to 2, pickups 1, auditLog 0,
  commission `412.80`/2), so the demo dataset is unchanged. **De-duplication:** the DHL arithmetic moved to its ONE owner,
  `_shared/dhlCalc.ts`; the quote function imports it and still returns IDENTICAL numbers (673.67 / 815.96 / 958.24;
  commission 58.35).
· **0.3q DONE — the DHL pickup WRITE.** `/api/dhl/pickup` is served by `platform-dhl-pickup`: the pickup is written to
  `dhlPickups` AND an audit row to `auditLog`, with the same compensating rollback. **DEFECT FIXED AT SOURCE in both the
  function and `server.ts`:** a caller naming no brand used to be silently defaulted to `tenants[0]` — a non-brand caller
  must now name the brand (400). **PROVED live:** 401 (no token) / 400 (no brand) / 200 (persisted pickup); a brand
  naming another brand is still booked against ITS OWN tenant; pickups 1 → 3 — then DELETED again (back to 1, auditLog 0).
· **0.3r DONE — the LAST DHL writes.** The commission setting (`POST /api/dhl/commission`, SUPER-ADMIN only, the rate clamped
  to 0–45% and the fee to £0–500) and the collection-address add/remove (`POST` + `DELETE`) are served by
  `platform-dhl-commission` + `platform-collection-addresses` — one function per path, reusing the 0.3p write pattern.
  **SECURITY DEFECT FIXED:** the address READ had NO login check — per-tenant contact names, phone numbers and emails
  were readable by anyone with the function’s URL. It now REQUIRES a session (401 without), exactly as the server always
  did. **PROVED live:** read 401 / 200; add 200; remove 200; remove-again 404; missing fields 400; commission 403 (brand),
  401 (no login), 200 (Super Admin) with **99 → 45** (the clamp). Test data then REMOVED + the commission RESTORED
  (12.5% / £8.50, auditLog 0, addresses 1). **Every DHL write now runs on Supabase.**
· **0.3s DONE — the public footer-badge read, AND AN HONEST CORRECTION.** `/api/public/footer-badges` is served by
  `platform-public-footer-badges` (PUBLIC, matching the server); its 8 seeded rows come from
  `039_seed_footer_badges.sql`, GENERATED from the platform's own badge seed. **PROVEN: PARITY IDENTICAL** (7 enabled
  badges, same order as `platformState.listPublicFooterBadges()`). **⚠ CORRECTION (this stage):** my earlier statement
  that only the ACCOUNTING endpoints remained was an ASSUMPTION, not a reading of the code, and it was WRONG. Measured
  from the client, **about fifty** `/api/*` calls are still unported: AI/provider-backed; admin data writes/reads;
  partner PO/case/message actions; agencies/talent; catalog-feed/cdn-img; auth/logout; SP-API vault ops. It is recorded
  in NEXT TASK so the scope can never be mis-stated again.
· **0.3u DONE — the Super-Admin footer-badge LIST.** The same badges function serves `?scope=admin` (SUPER-ADMIN only,
  ALL badges, enabled and disabled). **PROVED live:** public 200/7; admin no login 401; admin as a brand 403; admin as
  Super Admin 200/8 (incl. the disabled DHL Express). The badge path's WRITES (add/edit/reorder/remove) remain unported —
  the inventory gate is path-level and counts partial porting as unported, so the figure is never under-stated.
· **0.3v DONE — the badge REMOVE.** Deleting a footer badge runs on Supabase (SUPER-ADMIN only) and writes an AUDIT
  row. **PROVED live:** 401 (no login) / 403 (brand) / 400 (no id) / 404 (unknown id) / 200 (8 → 7 remaining) — then the
  badge was RESTORED (8, audit rows 0). The badge ADD/EDIT/REORDER remain unported; their exact rules are captured in
  NEXT_CHAT.md (valid category/variant sets, the field length caps, `sanitizeBadgeLinkUrl`, `sanitizeBadgeArtwork`).

**STAGE 1 — both public features work.** Un-gate "Explore UK Market Fit" and "Request Partner Access"
on `mercenta.co.uk` (homepage repo: `src/config/doors.ts`, `scripts/validate-doors-gate.mjs`), then
submit a real form and confirm it is stored.

**STAGE 2 — the submissions are visible.** Show both submissions in the platform's Admin and Super
Admin dashboards (real rows from Supabase, tenant-scoped).

**STAGE 3 — fix the platform's remaining runtime errors** (Logistics Hub, Talent Agency Admin) — find
the real cause, fix at source, add a gate.

**STAGE 4 — BWS admin = Core admin** (one shared shell and menu; no second, thinner admin).

**STAGE 5 — pictures.** ~54 content slots share only 23 images, so several repeat; some deployed
images are broken (see the repair below). The owner is generating **31 new images** (or ~22 if the 9
unused existing ones are accepted). Wire them in `src/config/homepageImagery.ts` (homepage repo) with
no repeats and 0 broken.

**STAGE 6 — remove Insights / Case Studies / Blog / Guides** (KEEP FAQ) from the homepage — and
update every dependent (navigation, routes, links, the requirement records) in the same change, with
absence guards so they cannot come back.

**STAGE 7 — the 51 editor problems.** Cause found: the editor workspace
(`/Users/tadii/Desktop/Mercenta.code-workspace`) opens ONLY the homepage folder, so the editor judges
platform files with the wrong settings; the command line is clean (0 errors). Fix the workspace to
include this platform folder and prove the editor and the command line agree.

**STAGE 8 — finish the deployed-file repair** and audit until **0 mismatches** on both hosts
(commands under "THE TWO STATIC HOSTS").

**STAGE 9 — the live integrations, one at a time, each with a REAL result:**
- **9a Email (Resend)** — credentials present → send a real email and confirm it arrived.
- **9b Amazon SP-API** — credentials present (stored outside the repo) → exchange them and make a real
  call; if Amazon refuses (approval pending), report the EXACT refusal as blocked — never a fake pass.
- **9c Xero** — credentials present → real call, real record; refresh consent if it has expired.
- **9d HMRC** — credentials present → real call in HMRC's sandbox first.
- **9e DHL** — BLOCKED: no credentials exist; the owner is supplying them.
- **Palletline** — DO NOT REMOVE. The owner may set the account up this week; it stays in the rules,
  the code and the carrier lists exactly as it is.

**STAGE 10 — records + handover**: update this file and the five project-state sources, commit, push,
refresh the review zip, and record the next starting point.

---

## DECISIONS TAKEN — DO NOT RE-OPEN

1. **The address decides the data mode.** `demo.mercenta.co.uk` = demo/sample data ·
   `app.mercenta.co.uk` = live data only · `mercenta.co.uk` + `www` = the public homepage. Implemented
   in `src/config/activeHost.ts` (`environmentModeForHost()`) and consumed by `src/config/environment.ts`.
2. **Supabase is the back-end. No VPS, no second server.** Cheapest correct path: secrets live in
   Supabase Functions, never in the browser bundle.
3. **Palletline stays** (owner instruction, 2026-12-06). It is NOT to be removed — the account may be
   set up this week.
4. **Credentials must never appear on a command line, in a report, in a doc or in the review zip.**
   Only locations and key NAMES are ever written down.
5. **The platform's sample data is the single source of truth for the demo**:
   `server/talentAgencySeed.ts` (18 agencies / 336 talents / 54 active portals) is imported by
   `src/data/talent/demoTalentAgencies.ts`, used ONLY in demo mode; live returns empty. Gated by
   `scripts/validate-demo-dataset.mjs`.
6. **A change is not finished until the Cline rules that describe it are updated in the same commit**
   (owner instruction, 2026-12-06). **DONE (2026-12-06, homepage commit `c3dedfc`)**: the §13 "RULE
   MAINTENANCE" section now lives in the homepage repo's `.clinerules/operating-model.md` (§13.1 the rule,
   §13.2 which repo a rule belongs to, §13.3 decisions 1–5, §13.4 the credential locations), with a
   rules-structure gate (`scripts/validate-rules-structure.mjs`) that runs in `scripts/validate-all.sh`.

## CREDENTIALS — WHERE THEY LIVE (locations and NAMES only; values are never written down)

| Integration | Status | Where |
|---|---|---|
| Email — Resend | **PRESENT** | `mercenta-frontend-v1/.env.local` (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO_EMAIL`) |
| HMRC | **PRESENT** | `mercenta-frontend-v1/.env.local` (`HMRC_CLIENT_ID`, `HMRC_CLIENT_SECRET`, `HMRC_ENVIRONMENT` + redirect URLs) |
| Xero | **PRESENT** | `mercenta-frontend-v1/.env.local` (`XERO_CLIENT_ID`, `XERO_CLIENT_SECRET` + redirect URLs); tenant/token also in the homepage store |
| Amazon SP-API | **PRESENT** | `~/.config/mercenta/amazon-sp-api.env` (`AMAZON_SP_API_CLIENT_ID`, `AMAZON_SP_API_CLIENT_SECRET`, `AMAZON_SP_API_REFRESH_TOKEN`) |
| Company identity | PRESENT | `mercenta-frontend-v1/.env.local` (company name/number, EORI, VAT number) |
| **DHL** | **MISSING** | nothing anywhere on this machine — the owner will supply it |
| Palletline | not used yet / account may be set up this week | stays as-is in the code and the rules |
| Supabase | PRESENT | URL + keys already configured |

## THE TWO STATIC HOSTS — DEPLOY AND REPAIR (the throttle workaround)

Host: Namecheap shared hosting over FTP (user `bitfempm`); credentials live in
`~/.config/mercenta/hosting-credentials.env` (`DEMO_FTP_*`, `APP_FTP_*`, `MERCENTA_FTP_*`) and the
homepage's `1. Mercenta/.env` (`NAMECHEAP_FTP_*`). **Never put a credential on a command line.**

- Large transfers get error **451** (throttled) and files land 0-byte or truncated. Workaround: upload
  in **~12KB pieces by appending**, with a short pause between pieces, then audit the sizes.
- Audit (deployed size vs local build): `bash /tmp/mrc-size-audit.sh demo /tmp/mrc-deploy2` and
  `bash /tmp/mrc-size-audit.sh app /tmp/mrc-deploy2`.
- Repair what it lists: `bash /tmp/mrc-repair.sh /tmp/mrc-deploy2 /tmp/mrc-repair-final.txt`.
- **These helper scripts live in `/tmp` and are lost on reboot.** If gone, the pattern is: build →
  mirror with `lftp` in small pieces → audit sizes → re-upload mismatches by appending.
- After bulk transfers the host firewall may temporarily block the operator's address; it clears itself.

## HOW A NEW CHAT RESUMES

1. Read `.clinerules/*` (the rules) — then this file's `CURRENT RESUME STATE` block and "THE PLAN".
2. `git --no-pager log --oneline -5` and `git status --porcelain` in BOTH repos.
3. Take `NEXT TASK` = Stage 0 and open only the files `EXACT NEXT STARTING POINT` names.
4. If this file and the repository disagree, the repository wins — correct this file first and report it.

## REQUIRED NUMBERED REMAINING ROADMAP

1. **Stage 0 — Supabase as the single back-end (no VPS). IN PROGRESS — 0.1 + 0.2 DONE; 0.3 NEXT.**
2. Stage 1 — un-gate Explore UK Market Fit + Request Partner Access.
3. Stage 2 — store and show both submissions in Admin / Super Admin.
4. Stage 3 — platform runtime errors (Logistics Hub, Talent Agency Admin).
5. Stage 4 — BWS admin = Core admin.
6. Stage 5 — pictures: no repeats, 0 broken, wire the owner's new images.
7. Stage 6 — remove Insights / Case Studies / Blog / Guides (keep FAQ).
8. Stage 7 — fix the editor workspace so the editor and the command line agree.
9. Stage 8 — deploy repair + audit to 0 mismatches on both hosts.
10. Stage 9 — live email → SP-API → Xero → HMRC (DHL blocked; Palletline later).
11. Stage 10 — records, handover, commit/push, review zip.
12. Owed rule text — **DONE (2026-12-06, homepage `c3dedfc`)**: §13 "RULE MAINTENANCE" + decisions 1–5
    are recorded in the homepage `.clinerules/operating-model.md`.


· **⚠⚠ 0.4g SECURITY SWEEP:** four endpoints were serving ADMIN data to ANYONE (verified live, no
token -> 200): `platform-admin-overview` (EVERY collection), `platform-marketing-studio`,
`platform-spapi-governance` (+ `platform-platform-config` at 0.4f). **All FIXED** (401 without a
session / 403 for a non-admin / 200 for an admin; each now imports `_shared/sessionAuth.ts`). Public
BY DESIGN and unchanged: `platform-appearance`, `platform-auth-session`, `platform-public-footer-badges`.
**⚠ WAS OPEN — CLOSED at §Stage 0.4h — URGENT: `platform-dhl-shipments` also answers unauthenticated, and its server route
is `requireAuth` WITH TENANT FILTERING (a brand sees only its own shipments) — so it needs the
brand-scope filter, not just a check. A brand's shipment list is exposed today. FIX THIS FIRST.**

· **§Stage 0.4h — THE LAST SECURITY HOLE IS CLOSED.** `platform-dhl-shipments` now REQUIRES a session and enforces the server's TENANT SCOPE: **verified live** — no token → 401 (it previously returned EVERY brand's shipments); a brand → ONLY its own rows; an admin → all rows. **All five endpoints found by the 0.4f/0.4g sweep are now fixed.**

· **§Stage 0.4i CORRECTION (2026-12-06): the commit message for this stage says "now 48"; the
MEASURED figure is 49, and 49 is what the gate records and enforces.** The two social-post paths I
added to PORTED_PATHS were ALREADY counted as ported — the `/api/admin/marketing-studio` prefix rule
folds them in — so adding them explicitly changed nothing. The gate passes at **49** (recorded =
measured). No user-visible behaviour is affected; this note exists so the wrong number in that commit
message is not believed.

- **§Stage 0.4n — THE AI-KEYS FAMILY BRIEFED, DELIBERATELY NOT STARTED (2026-12-06).** Three paths:
  `GET /api/super-admin/ai-keys`, `POST /api/super-admin/ai-keys/:featureId`, and
  `POST /api/super-admin/ai-keys/:featureId/test`. **All three are Super-Admin only.** This family
  **stores an API KEY** (`body.apiKey` in the POST), so it is the LAST place to rush a port: a slip
  could return or log a key.
  - **The security property to preserve:** the GET returns `features: platformState.listAiFeaturesMasked()`
    — **MASKED, never a key value** — plus `hasServerMasterFallback` as a BOOLEAN (from
    `process.env.OPENROUTER_MASTER_API_KEY`), never the key itself. A port must keep every one of those
    true, and must never echo `apiKey` back.
  - **The POST** validates `selectedModel` against `ALLOWED_OPENROUTER_MODEL_IDS` (400
    `MODEL_EXCEEDS_POLICY`), then `updateAiFeatureConfig(featureId, body, actor)` (404
    `AI_FEATURE_NOT_FOUND`), returning `{ ok, feature, features: masked }`. Support `clearKey`.
  - **Dependencies to read FIRST (not yet read):** `listAiFeaturesMasked`, `updateAiFeatureConfig`,
    the `OPENROUTER_MAX_PAID_MODEL` / `OPENROUTER_RATE_LIMIT_NOTE` / `OPENROUTER_MODEL_OPTIONS`
    constants, and `ALLOWED_OPENROUTER_MODEL_IDS`.
  - **`/:featureId/test` calls the PROVIDER (OpenRouter)** — it is provider-dependent and belongs with
    the **credential activation**, not with a read/write port. Do not fake it.
  - **WHERE THE KEY MUST LIVE:** a Supabase Function secret, never the browser bundle (the existing
    `validate-no-browser-secrets` gate enforces this on the platform side).

- **§Stage 0.4o — THE PARTNER PO ACKNOWLEDGE + DECISION, FULLY BRIEFED (2026-12-06).** These are the
  **business core** (a brand's approve/reject, routed via Mercenta). Both are `requireAuth` (a BRAND
  PARTNER, not admin) and both start `const pinnedTenantId = resolvePinnedTenant(req, res)` — **null
  means it already answered (a brand MUST have a tenant)**. Then `purchaseOrders.find(p => p.id ===
  req.params.poId)` → **404 `PO_NOT_FOUND`**. **The exact sequences to copy verbatim:**

  **`POST /api/partner/po/:poId/acknowledge`**
  1. `po.brandId !== pinnedTenantId` → `appendAudit({actorId: sub, actorTier: tier, vertical:
     session.operatingVertical, brandId: pinnedTenantId, action: 'CROSS_TENANT_BLOCKED', entityId:
     po.poNumber, reason: 'Partner "<pinned>" attempted to acknowledge PO belonging to "<po.brandId>"'})`
     then **403 `CROSS_TENANT_BLOCKED`** (note: the AUDIT uses the SESSION's vertical).
  2. `tenant.fulfillmentTrack === 'local_storage_weprep'` → **403 `PO_MANAGED_BY_MERCENTA`** — "Purchase
     Orders under Local Storage (WePrep) are managed directly by Mercenta."
  3. `po.status = 'acknowledged'`; audit `action: 'PARTNER_PO_ACKNOWLEDGED'`, `vertical: po.vertical`,
     `brandId: po.brandId`, `entityId: po.poNumber`, `reason: "<brandName> acknowledged non-PII PO
     <poNumber> for ASIN <asin>"`.
  4. **200 `{ ok: true, po: sanitizePoForPartner(po) }`** — the response is **SANITIZED** (PII removed).

  **`POST /api/partner/po/:poId/decision`** — identical shape with THREE differences:
  - cross-tenant is a **plain 403 `CROSS_TENANT_BLOCKED` with NO audit row** (do not add one);
  - `decision = req.body?.decision === 'reject' ? 'reject' : 'accept'` — **anything that is not the exact
    string `reject` means accept (fail-safe to accept, matching the server)**;
  - `po.status = reject ? 'rejected' : 'acknowledged'`; audit `PARTNER_PO_REJECTED` / `PARTNER_PO_ACCEPTED`,
    `vertical: po.vertical`, `reason: "<brandName> <decision>ed PO <poNumber> (Direct Shipment)"`.
  - **403 `PO_MANAGED_BY_MERCENTA`** wording differs: "…who are accepted and dispatched by Mercenta."

  **STILL TO READ BEFORE BUILDING (2 things only):** `resolvePinnedTenant` (what it returns/does when the
  session has no tenant) and **`sanitizePoForPartner`** (the EXACT fields it strips — the port must strip
  the same fields, never more or fewer). **Both responses go through it — do not return the raw PO.**
