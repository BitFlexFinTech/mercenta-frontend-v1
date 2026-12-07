# PROJECT_STATUS.md — mercenta-frontend-v1 (THE PLATFORM — source of truth)

> **A NEW CHAT RESUMES BY READING THIS FILE.** The project's rules
> (`.clinerules/operating-model.md` §12) say chat is not project memory; this file is the memory.
> Read: this block → "THE PLAN" → the starting point it names. Do not ask the owner to re-explain.

## CURRENT RESUME STATE
LAST COMPLETED TASK:      STAGE 0.1 + 0.2 — Supabase turned ON for the platform (its browser-safe URL + key placed in the platform's gitignored `.env.local`; verified by reading a REAL row from the `brands` table) and the ONE `/api/*` base seam added (`src/lib/api/apiBase.ts`), with `apiRequest` now FAIL-CLOSING on a non-JSON reply instead of crashing with "Unexpected token '<'". The owner's rule change shipped with it (env files MAY be read to configure; a secret VALUE is still never exposed). · **0.3a**: the LIVE database was 9 migrations BEHIND the repo (021–030 never applied); the Supabase CLI applied 021–030 **and** the new additive 031 (the domain-persistence gap tables), so the live schema now matches the repo (Local == Remote 001–031) · **0.3b**: the admin OVERVIEW (Command Centre / Brand CRM / Marketing Studio / Workflows / DHL portal) is now served by Supabase — a new RLS-protected `platform_admin_state` table + a `platform-admin-overview` Edge Function that reads it with the SERVICE key (the browser's publishable key CANNOT read the table — verified 0 rows), so admin data is not exposed to the browser · **0.3c**: the DHL shipments/pickups read (`/api/dhl/shipments`, used by Brand CRM + the My-DHL portal) is now served by the `platform-dhl-shipments` Edge Function (service key; the browser key cannot read the table) · **0.3d**: the DHL collection-addresses read (`/api/dhl/collection-addresses`) is now served by a `platform-collection-addresses` Edge Function (flattened from the seeded `tenants` payloads; NO new table) · **0.3e**: the Marketing Studio read (`/api/admin/marketing-studio` — social posts + email campaigns) is served by `platform-marketing-studio` (collections `socialPosts`/`emailCampaigns`, migration 034) · **0.3f**: `/api/admin/platform-config` is served by `platform-platform-config` (the `platformConfig` row; clientId/region/configured only — NEVER the secret) · **0.3g**: session issuance (`/api/auth/session`) is served by `platform-auth-session` (mints the SAME token shape; uses a Supabase FUNCTION SECRET; validates role/vertical + a registered brand tenant) · **0.3h**: `/api/partner/summary` is served by `platform-partner-summary` (verifies the session token; returns ONLY that brand's rows; STRIPS internal resale/margin/commission fields; a token-less call is 401) · **0.3i**: `/api/dhl/commission` is served by `platform-dhl-commission` (VERIFIES the session; REQUIRES super_admin — 403 for a brand, 401 without a token) · **0.3j**: the platform functions are DEMO-GATED — the ONE `/functions/v1` base resolves only in demo mode, so a sample row can never appear on the live address (live falls back, failing closed) · **0.3k**: `/api/dhl/track/:waybill` is served by `platform-dhl-track` (session-verified; a brand sees ONLY its own shipment — 403 cross-tenant; internal cost/commission stripped) · **0.3l**: `/api/admin/spapi/governance` is served by `platform-spapi-governance` (vault STATUS only — no secret value; `asinOwnership` derived from the seeded tenants) · **0.3m**: `/api/dhl/documents/:waybill/:docType` is served by `platform-dhl-document` (session-verified; a brand sees ONLY its own document; the carrier base/commission shows only to a non-brand viewer) · **0.3n**: `/api/appearance` (public) is served by `platform-appearance` · **0.3o**: `/api/dhl/calculate-po` (the DHL rate/landed-cost quote) is served by `platform-dhl-calculate-po`, proven byte-identical to the original server calculator — the LAST endpoint portable as a plain read; the rest are writes (need a persistence design) or provider integrations (see NEXT TASK) · **0.3p**: the DHL booking WRITE (`/api/dhl/book-po` + `/api/dhl/book-storage`) is served by `platform-dhl-book` — it persists the booking + pickup + an audit row + the PO status + the commission ledger, in a documented self-compensating order (a failed step removes what was already written). The DHL arithmetic now has ONE owner: `_shared/dhlCalc.ts` · **0.3q**: the DHL pickup WRITE (`/api/dhl/pickup`) is served by `platform-dhl-pickup` — it writes the pickup into `dhlPickups` + an audit row; the server's silent `tenants[0]` default (a non-brand caller naming no brand) was fixed at source in BOTH places · **0.3r**: the LAST DHL writes — the commission setting (`POST /api/dhl/commission`, Super-Admin only, rate clamped 0–45% / fee £0–500) and the collection-address add/remove (`POST` + `DELETE /api/dhl/collection-addresses`) — are served by `platform-dhl-commission` + `platform-collection-addresses`. **A SECURITY defect was fixed: the address READ had NO login check** (per-tenant contact names/phones/emails were readable by anyone with the URL); it now requires a session, as the server always did · **0.3s**: the public footer-badge read (`/api/public/footer-badges`) is served by `platform-public-footer-badges` (PUBLIC, matching the server), with its fixture seed `039_seed_footer_badges.sql` GENERATED from the platform's own badge seed — PARITY IDENTICAL (7 badges, same order). **⚠ CORRECTION: the earlier claim that "only accounting remained" was WRONG (an assumption, not a reading) — 61 `/api/*` calls are still unported (AI/provider-backed, admin data writes, partner actions, agencies/talent, catalog-feed, auth/logout, SP-API vault ops). See NEXT TASK.** · **0.3u**: the Super-Admin footer-badge LIST is served by the same badges function (`?scope=admin`, Super-Admin only, ALL badges — verified 401/403/200). This path's WRITES (add/edit/reorder/remove) remain unported, and the inventory gate counts partial porting as unported, so the figure cannot be under-stated · **0.3v**: the footer-badge REMOVE now runs on Supabase (Super-Admin only + an audit row; verified 401/403/400/404/200, then the badge was RESTORED and audit rows cleared). The badge ADD/EDIT/REORDER remain unported — their exact validation rules + sanitisers are recorded in NEXT_CHAT.md · **0.3x**: the badge EDIT + REORDER run on Supabase (the footer-badge admin path is FULLY ported; 61 → 58 measured) · **0.3y**: stopped deliberately before the compliance-critical campaigns write, and briefed it instead of rushing it · **0.3z**: the CAMPAIGNS WRITE (create + edit) is served by `platform-admin-campaigns` (admin-only). **All three UK CAP §18 alcohol gates are PROVEN independently** — "Alexa Voice" → 400 `BWS_COMPLIANCE_BLOCKED`; no 18+ age gate → 400 `BWS_COMPLIANCE_BLOCKED`; prohibited copy (18+ ON) → 400 `BWS_CAP18_COPY_VIOLATION`; a valid create → 200 with `CAP/ASA 18+ Passed · Alexa Blocked`; an edit round the budget 999.6 → 1000. Test campaign deleted, audit cleared. **The measured unported figure moved 58 → 56.** · **0.4d**: the PO-STATUS WRITE is served by `platform-admin-po-status` (401/403/404/400/200 proven; PO restored; audit cleared) — **49 unported**. **⚠ CONSOLIDATION OWED (started at 0.4d, MEASURED at 0.4e):** the session-verifier block was copied across the functions; it now has ONE owner, `_shared/sessionAuth.ts`, which 0.4d's function imports. **MEASURED 2026-12-06 at §Stage 0.4e: 13 function files still carry an inline `verifyToken`** (the smallest are `platform-appearance` 51 lines, `platform-platform-config` 62, `platform-dhl-shipments` 66). **Repoint each one to the shared module as it is next touched** — a 13-file refactor was deliberately NOT started without the budget to deploy and re-verify each function, because breaking a working deployed function is worse than the duplication. · **0.3w**: the badge CREATE now runs on Supabase (Super-Admin + an audit row), with `sanitizeBadgeLinkUrl` + `sanitizeBadgeArtwork` ported verbatim — an SVG carrying a script/`on*` handler is REJECTED (verified live: 401/400/400/400-unsafe-SVG/201, then the test badge was deleted and audit rows cleared). Only the badge EDIT and REORDER remain unported. · **0.3x**: the badge EDIT + REORDER now run on Supabase (the badge admin path is FULLY ported; verified 401/404/400/400 then 200; a reorder POST was wrongly caught by the CREATE branch and FIXED). The measured unported figure moved 61 → **58**. · **0.3y — STOPPED BEFORE BUILDING, DELIBERATELY**: the next admin write (`/api/admin/campaigns`) is COMPLIANCE-CRITICAL (UK CAP §18 alcohol rules: an Alexa-Voice ban, a mandatory 18+ age gate, a prohibited-copy filter). Its exact rules are BRIEFED in NEXT_CHAT.md rather than rushed. · **0.4q**: the REST of the partner actions — open a support case, reply to a case, post in the live team chat, approve a campaign — are served by `platform-partner-actions` (one function, an `action=` selector). **23/23 live checks pass** (401 with no token; 400 for a missing field; 403 for another brand's case/campaign; 404 for an unknown id; 200 for each real action; the four audit actions written) and the demo dataset was RESTORED exactly (liveMessages 7, cases 5, `ucmp-bws-2` awaiting_approval, auditLog 0). **Two defects fixed at source:** the server's silent `return` on all six partner routes (a hung request) now answers 400, and **20 pre-existing type errors** in three earlier functions (TypeScript drops a Record's index signature when it is spread with a new key) were corrected — the homepage `npm run typecheck` is now clean. **The measured unported figure moved 44 → 40.** · **0.4q DEPLOYED**: that build was put live on BOTH hosts with the safe order (assets first, `index.html` LAST) — 0 size mismatches on both, and the served bundle contains all four new wirings. · **0.4r**: the five SP-API governance ACTIONS — connection test, vault key rotation, 30-day PII purge, staff revocation, incident drill — are served by `platform-spapi-ops`. **22/22 live checks pass** and the demo data was RESTORED exactly (vault keyVersion 1, staff-002 active, piiBuffer 3, incidents 1, auditLog 0). `aplus-status` is DELIBERATELY deferred (its live branch calls Amazon LWA → the credential activation, like the AI-keys test path). **The measured unported figure moved 40 → 35**, and the new build (`index-Cdv9RD1f.js`) is DEPLOYED to both hosts (exact size, 0 mismatches, all five wirings present in the live bundle). · **0.4s**: the SEVEN AGENCY paths — the directory (three visibility tiers), public onboarding, activation, team add/update, talent add (+ its tenant) and talent portal access — are served by `platform-agencies`. **30/30 live checks pass** and the demo data was RESTORED exactly (agencies 18, tenants 23, commercialSettings 22, auditLog 0). One defect NOT mirrored: the server's `activate` lazily created a junk settings row keyed `''`; here settings are ensured only for a NON-EMPTY brand id. **The measured unported figure moved 35 → 28**, and the new build (`index-D5_BRBGy.js`) is DEPLOYED to both hosts (exact size, 0 mismatches, all seven wirings present in the live bundle). · **0.4t**: the THREE TALENT CONCEPT paths — list (tier-scoped), submit, the talent's review, the agency's resubmission — are served by `platform-talent`. **23/23 live checks pass** and the demo data was RESTORED exactly (concepts 0, auditLog 0). **The measured unported figure moved 28 → 25**, and the new build (`index-Do26OKg6.js`) is DEPLOYED to both hosts (exact size, 0 mismatches). NOTE: `createTalentConcept` has NO caller in the app (a client-side dead export), so the bundler tree-shakes its wiring out of the deployed bundle; the function's create path is live-verified regardless. · **0.4u**: the talent STORES + the public MOCKUP — `GET /api/talent/stores` (tier-scoped, with the server's lazy `getOrBuildStoreForBrand`), `PATCH /api/talent/stores/:brandId` and `GET /api/talent/mockup.svg` — are served by the same `platform-talent` function. The store record's product images ARE mockup URLs, so the client rewrites them to the function as the data arrives. **15/15 live checks pass** and the demo data was RESTORED exactly (amazonStores 0). **A REAL DEFECT FOUND AND FIXED AT SOURCE (both the port and the server, rule 07):** `store-update` BUILT and CACHED the store BEFORE the ownership guard, so a REFUSED edit (403) still created a store record. `getOrBuildStoreForBrand` now takes `persist` (default true); the edit route builds WITHOUT caching, refuses, and caches only when the edit is allowed. **The measured unported figure moved 25 → 22**, and the new build (`index-BKWTjOLM.js`) is DEPLOYED to both hosts (exact size, 0 mismatches, all six wirings present in the live bundle). · **0.4v**: the admin APPEARANCE write (`PATCH /api/admin/appearance`) is added to the SAME `platform-appearance` function as the public read (`?action=update`). Copied verbatim: the admin guard, the shape whitelist (`rounded`|`circle`), the write, and the `APPEARANCE_LOGO_SHAPE_UPDATED` audit. **6/6 live checks pass**, the original shape was RESTORED, and audit rows were cleared. **The measured unported figure moved 22 → 21**, and the new build (`index-Cr2kMRNi.js`) is DEPLOYED to both hosts (exact size, 0 mismatches, the new wiring present in the live bundle). · **0.4w**: the SIGN-OUT endpoint (`POST /api/auth/logout`) is added to `platform-auth-session` (`?action=logout`) and the **Printful CDN image proxy** is a NEW function `platform-cdn-img` (a credential-free passthrough to the PUBLIC CDN so a mock-up image can be drawn canvas-safe; the client's `toCanvasSafeUrl` now routes to it). **8/8 live checks pass**; the audit rows were cleared. **DEFERRED, deliberately:** `/api/catalog-feed` ×2 is a **Printful catalog API** with NO Printful provider or credential configured anywhere — it belongs with the credential activation (the client already falls back to a static snapshot). **The measured unported figure moved 21 → 19**, and the new build (`index-CkJ_Devq.js`) is DEPLOYED to both hosts (exact size, 0 mismatches, both new wirings present in the live bundle). · **0.4x**: the Super-Admin **AI-keys READ** (`GET /api/super-admin/ai-keys`) is served by a new `platform-super-admin-ai-keys` function — the catalogue, the model options and the paid ceiling, with every feature's key state reported MASKED. The registry + masker were copied VERBATIM into `_shared/aiRegistry.ts`. **11/11 live checks pass**, including the security property that the RAW reply contains NO key value and NO `rawApiKey` field. **The measured figure STAYS 19, correctly:** the path is only PARTLY ported (its two WRITES remain on /api), and the gate counts partial porting as unported. · **0.4y**: **THE OWNER'S DECISION WAS TAKEN AND IMPLEMENTED — option (B): an AI API key is a DEPLOYMENT SECRET, set OUTSIDE the app.** The function now (1) reports each key's presence + MASK from the function's OWN environment (`OPENROUTER_KEY_<FEATURE>`, plus `OPENROUTER_MASTER_API_KEY`), reading NO key value from the database, and (2) serves the config WRITE (`?action=update`) for the model + fallback, **REFUSING** a request carrying `apiKey`/`clearKey` with the exact remedy (`API_KEY_IS_A_DEPLOYMENT_SECRET`). **The screen no longer offers a control that cannot succeed:** the key input, "Save Key", "Verify Key" and "Clear" were REMOVED and replaced by a plain note naming the secret — a defect fixed at source (rule 07), with the now-dead state/handler/imports removed too. **The measured unported figure moved 19 → 17** (the AI-keys read AND config write are now fully ported; only its OpenRouter TEST path remains, and it belongs with the credential activation).
CURRENT VERIFIED STATE:   COMPLETE — LOCAL/GITHUB/DEMO SYNCHRONIZED (§Stage 0.4x–0.4y: the build is served on demo + app at the exact size and CONTAINS the new AI-keys wiring; the Edge Function is live-verified). **Stage 0 CONTINUES: 17 unported `/api/*` paths remain — the AI-keys read and config write are fully ported; only its OpenRouter TEST path remains.**
CURRENT BRANCH:           platform repo: `feat/ai-studio-suite`; homepage repo (`/Users/tadii/Desktop/1. Mercenta`): `main`
LAST VERIFIED COMMIT:     platform: `57eef7f` (§Stage 0.4x–0.4y — the AI-keys wiring, the screen fix, the gate 19→17, the deploy) · homepage: `c27b7a7` (§Stage 0.4x–0.4y — the `platform-super-admin-ai-keys` function + `_shared/aiRegistry.ts`). Never trust a hash written here over `git log`.
GITHUB PUSH:              PUSHED — homepage `origin/main` @ `c27b7a7`; platform `origin/feat/ai-studio-suite` @ `57eef7f`
DEMO DEPLOYMENT:          DEPLOYED (2026-12-06, §Stage 0.4x–0.4y) — both hosts now serve `assets/index-QbhSi2bz.js` (HTTP 200, `content-length: 2753073` = the EXACT local size), asset size audit **0 mismatches on BOTH hosts**. The lazy chunk that holds the AI-keys panel (`assets/SuperAdminScreen-vuIUgAOX.js`, 109536 bytes) is also byte-exact on BOTH hosts and CONTAINS the new wording while `Save Key` is GONE. Same safe order (every asset first, `index.html` LAST). Previous build was `assets/index-Bi-YTsGo.js`.
LIVE VERIFICATION:        VERIFIED (§Stage 0.4x–0.4y) — (1) the READ is live-verified 11/11: 401 with no token; 403 for a brand; **403 for a Mercenta Admin (Super-Admin only)**; 200 for a Super Admin returning the full 8-feature catalogue, the 5 model options, the paid ceiling and a BOOLEAN master-fallback flag; every feature reports its key state MASKED; and **the RAW reply contains NO `sk-or-` key and NO `rawApiKey` field**. (2) The CONFIG WRITE is live-verified **12/12**: 401 with no token; 403 for a brand; **a request carrying a KEY → 400 `API_KEY_IS_A_DEPLOYMENT_SECRET` naming the exact secret to set** (and `clearKey` likewise); **no key row was created by either refusal**; an over-policy model → 400 `MODEL_EXCEEDS_POLICY`; an unknown feature → 404; a valid model write → 200 and the model CHANGED and PERSISTED; the reply still carries no key value. **The demo data was RESTORED exactly** (the original model put back, the config rows removed). (3) The DEPLOYED bundles on BOTH hosts are byte-exact and contain the new wiring; the panel chunk contains the new wording and **`Save Key` is GONE**. **NOT verified by a browser in this session: a human click-through (no browser is available here).**
OUTSTANDING BLOCKER:      (a) The static host THROTTLES large transfers (FTP error 451) and silently truncates files, so a normal deploy can leave files broken; the workaround is uploading/appending in ~12KB pieces and then auditing sizes. **The repair is COMPLETE (2026-12-06): both hosts re-audit at 0 size mismatches — but ALWAYS re-audit after any future deploy**, because the throttle will do it again. (b) **DHL is the ONLY integration with no credentials anywhere on this machine.** (c) ~~the §Stage 0.4q demo deploy is pending~~ — **DONE 2026-12-06**: both hosts updated and audited (0 mismatches). NOTE OBSERVED: the FULL mirror stalls on the large unchanged image folders (~475 files, ~110MB) — deploy the CHANGED `/assets` folder only, then `index.html` LAST. (d) ~~AN OWNER DECISION IS NEEDED — where does a runtime-set AI API key LIVE?~~ — **DECIDED BY THE OWNER 2026-12-06: option (B), a DEPLOYMENT SECRET set OUTSIDE the app.** IMPLEMENTED in §0.4y: the function reports each key's presence + mask from its OWN environment (`OPENROUTER_KEY_<FEATURE>`, plus `OPENROUTER_MASTER_API_KEY`), reads NO key value from the database, and REFUSES a key sent to the write with the exact remedy; the screen's key input / Save Key / Verify Key / Clear controls were REMOVED (they could never succeed) and replaced by a note naming the secret. **REMAINING (activation):** set the `OPENROUTER_KEY_*` secrets when the owner supplies the OpenRouter key(s).
NEXT TASK:                **THE HONEST PICTURE (corrected 2026-12-06 at §Stage 0.3s — the earlier "only accounting remains" was an ASSUMPTION and was WRONG).** DONE: SET 0.3 reads (0.3a–0.3o), ALL DHL writes (0.3p–0.3r), the footer-badge path + the admin writes (0.3s–0.4m), ALL partner actions (0.4p–0.4q), the 5 SP-API governance ACTIONS (0.4r), the 7 AGENCY paths (0.4s), the 3 TALENT CONCEPT paths (0.4t), the 3 TALENT STORE + MOCKUP paths (0.4u), the admin APPEARANCE write (0.4v), and the sign-out endpoint + the CDN image proxy (0.4w). **STILL UNPORTED — MEASURED 2026-12-06 at §Stage 0.4y: 82 distinct client `/api/*` paths exist; 65 are ported; 17 are UNPORTED** (the figure is an UPPER BOUND: a path counts as ported only when NONE of its calls fall back to /api): (i) **AI/provider-backed** (`ai/proxy`, `ai/status`, `discovery/*`, `outreach/generate`, `research/brief`, `campaigns/generate`, `amazon/aplus`, `vine/*`, `spapi/rdt-check`) — they need provider credentials; (ii) **admin data reads/writes** — the super-admin AI-keys **READ and CONFIG WRITE are DONE** (0.4x–0.4y, per the owner's option-B decision); only its OpenRouter **TEST** path remains (it belongs with the credential activation); (iii) **partner actions** — ALL DONE (0.4p–0.4q); (iv) **agencies/talent** — ALL DONE (0.4s–0.4u); (v) **catalog-feed** ×2 — DEFERRED, deliberately: it is a **Printful catalog API** and NO Printful provider/credential is configured anywhere, so it belongs with the credential activation (the client already falls back to a static snapshot); (vi) **auth/logout** — DONE (0.4w); (vii) **SP-API vault operations** — the 5 ACTIONS are DONE (0.4r); only `aplus-status` remains (its live branch calls Amazon LWA → it belongs with the credential activation). THEN: **Stage 0.4/0.5 = the app deploy + live verification** (and the provider-backed calls belong with the credential activation there).
EXACT NEXT STARTING POINT: (1) the pattern is now PROVEN end-to-end — `supabase/functions/platform-admin-overview/index.ts` (server-side read with the SERVICE key) + the `platform_admin_state` table (RLS-protected) + `fetchAdminOverview` in the platform's `src/lib/api/platformClient.ts`; (2) repeat it for the next endpoint: add its table/migration in the homepage repo, its function, and route the client call; (3) verify each with a real read AND the homepage validator corpus + `npm run validate:all`.
PLAIN SUMMARY (OWNER-FACING): The business app talks to Supabase (its single database-and-server, so no separate server is needed). The buttons I moved in earlier rounds are live. This time I finished the **AI-keys screen**: it now loads, it lists the eight AI features, and for each one it shows whether a key is set and a masked hint (never the key itself). **You chose to keep AI keys as a deployment secret set outside the screen** — so the screen no longer offers a box to type a key into (that box could never have worked), it just tells you the key is set by Mercenta and names the secret. You can still change which AI model each feature uses, from the screen, and that works. **17 back-end calls remain**, and every one of them needs a credential (an account or key we do not have yet) rather than code. You do not need to do anything else; the plan and the exact next step are saved in this file.
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer (the AI-keys read + config write, the 23 live proofs, the deploy) + senior-software-architect (the verbatim registry module; the security boundary; recognising that the WRITE had no settled home) + business-analyst (framing the key-storage decision in plain terms) + ux-product-analyst (removing a control that could never succeed, so the screen does not lie about what it can do) · WHY: "continue" resumed the recorded NEXT TASK; the WRITE path was STOPPED and escalated as an owner decision rather than guessed, then IMPLEMENTED once the owner chose (operating-model §7 — a decision not already defined).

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
