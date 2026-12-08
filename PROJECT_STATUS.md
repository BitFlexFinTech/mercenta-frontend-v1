# PROJECT_STATUS.md — mercenta-frontend-v1 (THE PLATFORM — source of truth)

> **A NEW CHAT RESUMES BY READING THIS FILE.** The project's rules
> (`.clinerules/operating-model.md` §12) say chat is not project memory; this file is the memory.
> Read: this block → "THE PLAN" → the starting point it names. Do not ask the owner to re-explain.

## CURRENT RESUME STATE
LAST COMPLETED TASK:      **STAGE 4 (2026-12-08) — ONE SHARED WORKSPACE SHELL (owner-directed "Option 4"), plus three defects fixed at source.** SIX duplicated copies of the same layout wiring (outer flex container + nav rail + header column + banner row + content area) collapsed into ONE component, `src/components/layout/WorkspaceShell.tsx`, now rendered by all three channels: `CoreWorkspace` (1 shell), `BwsWorkspace` (2 — `BwsPartnerShell` + `BwsOpsWorkspaceInner`), `TalentWorkspace` (2 — `TalentPartnerShell` + `TalentShellInner`). **NOTHING ELSE CHANGED — no view moved (74 views: 32 Core + 22 BWS + 20 Talent), no menu changed (6 menus: 34/23/7 staff · 22/11/13 brand), no role changed where it lands, no demo datum, no route, no permission, nothing an investor sees.** NEW GATE `validate-workspace-shell` (13 assertions, wired into `validate:all`, **mutation-proved able to fail 3 ways**). **DEFECTS FIXED AT SOURCE: (1)** `src/next/shell/NextShell.tsx` DELETED as dead code (a 4th shell, imported by NOTHING — verified across `src/`, `e2e/` and `server/`); **(2)** `src/next/FRONTEND_NOTES.md` corrected — it described `NextShell` as *the* shell, as **mounted in `App.tsx`**, and as wiring **89 routes** (all three FALSE), plus a stale `AppShell.tsx:225` tsc-mismatch claim; **(3)** the gate itself. **OWNER BUSINESS DECISION RECORDED — NOT a technical task (see the DECISION NEEDED block below): whether the BWS staff console should stop existing.** *(PREVIOUS: STAGE 1 (2026-12-07) — the two ON-SITE public features are OPEN on mercenta.co.uk, and a submitted partner application now STORES.** `PUBLIC_FEATURES_OPEN = true` + `platformFeaturesGated()` in the homepage's `src/config/doors.ts` (LOGIN deliberately stays gated — it is the one control that leaves the store); `persistApplication` writes to the `applications` table through a **DEDICATED** Supabase client (`VITE_APPLICATIONS_SUPABASE_*`) so the shop-front's GLOBAL switch stays unconfigured (configuring it broke **29 validators — MEASURED**); the form awaits the store and never fakes success; migration `040_add_application_phone.sql` adds the `phone` column the form has required since 2026-09-26; new gate `validate-application-persistence`; DG9 repointed + DG12/DG13 added; E5/E6/api-exposure/data-preservation declared. **PROVEN: homepage corpus 220 PASS / 0 FAIL; and an application inserted through the EXACT path the form uses (anon + RLS) was read back with its phone, then deleted.** *(PREVIOUS: Integrations Phase 6 — the 9 Amazon + Printful paths as mock-first simulations.)* **The Phase 6 detail follows:** The 9 paths (`/api/spapi/rdt-check`, `/api/admin/spapi/aplus-status`, `/api/amazon/aplus`, `/api/amazon/marketing-packages`, `/api/amazon/vine/validate`, `/api/amazon/vine/nominate`, `/api/amazon/vine/:id/enroll`, `/api/catalog-feed`, `/api/catalog-feed/:id`) now route through ONE seam (`src/lib/providers/amazonProvider.ts` → `MockAmazonProvider` + `RealAmazonProvider` + `getAmazonProvider()` / `getPrintfulCatalogProvider()`): the MOCK (ZERO network calls) is returned unless the provider POSITIVELY resolves to `live` (fail-closed). NEW GATE `validate-amazon-printful-simulation` (23 assertions) wired into `validate:all`. *(PREVIOUS: Integrations Phase 5 — the AI Mode Simulation/Live switch + the restored OpenRouter key box + the 8 OpenRouter paths as simulations.)* *(EARLIER: the data-shape class, fixed properly in one place — see the git log.)* The deployed console crashed on load at the app-root error boundary and **the crash site MOVED each time it was guarded** (`.some`, `.localeCompare`, `.split`, `.slice`, `.toUpperCase` — five sites, ONE class). Guarding call sites was tried and **failed three times**. **THE FIX:** `queryOrSeed` — the ONE place every database-backed read passes through (17 call sites) — now **COMPLETES each row to the domain shape**. The SEED supplies the SHAPE (it is the canonical demo dataset and is what the screens render correctly in seed mode) and each row supplies its own VALUES; a missing or null key is completed with an empty value **of that type** (`[]` `''` `0` `false`), **never with seed data**, so no demo value is ever injected into a real row. **THE SCATTERED GUARDS ARE REMOVED** (the bespoke `lineItems` normaliser, the AdminOverviewScreen guards and the `poAcknowledgementRecorded` guard) — the contract is what makes the domain type's promise true, and a second weaker copy of it is exactly the scattered-guard problem the owner rejected.
CURRENT VERIFIED STATE:   **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE (Stage 4).** Stage 4 (one shared workspace shell) is implemented and verified LOCALLY: `npm run typecheck` clean, `npm run validate:all` **18/18 PASS** (incl. the new `validate-workspace-shell`), `vite build` clean (2628 modules). The new gate is **mutation-proved able to fail 3 ways** — a direct `<Sidebar />` re-inserted into a channel → FAIL; `NextShell.tsx` re-created → FAIL; a live document presenting `NextShell` as present → FAIL — and every mutated file was **restored byte-identical** (`CoreWorkspace.tsx` sha256 `9e0496eb509487eb387b542f290b40a6022f811456767a0312da10fe53369cb1` before AND after; `FRONTEND_NOTES.md` sha256 `b715532497628ea62a7be42061f88ad102c6c3e4bf1d1b7ee0eaadda448a00d1` before AND after). **THE DEMO DEPLOY AND THE 3-CHANNEL CLICK-THROUGH ARE THE REMAINING LEG** — see DEMO DEPLOYMENT / LIVE VERIFICATION. *STAGE 3 RECORD (unchanged):* **COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED (Stage 3).** The runtime errors the owner named (Logistics Hub, Talent Agency Admin) were root-caused to the browser reading the platform's OWN tables directly: **404** for `commissions` + `compliance_documents` (never migrated) and **401** for `preaudit_assessments`/`routing_decisions`/`commercial_readiness_records` (RLS). **OWNER DECISION: Option 2 — no browser reads a platform table directly.** A NEW `platform-domain` Edge Function (allowlisted, session-required, tenant-scoped, service-key read) now serves those reads, and the two read seams (`api.ts → queryOrSeed` + the paginated read, and `domainRepository.select`) go through it. NEW GATE `validate-no-browser-table-reads` fails on any NEW browser-direct read (the WRITE seam is reported as the next increment). **The deployed click-through is 6 PASSED / 0 FAILED**, including the new test *"the Logistics Hub fires no failed platform-table reads"*. Homepage corpus **222 PASS / 0 FAIL**; platform `typecheck` clean + `validate:all` PASS; unported 17. **Stage 0 CONTINUES: 17 are UNPORTED** of the 83 client `/api/*` paths (measured).

*THE STAGE 2 RECORD (kept):* **COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED (Stage 2).** The defect the click-through found is FIXED AT SOURCE: the two functions I had deployed lacked `--no-verify-jwt`, so **Supabase's gateway rejected the platform's HMAC session token BEFORE the code ran** (`{"code":"UNAUTHORIZED_INVALID_JWT_FORMAT"}`) and TWO Super Admin panels rendered EMPTY on the live site while every source-level check passed. Both were REDEPLOYED with the flag — verified live: **200 with a token, 401 without**, and the submissions read returns `{"ok":true,...}`. **The deployed click-through is now 5 PASSED / 0 FAILED**, including the AI Mode switch + key box and the new submissions panel. NEW GATE `validate-platform-function-deploys` + `supabase/functions/DEPLOY.md` pin the flag for all **33** `platform-*` functions (it is a deploy-time property no code can enforce). Homepage corpus **221 PASS / 0 FAIL**; platform `typecheck` clean + `validate:all` PASS. *(The finding is kept below, unedited, so the record shows what was found and how it was fixed.)* **Stage 0 CONTINUES: 17 are UNPORTED** of the 83 client `/api/*` paths (measured).

*THE FINDING (kept for the record):* **STAGE 2 = DEPLOYMENT DIVERGENCE — NOT COMPLETE (a real runtime finding).** Stage 2 is built, committed and DEPLOYED (platform `6fdf36f`, homepage `9bd6381`; demo serves `assets/index-BrLkfuiT.js` at the EXACT size; the new `SubmissionsPanel-*.js` chunk is live). BUT the mandatory deployed click-through is **3 passed / 2 failed**, and BOTH failures are the Super Admin console's DATA FETCHES: the **AI Mode key box** and the new **submissions panel** render their containers but never receive their rows. The Rotate result names the root cause: **`OPERATOR_REQUIRED — … requires a verified operator session (super_admin or admin_staff)`** — i.e. the DEMO's Super Admin session does not carry the staff role the `platform-*` functions require, so `platform-super-admin-ai-keys` and the new `platform-submissions` both refuse it. **This REPRODUCED on two consecutive runs — it is a real defect, not a flake.** NOTE: the AI Mode test PASSED in the Phase 5 run, so this is a REGRESSION or a demo-session change and must be fixed at source (rule 07) before either phase is called complete. *(Stage 1 remains verified local/committed; its mercenta.co.uk deploy stays BLOCKED by the GO_LIVE rule, as the owner confirmed.)* **Stage 0 CONTINUES: 17 are UNPORTED** of the 83 client `/api/*` paths (measured).

*Previous state (kept for the record):* **VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE (Stage 1).** Stage 1 is implemented and verified LOCALLY: the homepage is `typecheck` clean and its **FULL VALIDATOR CORPUS is 220 PASS / 0 FAIL** (incl. the new `validate-application-persistence` gate), and the **STORAGE is proven against the REAL database** — an application inserted through the EXACT path the form uses (anon key + RLS) was read back with its `phone` stored, then deleted. **THE mercenta.co.uk DEPLOY IS NOT DONE: it is BLOCKED by `.clinerules/protection-rules.md`, which forbids deploying to the shop-front's live domain before the `GO_LIVE.md` playbook is executed.** *(Integrations Phase 5 + Phase 6 remain COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED.)* **Stage 0 CONTINUES: 17 are UNPORTED** of the 83 client `/api/*` paths (measured).
CURRENT BRANCH:           platform repo: `feat/ai-studio-suite`; homepage repo (`/Users/tadii/Desktop/1. Mercenta`): `main`
LAST VERIFIED COMMIT:     platform: `7a45eb5` (Integrations Phase 6) · homepage: `f936f7a` (§Integrations Phase 5, homepage half) + the click-through spec extension. Never trust a hash written here over `git log`.
GITHUB PUSH:              PUSHED — homepage `origin/main` @ `f936f7a` (+ the click-through spec commit); platform `origin/feat/ai-studio-suite` @ `7a45eb5`
DEMO DEPLOYMENT:          DEPLOYED (2026-12-07) — `demo.mercenta.co.uk` serves `assets/index-CcoTppOm.js` (EXACT local size 2,766,650 B), `index.html` references it, and the app-critical size audit is **0 mismatches** (`bash /tmp/mrc-size-audit.sh demo /tmp/mrc-platform-demo`). The `platform-super-admin-ai-keys` Edge Function was redeployed to project `jcjevaepsweoeiawfurr`. **HONEST LIMIT:** the platform deploy script (`/tmp/mrc-deploy-platform.sh`) HUNG on the demo `/images` mirror (27 min at 0% CPU, 0-byte log) and was STOPPED; it therefore never reached the `app.mercenta.co.uk` leg. The demo app is complete (0 mismatches, click-through 4/4); **the app host still runs the PREVIOUS build and must be redeployed before it is used.**
LIVE VERIFICATION:        **VERIFIED — the deployed Playwright/Chromium click-through PASSED 4/4 against `https://demo.mercenta.co.uk` (run: `npx playwright test --config=e2e/playwright.deployed.config.ts`).** The spec was EXTENDED for this session with (3) the **AI Mode switch + the OpenRouter key box** and (4) the **Amazon Growth Hub**. The Phase 5 function was proved live separately (`?scope=mode` → `{"aiMode":"simulation"}`; no-auth GET → 401). **HONEST LIMIT (unchanged): pressing Rotate still returns `OPERATOR_REQUIRED`** — see blocker (a); and Phase 6's click-through reaches the Amazon Growth Hub but does not yet drive a Vine validate/nominate end-to-end (the seam is proved at source by the gate).
OUTSTANDING BLOCKER:      **(a) THE OPERATOR SESSION.** A successful connect/rotate from the UI needs a Supabase OPERATOR session; the demo establishes only the app’s own session, so the server refuses with `OPERATOR_REQUIRED`. The UI reports it honestly and the click-through PASSES on that basis, but **the action cannot complete** — this is the next real gap. **(b) RESOLVED:** the data-shape class is fixed (see LAST COMPLETED TASK). **(c)** `palletline`, `delta_fulfillment` and `rakazo` have NO evidenced endpoint, so they connect MANUALLY. **(d)** The static host THROTTLES large transfers — ALWAYS re-audit sizes after a deploy. **(e) DHL is still the only integration with no credentials anywhere on this machine.**
NEXT TASK:                **FINISH STAGE 4 — deploy the verified commit to `demo.mercenta.co.uk` and run the 3-channel deployed click-through (Core, BWS, Talent).** Then **Stage 3's remaining WRITE seam**: `domainRepository.upsert` still uses the browser client — route it through a platform function. **Then Stage 5 → 10 in order.** (The mercenta.co.uk deploy stays BLOCKED by the `GO_LIVE.md` rule, as the owner confirmed.)
EXACT NEXT STARTING POINT: (1) **the new rule**: `.clinerules/ui-phase-clickthrough-verification.md`; (2) **the click-through**: `e2e/playwright.deployed.config.ts` + `e2e/deployed-integrations-rotate.spec.ts` (run: `npx playwright test --config=e2e/playwright.deployed.config.ts`); (3) the rotate client: `src/lib/integrations/connectClient.ts`; (4) the console screens: `src/next/screens/admin/AdminIntegrationsScreen.tsx` + `AdminIntegrationsView.tsx`; (5) run `npm run validate:all` in the homepage, and `npm run validate:all` + `npm run typecheck` in the platform.
PLAIN SUMMARY (OWNER-FACING): **Stage 4 is built and checked in the code: the three work areas of the platform now share ONE set of layout parts instead of each having its own copy.** Think of it as six identical walls being knocked into one wall. Nothing you or an investor can see has changed — every screen, every menu item, every person's access and every demo record is exactly where it was. I also removed a fourth, unused "shell" file that nothing used, and corrected a document that wrongly claimed that file was the live one. I added an automatic guard that fails the build if any work area ever grows its own copy of the layout again, and I proved the guard really does fail by deliberately breaking things three different ways and putting them back exactly as they were. **What is left:** putting this build on the demo site and clicking through all three work areas in a real browser — that is the last check, and I am doing it now. **One decision is yours and it is not a coding job:** the drinks side (BWS) has its own smaller staff console with 23 menu items, while the main console has 34. Whether the drinks console should stop existing is a business question about that side of the business — I have written it down as a decision for you and have not touched it. *(Earlier: Stage 2's fault — two server pieces published so the server rejected every login before my code ran, leaving two panels empty on the live site — is fixed and guarded.)* The platform now shows **both** kinds of public submission: the partner applications and the "Explore UK Market Fit" assessments, read from the database, in the Super Admin console's Applications tab **and** the Admin dashboard. **The fault the check found:** two of the server pieces I had just switched on had been published in a way that made the server **reject every login** before my code even ran — so two panels showed **empty** even though every automatic check passed. **I fixed it and re-checked: the live browser check now passes all 5 tests, and I added a new automatic guard so that mistake cannot happen again.** *(Stage 1's summary follows.)* **Stage 1 is done in the code: the two public features are switched on, and a submitted application is now genuinely saved.** "Explore UK Market Fit" and "Request Partner Access" now work (they are both pages ON the public site, so they never needed the new platform); the **Login** button stays switched off on purpose, because that one does go to the platform. **The important fix:** before, when someone filled in the "Request Partner Access" form, the details were only kept in the browser's memory — reload the page and they were gone, even though the screen said "Application Received". Now the details are **saved in the database**, and the screen will NOT say "received" if the save fails. **The proof:** I ran every automatic check (220 checks, all passed) and I put a test application in through the very same route the form uses — it came back out with the phone number attached, and then I deleted it. **One thing I could NOT do, and I want to be straight about it:** I did **not** put this live on mercenta.co.uk, because your own written rule says the public site must not be changed until the "GO_LIVE" go-live checklist has been run. That is the one step I need you to unlock (run GO_LIVE, or tell me to deploy). **Next: Stage 2** — showing these applications inside the platform's admin screens.
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-architect (found the CURRENT OWNER of the layout — `Sidebar`/`TopBar` — and made the new shell the single boundary that owns the wiring, with the failure semantics being "no channel may wire it again"; chose CONSOLIDATE over ADD and REUSE over DUPLICATE) + senior-software-engineer (re-read every region byte-exactly before editing — `awk` not memory — repointed all five shells, deleted the dead file, corrected the false document, and proved the new gate can fail three ways with every mutated file restored byte-identical) + project-manager (kept the removal coherent: NextShell + its four documentation pointers + a new absence guard, in one change) · WHY: the owner approved Option 4 — extract the shared shell, repoint the three workspaces, add the gate, and fix the three found defects — while recording the Option 1 question as a BUSINESS decision rather than a technical task.

---

## DECISION NEEDED — BUSINESS, NOT A TECHNICAL TASK (do NOT implement without the owner)

**Recorded 2026-12-08 at the owner's instruction. This blocks nothing and is NOT unfinished technical work.**

**THE QUESTION:** should the BWS staff console stop existing as its own console, so a BWS Super Admin
lands in the Core admin console instead?

**WHY IT IS A BUSINESS DECISION, NOT A CODING JOB.** The evidence (measured this session):

| Channel + tier | Menu | Menu items | Views |
|---|---|---|---|
| `core` + staff | `CORE_ADMIN_NAV_ITEMS` | **34** | 32 |
| `bws` + staff | `NAV_ITEMS` | **23** | 22 |

The BWS staff menu is genuinely a *different* console, not a thinner copy: it is built around
drinks/wholesale work (`country-discovery`, `import-excise`, `wholesale-distribution`,
`uk-distribution`, `pitch-targets`, `campaign-studio`), and Core has **no** equivalent for those. So
folding it into Core would put spirits-specific tooling in the general console, visible to every
channel's staff unless carefully filtered — and **22 BWS views would have to be moved into Core first
or be lost.** That is a question about how the drinks side of the business should be operated, not a
question the code can answer.

**WHAT THE OWNER DECIDED INSTEAD (2026-12-08):** *"The question of whether BWS staff should land in
Core (Option 1) is a separate business decision — record it in PROJECT_STATUS.md as a future decision
needed, not a technical task, and leave it for now."* Stage 4 was therefore completed as **Option 4**
(one shared shell, no views moved, no menus changed) — which is done and gated.

**WHAT HAPPENS IF NOTHING IS DONE:** nothing breaks. The platform keeps two staff consoles: the full
Core one and the BWS one. The cost of leaving it is duplication of *navigation*, not of layout (the
layout is now shared) — a change to a shared admin capability may need making in two menus.

**WHAT WOULD CHANGE IF THE OWNER SAYS YES:** the BWS staff console (`BwsOpsWorkspaceInner`), its
23-item menu (`NAV_ITEMS` for `vertical === 'bws'`) and its 22 views would need relocating into Core
before anything is deleted; the *BWS Ops Studio* login button (`Login.tsx:811`) would sign in as
`core`; and a gate would be added proving no `bws` staff shell can reappear. **That is a large,
irreversible removal and must not start without the owner's explicit go-ahead.**

**ALSO FOUND, REPORTED, NOT YET REMOVED (needs the owner's go-ahead — it is a bigger removal than the
one authorised):** deleting `NextShell.tsx` left `src/next/navConfig.ts` referenced by **nothing** (its
only consumer was `NextShell.tsx`). Separately, `src/components/layout/AdminShell.tsx` and
`BrandShell.tsx` are **never rendered** anywhere (`<AdminShell` / `<BrandShell` → zero hits), and they
are the only consumers of `AppShell.tsx` → `LegacySidebar`/`Header`. These are dead code, not defects
in behaviour, and were **left in place deliberately** because the owner's instruction named exactly
three defects and the standing rule is to do what was asked and nothing more.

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
· **§INTEGRATIONS PHASES (an inserted workstream, 2026-12-07).** Phase 1 (fix the 9 broken cards) DONE · Phase 2 (the 6 missing cards) DONE · Phase 3 (Rotate) DONE · Phase 4 (the two Amazon cards) DONE · **Phase 5 (the AI Mode Simulation/Live switch + the restored OpenRouter key box + the 8 OpenRouter paths as mock-first simulations) DONE AT SOURCE** · **Phase 6 (the 9 Amazon + Printful paths as mock-first simulations) DONE AT SOURCE** · **both phases' deployed click-through PENDING (Batch 3).**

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

1. **Stage 0 — Supabase as the single back-end (no VPS). IN PROGRESS — 0.1, 0.2, ALL of 0.3 (a–v), the 0.4 admin writes and security sweep, and 0.4n–0.4y are DONE. REMAINING: the 17 unported `/api/*` paths (measured) + Stage 0.4/0.5 (deploy + live verification).** *Corrected 2026-12-07: this line previously read "0.1 + 0.2 DONE; 0.3 NEXT", which had been stale since 0.3 completed — the resume block above is the authoritative current state.*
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
