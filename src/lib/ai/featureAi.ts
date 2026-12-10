/**
 * §Integrations Phase 5 (2026-12-07) — THE AI SEAM: SIMULATION BY DEFAULT, LIVE ONLY WHEN THE
 * OWNER FLIPS THE SWITCH.
 *
 * THE OWNER'S REQUIREMENT (verbatim intent): the eight OpenRouter-backed paths must be built as
 * WORKING SIMULATIONS, exactly like the Amazon / Printful mock-first paths. They must make NO real
 * OpenRouter call until a single Super-Admin setting — "AI Mode: Simulation / Live" — is explicitly
 * set to **Live** (and an OpenRouter key is entered). Simulation is the DEFAULT, to protect the
 * owner's OpenRouter credits while the site is not yet live.
 *
 * THE PATTERN (identical to `src/lib/ai/founderAiClient.ts` and the carrier mocks):
 *   ONE interface (`FeatureAi`) → a `MockFeatureAi` (realistic, deterministic, labelled simulated)
 *   and a `RealFeatureAi` (the actual network call) → ONE factory (`getFeatureAi`) that picks.
 *
 * SAFETY PROPERTIES (each is what makes "no real calls without the switch" TRUE, not merely asked):
 *   1. `getAiMode()` returns `'simulation'` unless a stored choice says otherwise — the DEFAULT is safe.
 *   2. In `simulation`, `MockFeatureAi` makes ZERO network calls. It never reaches a fetch.
 *   3. The real path additionally requires a server-held key; without one the server refuses (428),
 *      so even a tampered client flag cannot spend credits.
 *   4. A simulation result is unmistakably labelled (`engineUsed` / `basis` say so) — it is never
 *      dressed up as a live provider answer.
 */
import { apiRequest, supabaseFunctionsBase } from '@/lib/api/platformClient';

export type AiMode = 'simulation' | 'live';

/** The build-safe DEFAULT. Simulation until the owner explicitly chooses Live. */
export const DEFAULT_AI_MODE: AiMode = 'simulation';

/** Where a Super-Admin's runtime choice is remembered on this device. */
export const AI_MODE_STORAGE_KEY = 'mercenta.aiMode.v1';

/** The one label every simulated answer carries, so it can never be mistaken for a live one. */
export const SIMULATION_LABEL = 'Simulated — AI Mode: Simulation (no OpenRouter call was made)';

/**
 * §Stage 0.4z (2026-12-10) — THE PORTED AI PATHS.
 *
 * On the DEPLOYED address there is no Node server, so an `/api/*` request answers the site's own
 * HTML and the caller reads HTML as JSON (the crash Stage 0 exists to remove). These five paths are
 * therefore routed to the `platform-ai-features` Supabase function when a functions base is
 * configured, and keep the original `/api/*` path for a local dev run. The literal is deliberately
 * kept in the source so `validate-ai-simulation-mode` can still pin each path.
 */
const AI_FEATURES_FUNCTION = 'platform-ai-features';

function aiFeaturesUrl(op: string, devPath: string): string {
  const functions = supabaseFunctionsBase();
  return functions ? `${functions}/${AI_FEATURES_FUNCTION}?op=${op}` : devPath;
}

/* ── The mode: read, set, hydrate ───────────────────────────────────────────── */

function readStored(): AiMode | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(AI_MODE_STORAGE_KEY);
    return raw === 'live' || raw === 'simulation' ? raw : null;
  } catch {
    return null;
  }
}

let currentMode: AiMode = readStored() ?? DEFAULT_AI_MODE;

const listeners = new Set<() => void>();

/** The one answer to "is AI simulated or live right now?". Default: simulation. */
export function getAiMode(): AiMode {
  return currentMode;
}

export function isAiSimulation(): boolean {
  return currentMode !== 'live';
}

/** True only when the owner has explicitly chosen Live. */
export function isAiLive(): boolean {
  return currentMode === 'live';
}

export function subscribeAiMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Set the mode. Persists locally (immediately effective) and best-effort to the server so the
 * choice survives across devices. A server write failure NEVER blocks the local switch — the local
 * value is the safe one, and the real path is separately gated by the server-held key.
 */
export function setAiMode(mode: AiMode): void {
  if (mode !== 'simulation' && mode !== 'live') return;
  currentMode = mode;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(AI_MODE_STORAGE_KEY, mode);
  } catch {
    /* private mode — in-memory only */
  }
  for (const l of listeners) l();
  void persistAiMode(mode).catch(() => {});
}

/** Persist the mode server-side (Super-Admin only). Best-effort; never throws. */
export async function persistAiMode(mode: AiMode): Promise<boolean> {
  try {
    const functions = supabaseFunctionsBase();
    const res = await apiRequest<{ ok: boolean }>(
      functions
        ? `${functions}/platform-super-admin-ai-keys?action=set-mode`
        : '/api/super-admin/ai-keys/mode',
      { method: 'POST', body: JSON.stringify({ aiMode: mode }) }
    );
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

/** Hydrate the mode from the server on load. Best-effort; keeps the safe default on any failure. */
export async function hydrateAiModeFromServer(): Promise<void> {
  try {
    const functions = supabaseFunctionsBase();
    if (!functions) return;
    const res = await apiRequest<{ aiMode?: string }>(
      `${functions}/platform-super-admin-ai-keys?scope=mode`
    );
    const mode = res?.aiMode;
    if (mode === 'live' || mode === 'simulation') {
      if (mode === currentMode) return;
      currentMode = mode;
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(AI_MODE_STORAGE_KEY, mode);
      } catch {
        /* ignore */
      }
      for (const l of listeners) l();
    }
  } catch {
    /* fail-soft — keep the safe default */
  }
}

/* ── The seam ───────────────────────────────────────────────────────────────── */

export interface DiscoveryScoutPayload {
  regionOrCountry: string;
  category: string;
  objectiveCriterion: string;
  excludeBrandNames: string[];
}

export interface FeatureAi {
  readonly mode: AiMode;
  discoveryScout(
    payload: DiscoveryScoutPayload
  ): Promise<{ engineUsed: string; candidates: unknown[] }>;
  discoveryLookup(payload: {
    query: string;
    countryHint?: string;
  }): Promise<Record<string, unknown>>;
  researchBrief(payload: {
    brand: unknown;
    briefType: string;
    selectedModelId?: string;
  }): Promise<Record<string, unknown>>;
  generateCampaign(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  aiStatus(): Promise<Record<string, unknown>>;
  generateOutreach(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  proxy(payload: {
    featureId: string;
    prompt: string;
    systemPrompt?: string;
  }): Promise<{ ok: boolean; model: string; keySource: string; text: string }>;
  testKey(
    featureId: string,
    apiKey?: string
  ): Promise<{ ok: boolean; error?: string; verification?: { message: string } }>;
}

/* ── The MOCK client — realistic, deterministic, zero network ───────────────── */

function titleCase(raw: string): string {
  return raw.replace(/\b\w/g, (c) => c.toUpperCase());
}

export class MockFeatureAi implements FeatureAi {
  readonly mode = 'simulation' as const;

  async discoveryScout(
    payload: DiscoveryScoutPayload
  ): Promise<{ engineUsed: string; candidates: unknown[] }> {
    const region =
      payload.regionOrCountry && payload.regionOrCountry !== 'Any Global Market'
        ? payload.regionOrCountry
        : 'Italy';
    const category =
      payload.category && payload.category !== 'Any Drink Category' ? payload.category : 'Sparkling Wine';
    return {
      engineUsed: SIMULATION_LABEL,
      candidates: [
        {
          brandName: `Simulated ${titleCase(region)} Estate`,
          countryName: region,
          region,
          brandOwner: `Simulated ${titleCase(region)} Estate S.r.l.`,
          parentCompany: 'Independent / Private',
          manufacturer: `Simulated ${titleCase(region)} Estate S.r.l.`,
          productionLocation: `${region}`,
          website: 'simulated-example.com',
          description: `A simulated ${category.toLowerCase()} producer used to exercise the Market Scout flow without a live AI call.`,
          primaryCategory: category,
          productRangeSummary: `Simulated ${category.toLowerCase()} range across two tiers.`,
          ukPresenceStatus: 'Not Observed in UK',
          ukImporterOrDistributor: 'None confirmed',
          ukArrangementType: 'None Confirmed',
          amazonUkPresence: "Sold by 3P Resellers Only (No 'Sold by Amazon' — 1P Target)",
          opportunityStatus: 'High Potential',
          nextAction: 'Review simulated dossier and decide whether to progress.',
          exportContactRole: 'Export Director',
          exportContactEmail: 'exports@simulated-example.com',
          ukDistributorWebsite: '',
          ukDistributorContact: '',
          ukRepresentationStatus: 'Open / 1P Amazon Opportunity',
          flagshipSkuName: `Simulated ${titleCase(region)} Flagship`,
          flagshipSkuType: category,
          flagshipBottleSize: '750ml',
          flagshipAbv: '12.5%',
          flagshipPackFormat: '6 × 750ml',
          flagshipTastingNotes: 'Simulated tasting notes — this record is a simulation, not a real brand.',
          flagshipWholesaleGbp: 42,
          flagshipRrpGbp: 89.99,
          objectiveScore: 78,
          brandWinSummary: 'Simulated: a credible UK route via Vendor Central 1P.',
          mercentaWinSummary: 'Simulated: an estimated 14% commercial spread.',
          mutualBenefitVerdict: 'Simulated — mutual fit is plausible.',
        },
      ],
    };
  }

  async discoveryLookup(payload: { query: string; countryHint?: string }): Promise<Record<string, unknown>> {
    const q = payload.query.trim() || 'Simulated Brand';
    const country = payload.countryHint?.trim() || 'Italy';
    const slug = q.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'simulated-brand';
    return {
      engineUsed: SIMULATION_LABEL,
      brandName: q,
      countryName: country,
      region: country,
      brandOwner: `${q} Holdings`,
      parentCompany: 'Independent / Private',
      manufacturer: `${q} Production`,
      productionLocation: country,
      website: `${slug}.example.com`,
      description: `A simulated dossier for “${q}” — returned by the AI lookup in Simulation mode. No live provider was called.`,
      primaryCategory: 'Sparkling Wine',
      productRangeSummary: `Simulated product range for ${q}.`,
      ukPresenceStatus: 'Limited / Sporadic',
      ukImporterOrDistributor: 'None confirmed',
      ukArrangementType: 'None Confirmed',
      amazonUkPresence: "3P Fragmented / Unclaimed (No 'Sold by Amazon')",
      opportunityStatus: 'High Potential',
      nextAction: 'Review simulated dossier.',
      exportContactRole: 'Export Director',
      exportContactEmail: `exports@${slug}.example.com`,
      ukDistributorWebsite: '',
      ukDistributorContact: '',
      ukRepresentationStatus: 'Open / 1P Amazon Opportunity',
      flagshipSkuName: `${q} Flagship`,
      flagshipSkuType: 'Sparkling Wine',
      flagshipBottleSize: '750ml',
      flagshipAbv: '12.0%',
      flagshipPackFormat: '6 × 750ml',
      flagshipTastingNotes: 'Simulated tasting notes.',
      flagshipWholesaleGbp: 38,
      flagshipRrpGbp: 79.99,
    };
  }

  async researchBrief(payload: { briefType: string }): Promise<Record<string, unknown>> {
    const isCompliance = payload.briefType === 'compliance';
    return {
      engineUsed: SIMULATION_LABEL,
      summary: isCompliance
        ? 'Simulated compliance pre-screen: no CAP §18 breaches detected in the supplied copy; 18+ targeting and responsible-drinking text are required before any UK campaign.'
        : 'Simulated research brief: the brand is a plausible Vendor Central UK (1P) target with no observed “Sold by Amazon” presence.',
      ukRouteRecommendation:
        'Simulated: direct-to-Amazon Vendor Central UK (1P) with DHL Express for international, Palletline for UK domestic.',
      vendorCentralStrategy:
        'Simulated: open a 1P vendor relationship, seed 2 ASINs, and run a Sponsored Brands test at a capped budget.',
      complianceFlags: isCompliance
        ? ['18+ targeting required', 'Add responsible-drinking text', 'No youth-appealing creative']
        : ['No blocking compliance flags identified (simulated).'],
      nextSteps: [
        'Confirm brand ownership and UK representation (simulated).',
        'Verify category eligibility against the ten approved categories.',
        'Prepare a vendor onboarding pack (simulated).',
      ],
    };
  }

  async generateCampaign(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const brand = (payload.brand ?? {}) as { name?: string; region?: string };
    const name = brand.name || 'Simulated Brand';
    const region = brand.region || 'the region';
    return {
      engineUsed: SIMULATION_LABEL,
      headline: `${name} — ${region} Craft`.slice(0, 50),
      subheadline: `Simulated Sponsored Brands copy for ${name}.`,
      bodyCopy: `Simulated body copy. Discover ${name} from ${region} on Amazon.co.uk. Enjoy responsibly.`,
      audioScript: `Explore ${name} from ${region}. Available on Amazon.co.uk. Enjoy responsibly.`,
      ctaLabel: 'Shop now',
      targetKeywords18Plus: [`${name.toLowerCase()} uk`, `${region.toLowerCase()} drinks`, 'premium uk delivery'],
      excludedYouthKeywords: ['kids', 'children', 'under 18'],
      videoRatingExclusions: ['Under-18 audiences', 'Family programming'],
      creativeVisualBrief25Plus: 'Simulated visual brief: 25+ adult audience, product-led, muted palette.',
    };
  }

  async aiStatus(): Promise<Record<string, unknown>> {
    return {
      geminiConfigured: false,
      aiStudioActive: false,
      openrouterConfigured: false,
      lockedCampaignEngine: 'Simulation (no provider key configured)',
      activeBuildProvider: 'simulation',
    };
  }

  async generateOutreach(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const brand = (payload.brand ?? {}) as { name?: string };
    const name = brand.name || 'Simulated Brand';
    return {
      engineUsed: SIMULATION_LABEL,
      subject: `Simulated outreach: UK distribution opportunity for ${name}`,
      emailBody: `Hello,\n\nThis is a SIMULATED outreach draft generated in Simulation mode — no live AI provider was called.\n\nWe see a credible Vendor Central UK (1P) route for ${name}.\n\nKind regards,\nMercenta Partnerships`,
      talkingPoints: [
        'Simulated: no observed “Sold by Amazon” presence (1P target).',
        'Simulated: fragmented 3P reseller pricing.',
        'Simulated: opportunity to consolidate the UK buy box.',
      ],
      amazonUkAudit: {
        buyBoxSignal: 'Simulated: no 1P buy box observed.',
        resellerLeakageRisk: 'Simulated: moderate 3P leakage.',
        listingQualityGap: 'Simulated: thin A+ content.',
        estimatedAnnual1pUpsideGbp: 'Simulated: £180,000 – £240,000',
        keyOpportunities: ['Simulated A+ content uplift', 'Simulated Brand Store', 'Simulated Vine seeding'],
      },
    };
  }

  async proxy(payload: {
    featureId: string;
    prompt: string;
  }): Promise<{ ok: boolean; model: string; keySource: string; text: string }> {
    return {
      ok: true,
      model: 'openrouter/free (simulated)',
      keySource: 'simulation',
      text: `[SIMULATED — AI Mode: Simulation] ${payload.prompt.slice(0, 240)}\n\nThis is a simulated response. No OpenRouter call was made. Flip “AI Mode” to Live in Super Admin and enter a key to use the real provider.`,
    };
  }

  async testKey(featureId: string): Promise<{ ok: boolean; verification: { message: string } }> {
    return {
      ok: true,
      verification: {
        message: `Simulated key check for ${featureId} — AI Mode is Simulation, so no OpenRouter call was made. Flip to Live to verify a key for real.`,
      },
    };
  }
}

/* ── The REAL client — the actual network call (only in Live mode) ──────────── */

export class RealFeatureAi implements FeatureAi {
  readonly mode = 'live' as const;

  async discoveryScout(
    payload: DiscoveryScoutPayload
  ): Promise<{ engineUsed: string; candidates: unknown[] }> {
    const res = await fetch(aiFeaturesUrl('discovery-scout', '/api/discovery/scout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to run unbiased AI Market Scout.');
    return {
      engineUsed: String(data.engineUsed || ''),
      candidates: Array.isArray(data.candidates) ? data.candidates : [],
    };
  }

  async discoveryLookup(payload: { query: string; countryHint?: string }): Promise<Record<string, unknown>> {
    const res = await fetch(aiFeaturesUrl('discovery-lookup', '/api/discovery/lookup'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to look up brand and distributor.');
    return data as Record<string, unknown>;
  }

  async researchBrief(payload: {
    brand: unknown;
    briefType: string;
    selectedModelId?: string;
  }): Promise<Record<string, unknown>> {
    const res = await fetch(aiFeaturesUrl('research-brief', '/api/research/brief'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to generate AI research brief.');
    return data as Record<string, unknown>;
  }

  async generateCampaign(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const res = await fetch(aiFeaturesUrl('campaign', '/api/campaigns/generate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to generate campaign.');
    return data as Record<string, unknown>;
  }

  async aiStatus(): Promise<Record<string, unknown>> {
    const res = await fetch(aiFeaturesUrl('status', '/api/ai/status'));
    return (await res.json()) as Record<string, unknown>;
  }

  async generateOutreach(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const res = await fetch(aiFeaturesUrl('outreach', '/api/outreach/generate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to draft outreach pitch.');
    return data as Record<string, unknown>;
  }

  async proxy(payload: {
    featureId: string;
    prompt: string;
    systemPrompt?: string;
  }): Promise<{ ok: boolean; model: string; keySource: string; text: string }> {
    return apiRequest(aiFeaturesUrl('proxy', '/api/ai/proxy'), { method: 'POST', body: JSON.stringify(payload) });
  }

  async testKey(
    featureId: string,
    apiKey?: string
  ): Promise<{ ok: boolean; error?: string; verification?: { message: string } }> {
    /* §Stage 0.4z Batch 4 (2026-12-10) — PORTED. On the deployed address there is no Node server, so
       the `/api` path answered the site's own HTML. It now routes to `platform-super-admin-ai-keys`,
       whose `action=test-key` makes NO provider request at all (AI stays on Simulation), and keeps
       the original literal for a local dev run. */
    const functions = supabaseFunctionsBase();
    const url = functions
      ? `${functions}/platform-super-admin-ai-keys?action=test-key&featureId=${encodeURIComponent(featureId)}`
      : `/api/super-admin/ai-keys/${encodeURIComponent(featureId)}/test`;
    return apiRequest(url, {
      method: 'POST',
      body: JSON.stringify(apiKey ? { apiKey } : {}),
    });
  }
}

/* ── The factory — the ONE place the mode is turned into a client ───────────── */

let mockSingleton: FeatureAi | null = null;
let realSingleton: FeatureAi | null = null;

/**
 * Resolve the client for the current mode. In Simulation (the default) the mock is returned and NO
 * network call can occur; only an explicit Live choice yields the real client.
 */
export function getFeatureAi(): FeatureAi {
  if (isAiLive()) {
    if (!realSingleton) realSingleton = new RealFeatureAi();
    return realSingleton;
  }
  if (!mockSingleton) mockSingleton = new MockFeatureAi();
  return mockSingleton;
}

