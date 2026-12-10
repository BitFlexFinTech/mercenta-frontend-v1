/**
 * §Integrations Phase 6 (2026-12-07) — THE AMAZON + PRINTFUL SEAM: SIMULATED BY DEFAULT.
 *
 * THE OWNER'S REQUIREMENT: the 9 Amazon SP-API and Printful paths must be built as WORKING
 * SIMULATIONS, exactly like the carrier (Amazon / Printful) mock-first paths already agreed. A real
 * provider call happens ONLY when the provider's mode POSITIVELY resolves to `live` (a connected,
 * non-sandbox credential). Every other mode — `simulation`, `available`, `unknown`, `not_registered`
 * — uses the MOCK, which makes ZERO network calls.
 *
 * THE 9 PATHS: `/api/spapi/rdt-check` · `/api/admin/spapi/aplus-status` · `/api/amazon/aplus` ·
 * `/api/amazon/marketing-packages` · `/api/amazon/vine/validate` · `/api/amazon/vine/nominate` ·
 * `/api/amazon/vine/:id/enroll` · `/api/catalog-feed` · `/api/catalog-feed/:id`.
 *
 * THE PATTERN is the same as `src/lib/ai/featureAi.ts`: ONE interface → a Mock and a Real
 * implementation → ONE factory that picks. This is FAIL-CLOSED: only `live` is live.
 */
import { defaultIntegrationMode } from '@/integrations/registry';
import { apiRequest, supabaseFunctionsBase } from '@/lib/api/platformClient';
import type {
  APlusDocumentDto,
  MarketingPackageDto,
  VineNominationDto,
} from '@/lib/api/platformClient';

/** Only a POSITIVELY-live provider is live. Everything else is the mock. */
function providerLive(providerId: 'amazon_sp_api' | 'printful'): boolean {
  return defaultIntegrationMode(providerId) === 'live';
}

/** The label every simulated Amazon/Printful answer carries. */
export const AMAZON_SIMULATION_LABEL = 'Simulated — no live Amazon/Printful call was made';

/**
 * §Stage 0.4z Batch 3 (2026-12-10) — THE PORTED AMAZON PATHS (MOCK-FIRST).
 *
 * On the DEPLOYED address there is no Node server, so an `/api/*` request answers the site's own
 * HTML page. When a functions base is configured these paths go to `platform-amazon-provider`, which
 * serves the platform's own SIMULATION and makes no Amazon call at all; a local dev run keeps the
 * original path. The literals are kept so the simulation gate can still pin every one of them.
 */
export const AMAZON_PROVIDER_FUNCTION = 'platform-amazon-provider';

function amazonProviderUrl(op: string, devPath: string): string {
  const functions = supabaseFunctionsBase();
  return functions ? `${functions}/${AMAZON_PROVIDER_FUNCTION}?op=${op}` : devPath;
}

/* ── The raw catalog shapes (mirrors `src/data/talent/catalogData.ts`) ──────────────────────── */
export interface RawCatalogProduct {
  id: number;
  main_category_id?: number;
  type: string;
  type_name: string;
  title: string;
  brand: string | null;
  model: string | null;
  image: string;
  variant_count?: number;
  currency?: string;
  description?: string;
}
export interface RawCatalogVariant {
  id: number;
  product_id: number;
  name: string;
  size: string;
  color: string;
  color_code?: string | null;
  image: string;
  price: string;
  in_stock: boolean;
  availability_regions?: Record<string, string>;
}

/* ── The seam ───────────────────────────────────────────────────────────────────────────────── */
export interface AmazonProvider {
  readonly simulated: boolean;
  rdtCheck(): Promise<{ ok: boolean; rdtPolicy: string; simulated: boolean }>;
  aplusStatus(): Promise<{
    ok: boolean;
    status: 'awaiting_credentials' | 'responded' | 'error';
    message: string;
    configured: boolean;
    httpStatus: number | null;
    marketplaceId: string;
  }>;
  vineValidate(payload: Record<string, unknown>): Promise<{ ok: boolean; check: { eligible: boolean; blockingReasons: string[] } }>;
  vineNominate(payload: Record<string, unknown>): Promise<{ ok: boolean; nomination: VineNominationDto }>;
  vineEnroll(nominationId: string, vendorCentralRefId?: string): Promise<{ ok: boolean; nomination: VineNominationDto }>;
  submitAPlus(payload: Record<string, unknown>): Promise<{
    ok: boolean;
    doc: APlusDocumentDto;
    audit: { passed: boolean; violations: string[]; warnings: string[] };
  }>;
  createMarketingPackage(payload: Record<string, unknown>): Promise<{ ok: boolean; pkg: MarketingPackageDto }>;
  catalogFeed(): Promise<{ result: RawCatalogProduct[] }>;
  catalogVariants(productId: string): Promise<{ result: { variants: RawCatalogVariant[] } }>;
}

/* ── The MOCK provider — realistic, deterministic, ZERO network ─────────────────────────────── */

const MOCK_CATALOG: RawCatalogProduct[] = [
  { id: 71, type: 'T-SHIRT', type_name: 'Unisex Staple T-Shirt', title: 'Unisex Staple T-Shirt | UK Apparel Hub', brand: 'Studio', model: 'STAPLE-TEE', image: 'https://files.cdn.printful.com/mockup.svg', variant_count: 12, currency: 'USD', description: 'UK-fulfilled production blank ready for Amazon UK Vendor Central custom branding.' },
  { id: 19, type: 'MUG', type_name: 'White Glossy Mug', title: 'White Glossy Mug | UK Drinkware Hub', brand: 'Studio', model: 'GLOSSY-MUG', image: 'https://files.cdn.printful.com/mockup.svg', variant_count: 4, currency: 'USD', description: 'UK-fulfilled ceramic mug blank for custom branding.' },
  { id: 1, type: 'POSTER', type_name: 'Enhanced Matte Paper Poster', title: 'Enhanced Matte Poster | UK Art Foundry', brand: 'Studio', model: 'MATTE-POSTER', image: 'https://files.cdn.printful.com/mockup.svg', variant_count: 6, currency: 'USD', description: 'Archival UK-printed poster blank for collector editions.' },
];

function mockVariantsFor(productId: string): RawCatalogVariant[] {
  const pid = Number(productId) || 71;
  const isApparel = pid === 71;
  const sizes = isApparel ? ['S', 'M', 'L', 'XL', '2XL'] : ['One size'];
  const colors = [
    { name: 'Black', code: '#141416' },
    { name: 'White', code: '#F4F4F5' },
    { name: 'Crimson', code: '#FF6A00' },
  ];
  const out: RawCatalogVariant[] = [];
  let id = pid * 1000;
  for (const c of colors) {
    for (const s of sizes) {
      out.push({
        id: id++,
        product_id: pid,
        name: `${c.name} / ${s}`,
        size: s,
        color: c.name,
        color_code: c.code,
        image: 'https://files.cdn.printful.com/mockup.svg',
        price: String(isApparel ? '15.00' : '9.50'),
        in_stock: true,
        availability_regions: { UK: 'in stock', US: 'in stock' },
      });
    }
  }
  return out;
}

export class MockAmazonProvider implements AmazonProvider {
  readonly simulated = true;

  async rdtCheck(): Promise<{ ok: boolean; rdtPolicy: string; simulated: boolean }> {
    return {
      ok: true,
      rdtPolicy:
        'Restricted Role — Server-Only Memory; Redacted on Partner APIs; Auto-Purged <= 30d Post-Delivery (SIMULATED)',
      simulated: true,
    };
  }

  async aplusStatus(): Promise<{
    ok: boolean;
    status: 'awaiting_credentials' | 'responded' | 'error';
    message: string;
    configured: boolean;
    httpStatus: number | null;
    marketplaceId: string;
  }> {
    return {
      ok: true,
      status: 'awaiting_credentials',
      message: 'Simulated — awaiting live Amazon SP-API credentials (no real call was made).',
      configured: false,
      httpStatus: null,
      marketplaceId: 'A1F83G8C2ARO7P',
    };
  }

  async vineValidate(
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; check: { eligible: boolean; blockingReasons: string[] } }> {
    const reviewCount = Number(payload.reviewCount ?? 0);
    const inStockUnits = Number(payload.inStockUnits ?? 0);
    const blockingReasons: string[] = [];
    if (reviewCount >= 30) blockingReasons.push('Simulated: the ASIN already has 30+ reviews.');
    if (inStockUnits < 5) blockingReasons.push('Simulated: fewer than 5 in-stock units.');
    if (payload.isAdultProduct) blockingReasons.push('Simulated: adult products are not Vine-eligible.');
    if (payload.isDigitalOrSoftware) blockingReasons.push('Simulated: digital/software products are not Vine-eligible.');
    if (payload.isBulkyFurniture) blockingReasons.push('Simulated: bulky furniture is not Vine-eligible.');
    return { ok: true, check: { eligible: blockingReasons.length === 0, blockingReasons } };
  }

  async vineNominate(payload: Record<string, unknown>): Promise<{ ok: boolean; nomination: VineNominationDto }> {
    return {
      ok: true,
      nomination: {
        id: `vine-sim-${Date.now()}`,
        brandId: String(payload.brandId ?? 'simulated-brand'),
        brandName: String(payload.brandName ?? 'Simulated Brand'),
        vertical: 'core',
        asin: String(payload.asin ?? 'B0SIMULATED'),
        productTitle: String(payload.productTitle ?? 'Simulated ASIN'),
        reviewCount: Number(payload.reviewCount ?? 0),
        inStockUnits: Number(payload.inStockUnits ?? 0),
        browseNode: String(payload.browseNode ?? 'UK Retail Node'),
        tierRequested: (payload.tierRequested as VineNominationDto['tierRequested']) ?? 'free_2_units',
        eligible: true,
        blockingReasons: [],
        status: 'nominated_for_vor',
        updatedAt: new Date().toISOString(),
      },
    };
  }

  async vineEnroll(
    nominationId: string,
    vendorCentralRefId?: string
  ): Promise<{ ok: boolean; nomination: VineNominationDto }> {
    return {
      ok: true,
      nomination: {
        id: nominationId,
        brandId: 'simulated-brand',
        brandName: 'Simulated Brand',
        vertical: 'core',
        asin: 'B0SIMULATED',
        productTitle: 'Simulated ASIN',
        reviewCount: 0,
        inStockUnits: 10,
        browseNode: 'UK Retail Node',
        tierRequested: 'free_2_units',
        eligible: true,
        blockingReasons: [],
        status: 'enrolled_in_vendor_central',
        vendorCentralRefId: vendorCentralRefId ?? 'SIM-VOR-REF',
        updatedAt: new Date().toISOString(),
      },
    };
  }

  async submitAPlus(payload: Record<string, unknown>): Promise<{
    ok: boolean;
    doc: APlusDocumentDto;
    audit: { passed: boolean; violations: string[]; warnings: string[] };
  }> {
    const saveAsDraft = payload.saveAsDraft === true;
    return {
      ok: true,
      doc: {
        id: `apdoc-sim-${Date.now()}`,
        brandId: String(payload.brandId ?? 'simulated-brand'),
        brandName: 'Simulated Brand',
        vertical: 'core',
        title: String(payload.title ?? 'Simulated A+ Content'),
        targetAsins: Array.isArray(payload.targetAsins) ? (payload.targetAsins as string[]) : ['B0SIMULATED'],
        headline: String(payload.headline ?? 'Simulated headline'),
        bodySections: Array.isArray(payload.bodySections) ? (payload.bodySections as string[]) : [],
        containsSyntheticPeopleAi: Boolean(payload.containsSyntheticPeopleAi),
        submissionPath: 'managed_review',
        status: saveAsDraft ? 'draft' : 'submitted_sp_api',
        tosPassed: true,
        tosViolations: [],
        tosWarnings: ['Simulated: content passed the Amazon UK A+ Terms pre-screen.'],
        updatedAt: new Date().toISOString(),
      },
      audit: { passed: true, violations: [], warnings: ['Simulated A+ pre-screen — no live Amazon call was made.'] },
    };
  }

  async createMarketingPackage(payload: Record<string, unknown>): Promise<{ ok: boolean; pkg: MarketingPackageDto }> {
    const proposedBudgetGbp = Number(payload.proposedBudgetGbp ?? 2500);
    return {
      ok: true,
      pkg: {
        id: `vssm-sim-${Date.now()}`,
        brandId: String(payload.brandId ?? 'simulated-brand'),
        brandName: 'Simulated Brand',
        vertical: 'core',
        packageType: (payload.packageType as MarketingPackageDto['packageType']) ?? 'storefront_spotlight',
        title: String(payload.title ?? 'Simulated Marketing Package'),
        fundingModel: (payload.fundingModel as MarketingPackageDto['fundingModel']) ?? 'Vendor-Funded (VSS-M)',
        coOpCapGbp: Number(payload.coOpCapGbp ?? Math.max(2500, proposedBudgetGbp)),
        proposedBudgetGbp,
        status: 'proposed',
        vssMTermsAccepted: payload.vssMTermsAccepted === true,
        impressions: 0,
        clicks: 0,
        attributedSalesGbp: 0,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  async catalogFeed(): Promise<{ result: RawCatalogProduct[] }> {
    return { result: MOCK_CATALOG };
  }

  async catalogVariants(productId: string): Promise<{ result: { variants: RawCatalogVariant[] } }> {
    return { result: { variants: mockVariantsFor(productId) } };
  }
}

/* ── The REAL provider — the actual network call (only when the provider is LIVE) ────────────── */

export class RealAmazonProvider implements AmazonProvider {
  readonly simulated = false;

  async rdtCheck(): Promise<{ ok: boolean; rdtPolicy: string; simulated: boolean }> {
    return apiRequest(amazonProviderUrl('rdt-check', '/api/spapi/rdt-check'), { method: 'POST', body: JSON.stringify({}) });
  }

  async aplusStatus(): Promise<{
    ok: boolean;
    status: 'awaiting_credentials' | 'responded' | 'error';
    message: string;
    configured: boolean;
    httpStatus: number | null;
    marketplaceId: string;
  }> {
    return apiRequest(amazonProviderUrl('aplus-status', '/api/admin/spapi/aplus-status'), { method: 'GET' });
  }

  async vineValidate(
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; check: { eligible: boolean; blockingReasons: string[] } }> {
    return apiRequest(amazonProviderUrl('vine-validate', '/api/amazon/vine/validate'), { method: 'POST', body: JSON.stringify(payload) });
  }

  async vineNominate(payload: Record<string, unknown>): Promise<{ ok: boolean; nomination: VineNominationDto }> {
    return apiRequest(amazonProviderUrl('vine-nominate', '/api/amazon/vine/nominate'), { method: 'POST', body: JSON.stringify(payload) });
  }

  async vineEnroll(
    nominationId: string,
    vendorCentralRefId?: string
  ): Promise<{ ok: boolean; nomination: VineNominationDto }> {
    const functions = supabaseFunctionsBase();
    const url = functions
      ? `${functions}/${AMAZON_PROVIDER_FUNCTION}?op=vine-enroll&nominationId=${encodeURIComponent(nominationId)}`
      : `/api/amazon/vine/${encodeURIComponent(nominationId)}/enroll`;
    return apiRequest(url, {
      method: 'PATCH',
      body: JSON.stringify({ vendorCentralRefId }),
    });
  }

  async submitAPlus(payload: Record<string, unknown>): Promise<{
    ok: boolean;
    doc: APlusDocumentDto;
    audit: { passed: boolean; violations: string[]; warnings: string[] };
  }> {
    return apiRequest(amazonProviderUrl('aplus', '/api/amazon/aplus'), { method: 'POST', body: JSON.stringify(payload) });
  }

  async createMarketingPackage(payload: Record<string, unknown>): Promise<{ ok: boolean; pkg: MarketingPackageDto }> {
    return apiRequest(amazonProviderUrl('marketing-packages', '/api/amazon/marketing-packages'), { method: 'POST', body: JSON.stringify(payload) });
  }

  async catalogFeed(): Promise<{ result: RawCatalogProduct[] }> {
    /* §Stage 0.4z Batch 2 (2026-12-10) — PORTED. On the deployed address the `/api` path has no
       server, so it is routed to `platform-catalog-feed` (mock-first: the function serves the
       platform's own simulated catalogue and makes NO Printful call). The literal is kept as the
       dev fallback. */
    const functions = supabaseFunctionsBase();
    const res = await fetch(functions ? `${functions}/platform-catalog-feed` : '/api/catalog-feed');
    return (await res.json()) as { result: RawCatalogProduct[] };
  }

  async catalogVariants(productId: string): Promise<{ result: { variants: RawCatalogVariant[] } }> {
    const functions = supabaseFunctionsBase();
    const res = await fetch(
      functions
        ? `${functions}/platform-catalog-feed?productId=${encodeURIComponent(productId)}`
        : `/api/catalog-feed/${encodeURIComponent(productId)}`
    );
    return (await res.json()) as { result: { variants: RawCatalogVariant[] } };
  }
}

/* ── The factory — the ONE place a provider mode is turned into a client ─────────────────────── */

let mockAmazon: AmazonProvider | null = null;
let realAmazon: AmazonProvider | null = null;

/**
 * Resolve the provider for the current mode. The MOCK is returned unless the provider POSITIVELY
 * resolves to `live` (a connected, non-sandbox credential) — fail-closed, exactly like the rest of
 * the platform: an `available`/`unknown`/`simulation` provider is NEVER treated as live.
 */
export function getAmazonProvider(): AmazonProvider {
  if (providerLive('amazon_sp_api')) {
    if (!realAmazon) realAmazon = new RealAmazonProvider();
    return realAmazon;
  }
  if (!mockAmazon) mockAmazon = new MockAmazonProvider();
  return mockAmazon;
}

/**
 * The Printful catalog paths resolve against the PRINTFUL provider's mode, so the two families can
 * activate independently. Still fail-closed: only `live` is live.
 */
export function getPrintfulCatalogProvider(): AmazonProvider {
  if (providerLive('printful')) {
    if (!realAmazon) realAmazon = new RealAmazonProvider();
    return realAmazon;
  }
  if (!mockAmazon) mockAmazon = new MockAmazonProvider();
  return mockAmazon;
}

