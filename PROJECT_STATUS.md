# PROJECT_STATUS.md — mercenta-frontend-v1 (THE PLATFORM — source of truth)

> **A NEW CHAT RESUMES BY READING THIS FILE.** The project's rules
> (`.clinerules/operating-model.md` §12) say chat is not project memory; this file is the memory.
> Read: this block → "THE PLAN" → the starting point it names. Do not ask the owner to re-explain.

## CURRENT RESUME STATE
LAST COMPLETED TASK:      The platform now decides its data mode by the ADDRESS (demo.mercenta.co.uk → the platform's own sample data; app.mercenta.co.uk → live data only), the demo shows the full sample set again (18 agencies / 336 talents / 54 portals) while live shows none, and the unrequested "platform opens soon" banner was removed from the homepage.
CURRENT VERIFIED STATE:   VERIFIED LOCAL/COMMITTED CHECKPOINT — NOT COMPLETE (the plan continues at Stage 0; the deployed-file repair on the two static hosts is being finished in the same session)
CURRENT BRANCH:           platform repo: `main`; homepage repo (`/Users/tadii/Desktop/1. Mercenta`): `main`
LAST VERIFIED COMMIT:     platform `62e7f5b` = the verified CODE checkpoint (the handover/record commits sit on top of it — see `git log --oneline -5`) · homepage `21c508e` = the verified CODE checkpoint. Never trust a hash written here over `git log`.
GITHUB PUSH:              PUSHED — both repos, `origin/main`
DEMO DEPLOYMENT:          DEPLOYED — `demo.mercenta.co.uk` and `app.mercenta.co.uk` both serve `assets/index-B9NTZiTn.js` (the demo-data build); `mercenta.co.uk` + `www` serve the homepage build `assets/index-IcP7etzP.js`
LIVE VERIFICATION:        VERIFIED — (1) the data mode: demo showed 18 agencies / 336 talents, app showed 0 (which address you visit decides this); (2) the deployed files: after the repair, `bash /tmp/mrc-size-audit.sh` reports **0 mismatches on BOTH demo and app**, and the repaired JS chunks are downloadable at their correct sizes; (3) the homepage on `mercenta.co.uk` + `www` is the corrected build. NOT verified by a browser in this session: the lazily-loaded admin screens those repaired chunks belong to (no browser available here).
OUTSTANDING BLOCKER:      (a) The static host THROTTLES large transfers (FTP error 451) and silently truncates files, so a normal deploy can leave files broken; the workaround is uploading/appending in ~12KB pieces and then auditing sizes. **The repair is COMPLETE (2026-12-06): both hosts re-audit at 0 size mismatches — but ALWAYS re-audit after any future deploy**, because the throttle will do it again. (b) **DHL is the ONLY integration with no credentials anywhere on this machine.**
NEXT TASK:                **STAGE 0 — connect Supabase as the platform's single back-end (no VPS, no second server).**
EXACT NEXT STARTING POINT: (1) read "THE PLAN" below; (2) open `src/lib/supabase.ts`, `src/data/api.ts`, `src/services/*`; (3) run the Stage 0 steps under "THE PLAN → STAGE 0"; (4) verify with real evidence before Stage 1.
PLAIN SUMMARY (OWNER-FACING): The business app at demo.mercenta.co.uk now shows its own sample data and the live one at app.mercenta.co.uk shows none (it waits for your real data). Which one you are looking at is decided by the web address you type, not by a switch. This file saves the whole plan so any new chat can pick it up by reading it — you can close this chat safely. Nothing was decided about Palletline: it STAYS exactly as it is, because you may set the account up this week.
RULES APPLIED THIS SESSION: MODE: IMPLEMENT · EXPERTS: senior-software-engineer (the fixes + validators) and project-manager (the plan, the record, this handover) · WHY: the owner asked for the platform fixed and deployed, then asked for a saved handover so a new chat can continue.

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

1. **Stage 0 — Supabase as the single back-end (no VPS). NEXT**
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

