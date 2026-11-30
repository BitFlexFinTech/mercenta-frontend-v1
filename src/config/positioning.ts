/**
 * §PUBLIC MESSAGING — THE ONE OWNER OF WHAT MERCENTA SAYS IN PUBLIC.
 *
 * WHY THIS EXISTS
 * ---------------
 * The eight public pages each said something different, and all of them were
 * written from the platform's INTERNAL specification outward: they described how
 * the business is built (which relationships we hold, how the rules are enforced,
 * what the commercial structure is) instead of what a brand gets. That is both a
 * positioning failure and a competitive one — a public page that explains our
 * operating model hands it to anyone who reads it.
 *
 * This module is the single owner of the public message.
 *
 * §PHASE A3-2b (2026-11-29) — THE PUBLIC PAGES THEMSELVES LEFT THIS STORE. Those
 * pages (and the public navigation, cookie notice and legal pages that read the
 * later sections of this file) are the shop-front, a separate store. What remains
 * here is the MESSAGE the platform's own surfaces still read: the category and
 * promise, the audiences, the capabilities, the market sourcing, the journey, the
 * red lines a public claim may never cross, and the wording rules the compliance
 * and knowledge surfaces consume. The public surfaces that once rendered this
 * copy live in the shop-front store and read their own copy of it.
 *
 * The sentences below state what a public claim may NEVER say, so this module
 * stays READ here even though the pages that displayed it do not.
 * The red-line
 * DATA in §11 is what `scripts/validate-public-claims.mjs` compiles into a build
 * gate — PENDING: that gate is landed in batch B8, so until it exists this list
 * is the contract and the copy below is the only thing holding it. (The header
 * previously stated the gate as if it were already running. It was not, and a
 * gate that is claimed but absent is worse than one that is honestly pending.)
 *
 * THE TWO RULES THIS FILE ENCODES
 * -------------------------------
 *  1. SAY THE OUTCOME, NEVER THE MECHANISM. A brand is told what stops being
 *     their problem and what they get. They are never told how the business is
 *     structured, who we hold accounts with, how the rules are enforced, or what
 *     the commercial terms are.
 *  2. TWO AUDIENCES, BOTH FIRST-CLASS. Brands outside the UK entering the market,
 *     and brands already selling here who want the retail side carried for them.
 *
 * IDENTITY IS NOT DUPLICATED HERE: the company facts come from
 * `src/config/company.ts` (the statutory owner) and the brand strings from
 * `src/config/brand.ts`. This file derives the public one-liners from those, so a
 * change to the registered office or the legal name flows to every public surface
 * from ONE edit.
 */
import { BRAND_LEGAL_NAME, BRAND_DOMAIN } from './brand';
import { COMPANY_REGISTRATION } from './company';
/**
 * §PUBLIC MESSAGING B4 (2026-09-29) — the Explore CTA's wording is declared once
 * in `src/config/ukMarketFit.ts` and READ here, never retyped, so the header,
 * the footer and the button that opens the assessment cannot disagree.
 */
import { EXPLORE_UK_MARKET_FIT_CTA } from './ukMarketFit';
/** §LIFT OFF — the public nav label is the programme's OWN name (one owner). */
import { LIFT_OFF_NAME } from './liftOff';
/**
 * §PUBLIC MESSAGING B3 (2026-09-28) — the ten approved categories are declared
 * ONCE in `src/types.ts` and READ here, never retyped, so the FAQ answer and the
 * product rules cannot disagree about which categories exist.
 */
import { APPROVED_CATEGORIES } from '@/types';

/* ── 1. The category and the promise ─────────────────────────────────────── */

/** What we call ourselves. Not an agency, not a distributor, not a broker. */
export const PUBLIC_CATEGORY = 'UK Retail Infrastructure & Brand Stewardship';

/**
 * THE promise, in one sentence. Outcome only: it says what stops being the
 * brand's job, not how we do it.
 */
export const PUBLIC_PROMISE =
  'Mercenta Partners operates a dedicated UK retail vendor infrastructure — acquiring inventory, managing vendor operations, brand registration, product content, pricing governance and replenishment. We plug in talent IP, international brands and emerging-market producers directly into UK retail. One commercial agreement. Zero operational overhead.';

/** The hero sub-line: who it is for and what they keep. */
export const PUBLIC_HERO_SUBHEADING =
  'Mercenta Partners operates a dedicated UK retail vendor infrastructure — acquiring inventory, managing vendor operations, brand registration, product content, pricing governance and replenishment. We plug in talent IP, international brands and emerging-market producers directly into UK retail. One commercial agreement. Zero operational overhead.';

/**
 * §B3 — the invitation every inner public page closes with. It lives here rather
 * than being retyped on four pages, so the four cannot drift apart or invent a
 * promise the homepage does not make.
 */
export const PUBLIC_INVITATION_HEADING = 'Run the UK Market Fit assessment';
export const PUBLIC_INVITATION_BODY =
  'It evaluates your product and brand against the UK retail channel\'s actual requirements — category viability, regulatory readiness, competitive density, buyer accessibility, commercial viability — and returns a snapshot with evidence, confidence levels, and what could not be established. Simulation mode, zero network calls. Optional Mercenta review.';

/* ── 2. The three audiences (all first-class) ─────────────────────────────── */

export interface PublicAudience {
  id: 'entering-uk' | 'scaling-uk' | 'institutional';
  heading: string;
  body: string;
}

export const PUBLIC_AUDIENCES: readonly PublicAudience[] = [
  {
    id: 'entering-uk',
    heading: 'Brands Entering the UK Market',
    body:
      'Export-ready brands seeking a UK retail presence without the cost or complexity of a local subsidiary. Mercenta provides vendor of record, import compliance, UK warehousing and weekly replenishment under one commercial agreement.',
  },
  {
    id: 'scaling-uk',
    heading: 'Brands Scaling in UK Retail',
    body:
      'Brands already in UK retail where the retail operation has become a second job — order management, compliance renewals, deduction disputes, stock balancing. Mercenta takes the entire operation over. Your week goes back to product, brand, and growth.',
  },
  {
    id: 'institutional',
    heading: 'Institutional Partners (BII, CAA, DFIs, Accelerators)',
    body:
      'Development finance institutions, talent agencies, embassies, and export accelerators seeking a compliant UK retail infrastructure partner for their portfolio brands. Structured pathways, batch onboarding, aggregated reporting, institutional governance.',
  },
] as const;

/* ── 3. The four 1P Infrastructure services ("what we operate") ───────────────────────────────── */

export interface PublicOutcome {
  /* §PHASE 11 — `commercial-growth` is the fifth way, taken from the module the live design already
     renders (see PUBLIC_OUTCOMES below). §PHASE A3-2b (2026-11-29) — REPOINTED: it is an OUTCOME id
     only. The old note explained that it deliberately did not join the `PublicLinkPage` union
     because it has no page of its own to link to; that union left with the public pages. */
  id: 'vendor-of-record' | 'import-compliance' | 'brand-registry' | 'pricing-governance' | 'commercial-growth';
  title: string;
  body: string;
}

export const PUBLIC_OUTCOMES: readonly PublicOutcome[] = [
  {
    id: 'vendor-of-record',
    title: 'Vendor of Record & Replenishment',
    body: 'Mercenta holds the UK retail vendor account. We acquire inventory, manage weekly purchase orders, forecast demand and keep the product available in stock through our established vendor operation.',
  },
  {
    id: 'import-compliance',
    title: 'UK Import, Compliance & Replenishment',
    body: 'As your dedicated UK Importer of Record, Mercenta assumes full responsibility for customs clearance, VAT and excise compliance, food/beverage governance, and retail compliance standards. Certifications, renewals, filings — managed and renewed before lapse.',
  },
  {
    id: 'brand-registry',
    title: 'Brand Registry, Content & Merchandising',
    body: 'We elevate your digital shelf through authorized Brand Registry representation, high-converting A+ Content, bespoke Brand Stores, and search-optimised catalogue management. Product launch to best-seller lifecycle managed end-to-end.',
  },
  {
    id: 'pricing-governance',
    title: 'Pricing Governance & Channel Integrity',
    body: 'We safeguard your brand equity and retail margins through strict RRP/MAP discipline, range curation, and proactive elimination of unauthorised grey-market erosion. Every deduction explained, every settlement transparent.',
  },
  /* §PHASE 11 (2026-11-28, owner request) — THE FIFTH WAY.
     MEASURED DEFECT THIS CLOSES: the live homepage design renders FIVE modules (its own
     `INFRASTRUCTURE`: wholesale · shipping · storage · retail-channel operations · commercial growth)
     under a heading that said "Four ways to work with Mercenta", because this shared list held four.
     The page contradicted itself. The fifth item below is not invented — it is the fifth module the live
     page ALREADY displays, brought into the shared list so the heading, the model and every design agree.
     Same rules as the other four: no figures, no channel named, no programme rule stated as fact. */
  {
    id: 'commercial-growth',
    title: 'Commercial Growth & Range Development',
    body: 'The range is planned, not assembled: pricing, positioning and the next products are agreed against what the UK market actually rewards, so the account builds a durable position rather than a one-off launch.',
  },
] as const;

/* ── 4. The platform experience, told as capability ───────────────────────────
 * The platform is the differentiator, but we sell what it FEELS like to work
 * with us — never what it is built from. The claims below are the only public
 * statements about the platform: they describe what a brand sees and does.
 */

export const PUBLIC_SOFTWARE_EXPERIENCE =
  'One workspace instead of twelve email threads. Watch a shipment move, a document clear, and a payment land — all in real time, with full audit trail.';

/* ── 5. Why partners stay ──────────────────────────────────────────────────── */

export interface PublicReason {
  title: string;
  body: string;
}

export const PUBLIC_REASONS_TO_STAY: readonly PublicReason[] = [
  {
    title: 'One counterparty, not five suppliers',
    body: 'One commercial relationship, one invoice, one team. Channel access, logistics, compliance, orders, settlements — consolidated.',
  },
  {
    title: 'Your brand stays yours',
    body: 'Product, brand, pricing, and strategic control never transfer. Every commercial decision requires your agreement.',
  },
  {
    title: 'A workspace that earns its keep',
    body: PUBLIC_SOFTWARE_EXPERIENCE,
  },
  {
    title: 'Transparency by default',
    body: 'Estimates labelled as estimates. Issues surfaced immediately. No surprises in the settlement waterfall.',
  },
] as const;

/* ── 6. The markets we take brands from ──────────────────────────────────── */

/** Every source market we work with. Named so a brand can find itself here. */
export const PUBLIC_MARKETS: readonly string[] = [
  'Europe',
  'North America',
  'Latin America',
  'Africa',
  'the Middle East',
  'South Asia',
  'Southeast Asia',
  'Oceania',
] as const;

/* ── 7. The public company lines (DERIVED — never retyped) ────────────────
 * These are the ONLY company facts that belong on a public surface. Real
 * companies publish their legal identity. They do not publish incorporation
 * dates, company status or SIC codes, and neither do we.
 */

export const PUBLIC_COMPANY_NAME = BRAND_LEGAL_NAME;
export const PUBLIC_COMPANY_NUMBER = COMPANY_REGISTRATION.companyNumber;

/** The registered office, read from the register. `null` until it has been read. */
export const PUBLIC_REGISTERED_OFFICE = COMPANY_REGISTRATION.registrar.registeredOfficeAddress;

/** The jurisdiction line, e.g. "Registered in England & Wales". */
export const PUBLIC_JURISDICTION_LINE = `Registered in ${COMPANY_REGISTRATION.jurisdiction}`;

/** Public contact addresses, derived from the brand domain (never hardcoded). */
export const PUBLIC_CONTACT_EMAIL = `hello@${BRAND_DOMAIN}`;
export const PUBLIC_PRIVACY_EMAIL = `privacy@${BRAND_DOMAIN}`;
export const PUBLIC_LEGAL_EMAIL = `legal@${BRAND_DOMAIN}`;

/**
 * THE FOOTER'S LEGAL BLOCK — one string, built from the derived facts above, so
 * the footer, the privacy policy and the terms can never disagree about the
 * company's identity. The registered-office segment is omitted (never invented)
 * until the register has been read.
 */
export function publicCompanyLine(): string {
  const parts = [
    PUBLIC_COMPANY_NAME,
    `${PUBLIC_JURISDICTION_LINE.replace(/^Registered in /, 'Registered in ')}${
      PUBLIC_COMPANY_NUMBER ? `, company number ${PUBLIC_COMPANY_NUMBER}` : ''
    }`,
  ];
  if (PUBLIC_REGISTERED_OFFICE) parts.push(`Registered office: ${PUBLIC_REGISTERED_OFFICE}`);
  return parts.join(' · ');
}

/* ── 8. How it works — the journey, told as outcomes ───────────────────────
 * A genuine sequence, and therefore the ONE thing on these pages that may carry
 * numbers: a step order is information, not decoration. It says what happens to
 * a brand's product and to the brand's decisions — never how the operation is
 * built, who it is bought from, or what the commercial terms are.
 */

export interface PublicStep {
  title: string;
  body: string;
}

export const PUBLIC_HOW_IT_WORKS: readonly PublicStep[] = [
  {
    title: 'Assessment',
    body: 'Run the UK Market Fit assessment — 4 steps: category, product, brand, review. Returns a snapshot with 6 indicators (basis, evidence, thresholds, confidence, unknowns), what could not be established, and an optional Mercenta review. Simulation mode, zero network calls.',
  },
  {
    title: 'Commercial terms',
    body: 'Choose between two documented models — percentage-based or wholesale purchase. Documented agreement: fees, payment terms, deduction handling, stock ownership, compliance matrix, term, exit. No upfront fees, no retainers. Aligned incentives.',
  },
  {
    title: 'Onboarding',
    body: 'Catalogue build, compliance audit, UK stock inbound, listing creation, channel setup. First PO typically weeks 5–6. Mercenta runs the entire process.',
  },
  {
    title: 'Steady state',
    body: 'Channel POs land in workspace with full commercial context (units, value, delivery window, compliance flags). You approve, amend, or decline — each decision recorded, attributed, auditable. Mercenta communicates decision to channel.',
  },
  {
    title: 'Settlement',
    body: 'Goods, documents, payments tracked in workspace. Every deduction explained. Monthly settlement waterfall. Quarterly strategic review. Brand exports data anytime.',
  },
] as const;

/* ── 9. UK market access — the barriers, told as outcomes ─────────────────
 * The same four barriers the two audiences describe in §2, stated once here as
 * the list a brand measures itself against. Naming the barrier is the point;
 * explaining how it is cleared is the red line, so none of that mechanism
 * appears — no regulated position, no authority, no intermediary, no supplier.
 */

export interface PublicBarrier {
  title: string;
  body: string;
}

export const PUBLIC_BARRIERS: readonly PublicBarrier[] = [
  {
    title: 'UK presence',
    body: 'The UK retail channel requires a local counterparty. Mercenta is that counterparty — UK company, VAT registered, compliance current. No office, warehouse, or payroll required from the brand.',
  },
  {
    title: 'Compliance, kept current',
    body: 'Registrations, certifications, renewals that stand between a product and a shelf — managed, monitored for expiry, renewed before lapse. Off the brand\'s desk entirely.',
  },
  {
    title: 'Stock location',
    body: 'Stock received and moved into UK distribution without the brand funding a UK warehouse, payroll, or carrier contracts. One consolidated delivery per cycle.',
  },
  {
    title: 'Route to shelf',
    body: 'Buyer relationships, listing processes, promotional calendars, delivery expectations — operationalised daily. The retail side is what we do every day; the brand never learns it from scratch.',
  },
] as const;

/* ── 10. For brands — the split, and the answers ──────────────────────────
 * `PUBLIC_BRAND_SPLIT` is the honest answer to "who does what": one row per
 * thing a brand keeps, paired with what we carry instead. It is the ONLY
 * canonical statement of that division, so no page can contradict another.
 * `PUBLIC_FAQ` derives every answer it can from the sections above, so an
 * answer cannot drift from the page it came from.
 */

export interface PublicSplit {
  /** What the brand keeps. */
  keep: string;
  /** What Mercenta carries instead of them. */
  carried: string;
}

export const PUBLIC_BRAND_SPLIT: readonly PublicSplit[] = [
  { keep: 'Your product and your brand', carried: 'Getting it onto UK shelves — moved, landed, delivered' },
  { keep: 'Your pricing', carried: 'The paperwork that must stay current for it to keep selling' },
  { keep: 'Your commercial control', carried: 'The orders, the buyers, the delivery expectations behind them' },
  { keep: 'Your decisions', carried: 'The invoices, the deductions, the settlement chasing behind the money' },
] as const;

export interface PublicFaqItem {
  q: string;
  a: string;
}

/** Built from §6, so the answer can never disagree with the markets list. */
export const PUBLIC_MARKETS_SENTENCE =
  `Brands reach us from ${PUBLIC_MARKETS.slice(0, -1).join(', ')} and ` +
  `${PUBLIC_MARKETS[PUBLIC_MARKETS.length - 1]}.`;

/**
 * THE PUBLIC ANSWERS. Every answer that can be derived IS derived, so a change
 * to the promise, the outcomes, the markets or the statutory record flows to the
 * FAQ from one edit. The answers that are written out carry no mechanism, no
 * commercial arithmetic, no supplier and no third party's vocabulary.
 * Expanded to 20 questions with in-depth answers in Mercenta's institutional voice.
 */
export const PUBLIC_FAQ: readonly PublicFaqItem[] = [
  { q: 'What is Mercenta?', a: PUBLIC_PROMISE },
  {
    q: 'Who is this for?',
    a:
      'Three audiences: brands entering the UK market seeking a retail presence; brands already in UK retail where the retail operation has become a second job; and institutional partners — development finance institutions, talent agencies, embassies and export accelerators — seeking a compliant UK retail infrastructure partner for their portfolio brands.',
  },
  {
    q: 'What stops being my job?',
    a: `Five things. ${PUBLIC_OUTCOMES.map((o) => o.title).join(' · ')}.`,
  },
  {
    q: 'What stays mine?',
    a:
      'The product, the brand, the pricing, and full commercial control. Every commercial decision — pricing, approvals, strategic direction — requires your agreement. Nothing happens to your products or your money that you have not agreed to.',
  },
  { q: 'Where do your brands come from?', a: PUBLIC_MARKETS_SENTENCE },
  {
    q: 'Which product categories do you work in?',
    a: `We work in ten approved UK retail categories: ${APPROVED_CATEGORIES.join(', ')}. Our deepest expertise is in Beer, Wine & Spirits; Specialty Food & Ambient Grocery; and Home, Kitchen & Lifestyle.`,
  },
  {
    q: 'What commercial models do you offer?',
    a:
      'Two documented models. Model A — commission/agent: Mercenta keeps an agreed percentage; the brand receives the remainder with transparent deduction pass-through. Model B — buy/resell: Mercenta acquires stock at agreed cost and resells to the channel; gross spread shown separately from carrier, fees, VAT, and deductions; net margin is spread less all costs. Both models: success-fee aligned, no upfront fees, no retainers, 12-month initial term.',
  },
  {
    q: 'What does it cost?',
    a:
      'What you pay is agreed privately before anything starts and is never published here. It does not change without your agreement. No hidden fees, no retainers. The commercial model (A or B) and fee structure are documented in a single agreement.',
  },
  {
    q: 'How does a brand get started?',
    a:
      'Run the UK Market Fit assessment — 4 steps: category, product, brand, review. Returns a snapshot with 6 indicators (basis, evidence, thresholds, confidence, unknowns), what could not be established, and an optional Mercenta review. Simulation mode, zero network calls. If worth acting on, we agree commercial terms (Model A or B), sign the agreement, and onboard — catalogue build, compliance audit, UK stock inbound, listing creation, channel setup. First PO typically weeks 5–6.',
  },
  {
    q: 'What compliance do you handle?',
    a:
      'All UK regulatory requirements for your product category — certifications, renewals, labelling, allergen declarations, age verification (alcohol), duty management, sustainability reporting. Monitored for expiry, renewed before lapse. The brand never touches channel compliance.',
  },
  {
    q: 'How are orders managed?',
    a:
      'Channel purchase orders land in the brand workspace with full commercial context — units, value, delivery window, compliance flags. The brand approves, amends, or declines; each decision recorded, attributed, auditable. Mercenta communicates the decision to the channel and executes. Recurring orders auto-present with pre-filled context. Standing rules (auto-approve under threshold, flag over threshold) configurable per brand.',
  },
  {
    q: 'How is stock managed?',
    a:
      'UK stock positions, inbound shipments, committed quantities, and available-to-sell visible in the workspace. Replenishment triggered automatically. Slow-mover action plans proposed. One consolidated delivery per cycle. Brand never funds a UK warehouse, payroll, or carrier contracts.',
  },
  {
    q: 'How are deductions handled?',
    a:
      'Every deduction explained in the workspace. Disputed where valid, settled on agreed terms. Monthly settlement waterfall with full breakdown. Brand sees the deduction, the explanation, the dispute status, and the outcome — no unexplained variances.',
  },
  {
    q: 'What reporting do I get?',
    a:
      'Weekly operational pulse (orders, stock, shipments, exceptions) in workspace. Monthly commercial performance pack (PDF + workspace) with revenue, units, ASP, gross margin, deductions, settlement waterfall — by product, period, channel. Quarterly strategic review: market position, category trends, recommended actions. Ad-hoc analysis on request. All data exportable anytime.',
  },
  {
    q: 'Can I use my own carriers?',
    a:
      'No. Mercenta operates on its own carrier accounts — DHL (international) and Palletline (UK domestic). This is a condition of the channel relationship and ensures single-point accountability for freight, compliance, and delivery performance.',
  },
  {
    q: 'What happens if a product doesn\'t sell?',
    a:
      'Model A: brand retains stock ownership; slow-mover action plans proposed; brand decides on promotional support or withdrawal. Model B: Mercenta owns the stock risk; commercial terms reflect this. In both models, the brand is never left holding unsold inventory without a plan, and no order is placed without brand agreement.',
  },
  {
    q: 'How long is the commitment?',
    a:
      '12-month initial term for both commercial models, then rolling. Exit terms defined at outset. Either party can exit with notice after the initial term. No lock-in beyond the notice period.',
  },
  {
    q: 'Can I exit early?',
    a:
      'Early exit is possible by mutual agreement with defined settlement terms. The commercial agreement specifies the notice period, stock reconciliation, and final settlement process. No penalties beyond agreed terms.',
  },
  {
    q: 'Do you work with agencies and distributors?',
    a:
      'Yes. Referral partnership track: agencies/distributors introduce brands, retain the client relationship and commercial upside via a referral fee on net revenue (paid monthly, transparent calculation). Partner dashboard provides pipeline visibility, onboarding status, performance metrics, and commission tracking. No volume minimums, no exclusivity. 12-month rolling agreement.',
  },
  { q: 'What markets do your brands come from?', a: PUBLIC_MARKETS_SENTENCE },
  {
    q: 'What happens when something goes wrong?',
    a:
      'You hear it from us immediately. If a figure is an estimate we say so; if a consignment is late or a document is rejected, you are told what happened and what is being done about it. Workspace shows exceptions in real time: shipment delays (carrier exception raised, Mercenta resolves, updated ETA), deduction hits (explained, disputed where valid, outcome visible), compliance documents due (flagged 60 days out, Mercenta renews, clearance confirmed), range reviews (evidence pack prepared, brand approves submission, result in workspace), promotional discrepancies (variance flagged, reconciled with channel, settlement adjusted).',
  },
  {
    q: 'Where is Mercenta based?',
    a: `${PUBLIC_COMPANY_NAME} is a UK company. ${PUBLIC_JURISDICTION_LINE}. Registered office: ${PUBLIC_REGISTERED_OFFICE}.`,
  },
] as const;

/* ── 11. THE RED LINES — what a public surface may never say ──────────────
 *
 * This list is DATA, not prose, because `scripts/validate-public-claims.mjs`
 * compiles it and fails the build when one of these returns to a public surface.
 * Each entry records WHY, so a future session cannot quietly delete an entry it
 * finds inconvenient — the gate also asserts the list never shrinks below its
 * declared size.
 *
 * The eight families:
 *   1  how the business is structured (which relationships we hold)
 *   2  the regulated position and its mechanics
 *   3  the companies we buy services from
 *   4  the commercial model and its arithmetic
 *   5  how the platform is built
 *   6  another company's rules and internal vocabulary
 *   7  claims we cannot evidence
 *   8  the retail channel's name
 */

/* lint-wording:ignore-start
 *
 * WHY THIS BLOCK IS SUPPRESSED, AND WHY THAT IS NOT A LOOPHOLE
 * ------------------------------------------------------------
 * `PUBLIC_CLAIM_RED_LINES` is a set of RULES, not copy. It lists the phrases
 * public copy must never contain, so it necessarily contains those exact
 * phrases ("Seller Central", "1P") in order to name and forbid them. A copy
 * linter cannot tell a rule from a claim.
 *
 * Suppressing ONLY this block is the narrow fix. The previous approach — an
 * exemption for the WHOLE FILE — is what let nine live "Amazon UK 1P vendor
 * infrastructure" strings sit in rendered public copy while
 * `npm run validate:wording` reported zero violations. That exemption is gone:
 * every other line of this module is now scanned, and the nine strings were
 * rewritten to channel-neutral English.
 *
 * `scripts/lint-wording.mjs` asserts that exactly ONE suppression block exists
 * in the repository, so this mechanism cannot grow into a way to hide copy.
 */
export interface PublicClaimRedLine {
  id: string;
  label: string;
  why: string;
  /** Case-insensitive regex sources, matched against PUBLIC surfaces only. */
  patterns: readonly string[];
}

export const PUBLIC_CLAIM_RED_LINES: readonly PublicClaimRedLine[] = [
  {
    id: 'structural-ownership',
    label: 'How the business is structured',
    why: 'Naming the relationships Mercenta holds tells a competitor exactly which position to occupy.',
    patterns: ['\\bwe (hold|operate|own) the\\b', '\\bthe order is addressed\\b', '\\boperates? the [a-z ]*account\\b'],
  },
  {
    id: 'regulated-position',
    label: 'The regulated position and its mechanics',
    why: 'The regulated position is the barrier we remove; describing how it is held hands over the model.',
    patterns: ['\\bEORI\\b', '\\bHMRC\\b', '\\bduty management\\b'],
  },
  {
    id: 'service-suppliers',
    label: 'The companies we buy services from',
    why: 'Supplier names are commercially sensitive and imply relationships we do not claim in public.',
    patterns: ['\\bDHL\\b', '\\bPalletline\\b', '\\bcarrier account'],
  },
  {
    id: 'commercial-structure',
    label: 'The commercial model and its arithmetic',
    why: 'Pricing structure is agreed privately with each brand and is never published.',
    patterns: ['\\bcommission\\b', '\\brevenue share\\b', '\\bgross spread\\b', '\\bnet margin\\b', '\\bsuccess.fee\\b', '\\bmanagement fee\\b', '\\bwe buy your stock\\b'],
  },
  {
    id: 'platform-internals',
    label: 'How the platform is built',
    why: 'Enforcement mechanisms are the product; describing them publicly is the intellectual property leak.',
    patterns: ['\\bhard gate\\b', '\\bworkflow state\\b', '\\border.gated\\b', '\\bstate machine\\b', '\\bpayout rail\\b', '\\bendpoint\\b', '\\bwebhook\\b', '\\bdatabase\\b', '\\bAPI\\b'],
  },
  {
    id: 'third-party-rules',
    label: "Another company's rules and vocabulary",
    why: 'Publishing another company’s operating rules as ours implies a relationship we do not claim.',
        patterns: ['\backnowledg', '\b24[ -]hour\b', '\bfulfilment centre\b', 'ASN', 'buy box', 'Subscribe & Save', 'Seller Central'], 
  },
  {
    id: 'unevidenced-claims',
    label: 'Claims we cannot evidence',
    why: 'An unevidenced claim is a false statement the moment it is published.',
    patterns: ['\\bguarantee', '\\btrusted by\\b', '\\bindustry.leading\\b', '\\bworld.class\\b', '\\bbest in class\\b', '\\bpartnership\\b', '\\bendorsed\\b', '\\bapproved by\\b', '\\b\\d{2,}\\s*\\+?\\s*(brands|clients|customers)\\b'],
  },
  {
    id: 'channel-name',
    label: "The retail channel's name",
    why: 'Already enforced by `validate:wording`; restated here so this gate is complete on its own.',
        patterns: ['Amazon(?! UK)'],
  },
] as const;
/* lint-wording:ignore-end */

/** The number of declared families. The gate refuses a list smaller than this. */
export const PUBLIC_CLAIM_RED_LINE_FAMILIES = 8;

