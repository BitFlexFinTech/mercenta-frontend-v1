import { isDemoEnvironment } from '@/config/environment';
/** §R39 — the functions base comes from the ONE address→project owner, not a raw Supabase env name. */
import { functionsBaseForHost } from '@/config/supabaseProjects';
import { readPersistedSession } from '@/lib/runtime/sessionPersistence';
import type { OperatingVertical } from '@/data/verticalData';
import type { AgencyTeamRole } from '@/lib/auth/rbac';
import type { SessionRole } from '@/types';
import { apiUrl } from './apiBase';

export type FulfillmentTrackDto = 'direct_shipment' | 'local_storage_weprep';

export interface CollectionAddressDto {
  id: string;
  brandId: string;
  label: string;
  company: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postcode: string;
  countryCode: string;
  isDefault: boolean;
}

export interface UnifiedTenantDto {
  id: string;
  name: string;
  vertical: OperatingVertical;
  country: string;
  category: string;
  vendorCode: string;
  commercialModel: 'model_a_commission' | 'model_b_buy_resell';
  fulfillmentTrack: FulfillmentTrackDto;
  complianceStatus: 'cleared' | 'in_review' | 'blocked';
  fulfilmentPathway: string;
  ownedAsins: string[];
  monthlyWholesaleGbp: number;
  payoutYtdGbp: number;
  internalMarginPct?: number;
  accountManager: string;
  portalEmail: string;
  collectionAddresses: CollectionAddressDto[];
}

export interface CrmNoteDto {
  id: string;
  brandId: string;
  author: string;
  type: 'note' | 'call' | 'task';
  body: string;
  completed?: boolean;
  createdAt: string;
}

export interface SocialPostDto {
  id: string;
  title: string;
  vertical: OperatingVertical | 'all';
  brandId?: string;
  brandName?: string;
  network: 'instagram' | 'linkedin' | 'x' | 'tiktok';
  copy: string;
  scheduledFor: string;
  status: 'scheduled' | 'published' | 'draft';
  impressionsEstimate: number;
}

export interface EmailCampaignDto {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  segment: 'all_partners' | 'core' | 'bws' | 'talent_commerce' | 'prospects';
  vertical: OperatingVertical | 'all';
  heroTitle: string;
  bodyText: string;
  ctaLabel: string;
  status: 'sent' | 'scheduled' | 'draft';
  recipientsCount: number;
  openRatePct: number;
  clickRatePct: number;
  sentOrScheduledAt: string;
}

export interface UnifiedOnboardingDto {
  id: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  country: string;
  stage: 'applied' | 'commercial_review' | 'compliance_gate' | 'catalog_ready' | 'live';
  regulatoryCheck: string;
  assignedLead: string;
  updatedAt: string;
}

export interface UnifiedCaseMessageDto {
  id: string;
  senderType: 'partner' | 'mercenta_ops';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface UnifiedCaseDto {
  id: string;
  caseRef: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  category: string;
  subject: string;
  status: 'open' | 'in_progress' | 'escalated' | 'resolved';
  priority: 'high' | 'medium' | 'low';
  relatedPoNumber?: string;
  slaDeadline: string;
  updatedAt: string;
  messages: UnifiedCaseMessageDto[];
}

export interface UnifiedChatMessageDto {
  id: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  senderType: 'partner' | 'mercenta_ops';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface UnifiedPoDto {
  id: string;
  poNumber: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  vendorCode: string;
  asin: string;
  sku: string;
  productTitle: string;
  amazonFcCode: string;
  unitsRequested: number;
  /** §P11(a) — the PO's net value (what the goods are worth). NOT a payout. */
  poValue: number;
  partnerPayoutValueGbp: number;
  internalResaleValueGbp?: number;
  deliveryWindowEnd: string;
  fulfilmentPathway: string;
  status: 'awaiting_confirmation' | 'acknowledged' | 'rejected' | 'asn_queued' | 'dispatched' | 'received_fc';
}

export interface UnifiedCampaignDto {
  id: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  name: string;
  channel: string;
  adFormat: string;
  headline: string;
  asin: string;
  monthlyBudgetGbp: number;
  spendGbp: number;
  attributedSalesGbp: number;
  acosPct: number;
  status: 'active' | 'awaiting_approval' | 'paused' | 'draft';
  policyGateLabel: string;
  compliancePassed: boolean;
}

export interface UnifiedPayoutDto {
  id: string;
  statementRef: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  period: string;
  grossPoSalesGbp: number;
  deductionsOrFeeGbp: number;
  netPartnerPayoutGbp: number;
  internalGrossSpreadGbp?: number;
  status: 'eligible' | 'submitted' | 'settled';
  payoutDate: string;
}

export interface BrandCommercialSettingsDto {
  serviceMode: 'managed' | 'self_service';
  brandRegistryStatus: 'verified' | 'pending';
  modules: {
    vineEnabled: boolean;
    aPlusEnabled: boolean;
    marketingPackagesEnabled: boolean;
  };
}

export type AgencyLogoVariant =
  | 'caa'
  | 'wme'
  | 'uta'
  | 'wasserman'
  | 'ymu'
  | 'night'
  | 'rocnation'
  | 'hybe'
  | 'intertalent'
  | 'studio71'
  | 'webedia'
  | 'mavin'
  | 'temple'
  | 'spaceship'
  | 'plugged'
  | 'rising88'
  | 'sment'
  | 'yrf'
  | 'custom';

export interface AgencyTeamMemberDto {
  id: string;
  agencyId: string;
  fullName: string;
  email: string;
  teamRole: AgencyTeamRole;
  department: string;
  status: 'active' | 'invited' | 'suspended';
  createdAt: string;
}

export interface AgencyTalentDto {
  id: string;
  agencyId: string;
  name: string;
  vertical: 'Film & TV' | 'Sports' | 'Digital Creators' | 'Music' | 'Podcasts & Media';
  primaryMarket: string;
  roleSummary: string;
  portraitUrl: string;
  primaryBrandId: string;
  brandNames: string[];
  ownedAsins: string[];
  portalAccessStatus: 'active' | 'invited' | 'unprovisioned' | 'revoked';
  invitedBy: string;
  portalEnabledAt?: string;
  ukOpportunitySummary: string;
  ukOpportunityType: string;
}

export interface TalentAgencyDto {
  id: string;
  name: string;
  shortCode: string;
  region: 'North America' | 'United Kingdom & Europe' | 'Africa' | 'Asia-Pacific' | 'Global';
  headquarters: string;
  logoVariant: AgencyLogoVariant;
  customLogoUrl?: string;
  accentHex: string;
  onboardingStatus: 'active' | 'pending_review' | 'suspended';
  specialties: string[];
  leadContactName: string;
  leadContactEmail: string;
  authorizedSignatory: string;
  teamMembers: AgencyTeamMemberDto[];
  talents: AgencyTalentDto[];
}

export interface ConceptRevisionDto {
  id: string;
  version: number;
  authorRole: 'agency' | 'talent';
  authorName: string;
  authorTeamRole?: string;
  action: 'submitted' | 'changes_requested' | 'resubmitted' | 'approved' | 'rejected';
  targetArea: string;
  comment: string;
  createdAt: string;
}

export interface MerchConceptDto {
  id: string;
  agencyId: string;
  talentId: string;
  talentName: string;
  brandId: string;
  brandName: string;
  collectionName: string;
  title: string;
  category: string;
  asin: string;
  sku: string;
  rrpGbp: number;
  materialSpec: string;
  colorway: string;
  imageUrl: string;
  status: 'Draft' | 'Pending Review' | 'Changes Requested' | 'Approved' | 'Rejected';
  version: number;
  updatedAt: string;
  revisions: ConceptRevisionDto[];
}

export interface AmazonStoreProductCardDto {
  id: string;
  asin: string;
  title: string;
  priceGbp: number;
  rating: number;
  reviewCount: number;
  primeEligible: boolean;
  imageUrl: string;
  badgeText?: string;
  material: string;
  dispatchHub: string;
  categoryPage: string;
}

export interface AmazonAPlusModuleDto {
  id: string;
  type: 'HeaderText' | 'StandardThreeUp' | 'InteractiveHotspots' | 'ComparisonChart' | 'BrandStory';
  heading: string;
  subhead: string;
  bodyCopy: string;
  imageUrl: string;
  features?: Array<{ title: string; detail: string; spec: string }>;
  hotspots?: Array<{ id: string; xPct: number; yPct: number; label: string; detail: string }>;
}

export interface AmazonUkStoreDto {
  brandId: string;
  agencyId: string;
  talentId: string;
  talentName: string;
  storeName: string;
  amazonUkSlug: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  talentPortraitUrl?: string;
  brandLogoUrl?: string;
  brandPrimaryHex?: string;
  brandAccentHex?: string;
  brandMonogram?: string;
  brandWordmark?: string;
  talentSignatureText?: string;
  signatureImageUrl?: string;
  brandStoryBgUrl: string;
  brandStoryQuote: string;
  navPages: string[];
  followersCount: number;
  approvalStatus: 'Live on Amazon UK' | 'Pending Talent Review' | 'Draft';
  products: AmazonStoreProductCardDto[];
  aPlusModules: AmazonAPlusModuleDto[];
}

export interface VineNominationDto {
  id: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  asin: string;
  productTitle: string;
  reviewCount: number;
  inStockUnits: number;
  browseNode: string;
  tierRequested: 'free_2_units' | 'mid_10_units' | 'top_30_units';
  eligible: boolean;
  blockingReasons: string[];
  status: 'eligible_draft' | 'nominated_for_vor' | 'enrolled_in_vendor_central' | 'completed';
  vendorCentralRefId?: string;
  updatedAt: string;
}

export interface APlusDocumentDto {
  id: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  title: string;
  targetAsins: string[];
  headline: string;
  bodySections: string[];
  containsSyntheticPeopleAi: boolean;
  submissionPath: 'sp_api_direct' | 'managed_review';
  status: 'draft' | 'tos_blocked' | 'submitted_sp_api' | 'approved' | 'rejected';
  tosPassed: boolean;
  tosViolations: string[];
  tosWarnings: string[];
  updatedAt: string;
}

export interface MarketingPackageDto {
  id: string;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  packageType: 'lightning_deal' | 'best_deal' | 'voucher_promo' | 'storefront_spotlight' | 'avs_co_op';
  title: string;
  fundingModel: 'Vendor-Funded (VSS-M)' | 'Co-Op Accrual' | 'AVS Fixed Fee';
  coOpCapGbp: number;
  proposedBudgetGbp: number;
  status: 'active' | 'proposed' | 'paused' | 'completed';
  vssMTermsAccepted: boolean;
  impressions: number;
  clicks: number;
  attributedSalesGbp: number;
  updatedAt: string;
}

export interface AmazonGrowthResponse {
  ok: boolean;
  brandId: string;
  brandName: string;
  vertical: OperatingVertical;
  ownedAsins: string[];
  commercialSettings: BrandCommercialSettingsDto;
  vineNominations: VineNominationDto[];
  aPlusDocs: APlusDocumentDto[];
  marketingPackages: MarketingPackageDto[];
}

export interface AdminOverviewResponse {
  tenants: UnifiedTenantDto[];
  onboarding: UnifiedOnboardingDto[];
  cases: UnifiedCaseDto[];
  liveMessages: UnifiedChatMessageDto[];
  purchaseOrders: UnifiedPoDto[];
  campaigns: UnifiedCampaignDto[];
  payouts: UnifiedPayoutDto[];
  crmNotes?: CrmNoteDto[];
  commercialSettings?: Record<string, BrandCommercialSettingsDto>;
  agencies?: TalentAgencyDto[];
}

export interface PartnerSummaryResponse {
  tenant: Omit<UnifiedTenantDto, 'internalMarginPct' | 'commercialModel'>;
  commercialSettings?: BrandCommercialSettingsDto;
  agency?: Pick<
    TalentAgencyDto,
    'id' | 'name' | 'shortCode' | 'region' | 'headquarters' | 'logoVariant' | 'customLogoUrl' | 'accentHex' | 'leadContactName'
  >;
  talent?: AgencyTalentDto;
  amazonStore?: AmazonUkStoreDto;
  concepts?: MerchConceptDto[];
  purchaseOrders: Omit<UnifiedPoDto, 'internalResaleValueGbp'>[];
  payouts: Omit<UnifiedPayoutDto, 'internalGrossSpreadGbp'>[];
  campaigns: UnifiedCampaignDto[];
  cases: UnifiedCaseDto[];
  liveMessages: UnifiedChatMessageDto[];
}

export interface SpapiGovernanceResponse {
  vault: {
    keyVersion: number;
    algorithm: string;
    lastRotatedAt: string;
    transportSecurity: string;
    records: {
      provider: string;
      keyVersion: number;
      maskedHint: string;
      updatedAt: string;
    }[];
  };
  staffAccess: {
    id: string;
    name: string;
    email: string;
    role: string;
    verticalScope: string;
    active: boolean;
    permissionTier: 'full' | 'view_only';
    lastReviewedAt: string;
    offboardedAt?: string;
    revokedWithin24h?: boolean;
  }[];
  securityIncidents: {
    id: string;
    title: string;
    severity: 'critical' | 'high' | 'medium';
    detectedAt: string;
    notifiedAmazonAt: string | null;
    notificationTarget: 'security@amazon.com';
    within24hSla: boolean;
    status: 'resolved' | 'drill_completed' | 'open';
    summary: string;
  }[];
  vulnerabilities: {
    id: string;
    title: string;
    severity: 'critical' | 'high' | 'medium';
    slaDays: 7 | 30 | 90;
    discoveredAt: string;
    remediatedAt: string | null;
    status: 'remediated' | 'in_progress';
    component: string;
  }[];
  directFulfillmentPiiBuffer: {
    id: string;
    orderRef: string;
    brandId: string;
    asin: string;
    deliveredAt: string;
    piiExpiresAt: string;
    recipientMasked: string;
    postcodeMasked: string;
    redacted: boolean;
    purgedAt?: string;
  }[];
  auditLog: {
    id: string;
    seq: number;
    createdAt: string;
    actorId: string;
    actorTier: string;
    vertical: string;
    brandId?: string;
    action: string;
    entityId: string;
    reason: string;
    prevHash: string;
    entryHash: string;
  }[];
  asinOwnership: {
    brandId: string;
    brandName: string;
    vertical: OperatingVertical;
    vendorCode: string;
    asins: string[];
  }[];
}

// Memory-only bearer token custody — never persisted to localStorage or sessionStorage.
let activeBearerToken: string | null = null;
let pendingSessionPromise: Promise<string | null> | null = null;

export function clearServerBearerToken(): void {
  activeBearerToken = null;
  pendingSessionPromise = null;
}

export interface SessionAuthResult {
  ok: boolean;
  token?: string;
  error?: string;
  session?: {
    sub: string;
    role: SessionRole;
    tier: string;
    operatingVertical: OperatingVertical;
    tenantId?: string;
    agencyId?: string;
    teamRole?: AgencyTeamRole;
    talentId?: string;
  };
}

export async function establishServerSessionWithResult(
  role: SessionRole,
  operatingVertical: OperatingVertical,
  tenantId?: string,
  agencyOptions?: { agencyId?: string; teamRole?: AgencyTeamRole }
): Promise<SessionAuthResult> {
  try {
    /* §Stage 0.3g — served by Supabase when configured (the static host runs no server). */
    const functions = supabaseFunctionsBase();
    /* §A1 (2026-12-12) — SEND THE SIGNED-IN ACCOUNT'S TOKEN. This call used to carry NO credential at
       all, so `platform-auth-session` could only trust the role it was handed — and anyone at all could
       mint a Super Admin session (proved read-only on 2026-12-12). The Supabase access token is now
       sent, and the function verifies it against Supabase Auth and DERIVES the role from the account
       itself. The same pattern as `src/lib/catalog/csvImport.ts` and
       `src/lib/integrations/connectClient.ts`. Fail-closed: with no session, no token is sent and the
       function refuses honestly (it never falls back to the anon key for identity). */
    let accessToken: string | null = null;
    try {
      const mod = await import('@/lib/supabase');
      accessToken = (await mod.supabase?.auth.getSession())?.data.session?.access_token ?? null;
    } catch {
      accessToken = null;
    }
    const res = await fetch(functions ? `${functions}/platform-auth-session` : '/api/auth/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        role,
        operatingVertical,
        ...(tenantId ? { tenantId } : {}),
        ...(agencyOptions?.agencyId ? { agencyId: agencyOptions.agencyId } : {}),
        ...(agencyOptions?.teamRole ? { teamRole: agencyOptions.teamRole } : {}),
      }),
    });
    const data = (await res.json()) as {
      token?: string;
      error?: string;
      session?: SessionAuthResult['session'];
    };
    if (!res.ok) {
      return { ok: false, error: data.error || `HTTP ${res.status}` };
    }
    if (data.token) {
      activeBearerToken = data.token;
      return { ok: true, token: data.token, session: data.session };
    }
    return { ok: false, error: 'SESSION_TOKEN_MISSING' };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function establishServerSession(
  role: SessionRole,
  operatingVertical: OperatingVertical,
  tenantId?: string,
  agencyOptions?: { agencyId?: string; teamRole?: AgencyTeamRole }
): Promise<string | null> {
  const result = await establishServerSessionWithResult(role, operatingVertical, tenantId, agencyOptions);
  return result.ok ? result.token ?? null : null;
}

/** §Stage 0.4w — the base for proxying a Printful CDN image so it is canvas-safe (a same-origin,
 *  CORS-enabled copy), or null when Supabase is not configured — the caller then keeps the legacy
 *  `/api/cdn-img…` path, which the compositor already falls back from. */
export function cdnImageProxyBase(): string | null {
  const functions = supabaseFunctionsBase();
  return functions ? `${functions}/platform-cdn-img?path=` : null;
}

export async function logoutServerSession(): Promise<void> {
  const token = activeBearerToken;
  clearServerBearerToken();
  /* §Stage 0.4w — served by Supabase when configured (the same function that mints sessions). */
  const functions = supabaseFunctionsBase();
  try {
    await fetch(functions ? `${functions}/platform-auth-session?action=logout` : '/api/auth/logout', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch {
    // non-fatal
  }
}

async function ensureBearerToken(): Promise<string | null> {
  if (activeBearerToken) return activeBearerToken;
  if (pendingSessionPromise) return pendingSessionPromise;

  const persisted = readPersistedSession();
  if (!persisted) return null;

  pendingSessionPromise = establishServerSession(
    persisted.role,
    persisted.operatingVertical ?? 'core',
    persisted.talentId ?? persisted.tenantId,
    persisted.agencyId ? { agencyId: persisted.agencyId, teamRole: persisted.teamRole } : undefined
  ).finally(() => {
    pendingSessionPromise = null;
  });
  return pendingSessionPromise;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await ensureBearerToken();
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response = await fetch(apiUrl(path), { ...init, headers });

  // If server restarted (ephemeral session secret changed), re-issue once cleanly from persisted context
  if (response.status === 401) {
    clearServerBearerToken();
    const reissued = await ensureBearerToken();
    if (reissued) {
      headers.set('Authorization', `Bearer ${reissued}`);
      response = await fetch(apiUrl(path), { ...init, headers });
    }
  }

  if (!response.ok) {
    let errText = `HTTP ${response.status}`;
    const errorIsJson = (response.headers.get('content-type') || '').includes('application/json');
    if (errorIsJson) {
      try {
        const payload = (await response.json()) as { error?: string };
        if (payload?.error) errText = payload.error;
      } catch {
        // keep HTTP code
      }
    }
    throw new Error(errText);
  }

  /**
   * §Stage 0 — FAIL CLOSED ON A NON-JSON REPLY.
   *
   * On the static host an `/api/*` call answers with the site's HTML page (HTTP
   * 200), so `response.json()` threw "Unexpected token '<'" and crashed the whole
   * screen. Check the reply TYPE first and raise an HONEST, typed failure instead:
   * the screen then shows its normal error/empty state. The base for these calls is
   * owned by `./apiBase` (one switch, not per-screen edits).
   */
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `API_UNAVAILABLE — "${path}" returned a non-JSON reply on this host, so the platform ` +
        `back-end is not reachable here (§Stage 0 routes these calls to Supabase).`
    );
  }

  return (await response.json()) as T;
}

/* ── ADMIN API ─────────────────────────────────────────────────────────────── */

/**
 * §Stage 0.3b — `${VITE_SUPABASE_URL}/functions/v1`, or null when Supabase is not
 * configured. The platform's admin data is Mercenta-ops data the browser's publishable
 * key may NOT read directly (the `platform_admin_state` table has RLS with no blanket
 * allow-all — VERIFIED: 0 rows for the browser key), so the overview is read
 * SERVER-SIDE by the `platform-admin-overview` Edge Function (service key) and returned
 * to the client. This is the "Supabase Functions host the server-side calls" §Stage 0 path.
 */
export function supabaseFunctionsBase(): string | null {
  /* §R39 (2026-12-13) — THE ADDRESS DECIDES, THE SAME WAY EVERYWHERE. This was DEMO-ONLY (§Stage 0.3j):
     it returned null unless the address was demo, because demo and app shared ONE database and the
     functions served demo fixtures. §R38 gave `app` its OWN Supabase project, so that premise is FALSE —
     the functions are per-project now — and the demo-only gate had become a DEFECT: on `app` the base was
     null, so R8-M1's onboarding save and R8-M3's image upload failed closed. The base now comes from the
     ONE address→project owner (`src/config/supabaseProjects.ts → functionsBaseForHost`), exactly as
     `src/lib/supabase.ts` takes its credentials: demo → the demo project's functions, app → its OWN, and
     a MISSING project still fails closed (null) — it never borrows the demo project. */
  return functionsBaseForHost();
}

export function fetchAdminOverview(vertical: 'all' | OperatingVertical = 'all'): Promise<AdminOverviewResponse> {
  /* §Stage 0.3b — Supabase serves the overview when configured (the static host runs no
     server, so `/api/*` returns the site's HTML and used to crash the screen); the local
     server path is kept for a dev run with no Supabase credentials. */
  const qs = `?vertical=${encodeURIComponent(vertical)}`;
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest<AdminOverviewResponse>(`${functions}/platform-admin-overview${qs}`)
    : apiRequest<AdminOverviewResponse>(`/api/admin/overview${qs}`);
}

export function replyAdminCase(caseId: string, body: string, senderName?: string): Promise<{ ok: boolean; item: UnifiedCaseDto }> {
  /* §Stage 0.4b — served by Supabase when configured (writes the reply + its audit row). */
  const functions = supabaseFunctionsBase();
  const payload = JSON.stringify({ body, senderName });
  return functions
    ? apiRequest(`${functions}/platform-admin-cases?caseId=${encodeURIComponent(caseId)}`, {
        method: 'POST',
        body: payload,
      })
    : apiRequest(`/api/admin/cases/${encodeURIComponent(caseId)}/reply`, { method: 'POST', body: payload });
}

export function updateAdminCaseStatus(caseId: string, status: UnifiedCaseDto['status']): Promise<{ ok: boolean; item: UnifiedCaseDto }> {
  /* §Stage 0.4b — served by Supabase when configured (four allowed statuses + its audit row). */
  const functions = supabaseFunctionsBase();
  const payload = JSON.stringify({ status });
  return functions
    ? apiRequest(`${functions}/platform-admin-cases?caseId=${encodeURIComponent(caseId)}`, {
        method: 'PATCH',
        body: payload,
      })
    : apiRequest(`/api/admin/cases/${encodeURIComponent(caseId)}/status`, { method: 'PATCH', body: payload });
}

export function sendAdminMessage(brandId: string, body: string): Promise<{ ok: boolean; message: UnifiedChatMessageDto }> {
  /* §Stage 0.4c — served by Supabase when configured (writes the message + its audit row). */
  const functions = supabaseFunctionsBase();
  const payload = JSON.stringify({ brandId, body });
  return functions
    ? apiRequest(`${functions}/platform-admin-messaging`, { method: 'POST', body: payload })
    : apiRequest('/api/admin/messages', { method: 'POST', body: payload });
}

export function advanceOnboardingStage(
  id: string,
  stage: UnifiedOnboardingDto['stage']
): Promise<{ ok: boolean; item: UnifiedOnboardingDto }> {
  /* §Stage 0.4c — served by Supabase when configured (five allowed stages + its audit row). */
  const functions = supabaseFunctionsBase();
  const payload = JSON.stringify({ stage });
  return functions
    ? apiRequest(`${functions}/platform-admin-messaging?op=onboarding&id=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: payload,
      })
    : apiRequest(`/api/admin/onboarding/${encodeURIComponent(id)}/stage`, { method: 'PATCH', body: payload });
}

export function updateAdminPoStatus(
  poId: string,
  status: UnifiedPoDto['status']
): Promise<{ ok: boolean; po: UnifiedPoDto }> {
  /* §Stage 0.4d — served by Supabase when configured (five allowed statuses + its audit row). */
  const functions = supabaseFunctionsBase();
  const payload = JSON.stringify({ status });
  return functions
    ? apiRequest(`${functions}/platform-admin-po-status?poId=${encodeURIComponent(poId)}`, {
        method: 'POST',
        body: payload,
      })
    : apiRequest(`/api/admin/po/${encodeURIComponent(poId)}/status`, { method: 'POST', body: payload });
}

export function updateAdminCampaign(
  id: string,
  patch: { status?: UnifiedCampaignDto['status']; monthlyBudgetGbp?: number }
): Promise<{ ok: boolean; campaign: UnifiedCampaignDto }> {
  /* §Stage 0.3z — served by Supabase when configured (it writes + audits; the CAP §18 gates apply
     on create, and the status/budget rules on edit). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-admin-campaigns?id=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      })
    : apiRequest(`/api/admin/campaigns/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
}

/* ── SP-API DPP & AUP GOVERNANCE API ───────────────────────────────────────── */

export function fetchSpapiGovernance(): Promise<SpapiGovernanceResponse> {
  /* §Stage 0.3l — served by Supabase when configured (the static host runs no server). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest<SpapiGovernanceResponse>(`${functions}/platform-spapi-governance`)
    : apiRequest<SpapiGovernanceResponse>('/api/admin/spapi/governance');
}

export function rotateVaultKey(): Promise<{ ok: boolean; keyVersion: number; providersReencrypted: number; vault: SpapiGovernanceResponse['vault'] }> {
  /* §Stage 0.4r — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-spapi-ops?action=rotate-key`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
    : apiRequest('/api/admin/spapi/rotate-key', {
        method: 'POST',
        body: JSON.stringify({}),
      });
}

export function runPiiPurge(simulateExpiredSample = false): Promise<{
  ok: boolean;
  purgedCount: number;
  remainingActiveCount: number;
  purgedAt: string;
  directFulfillmentPiiBuffer: SpapiGovernanceResponse['directFulfillmentPiiBuffer'];
}> {
  /* §Stage 0.4r — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-spapi-ops?action=purge-pii`, {
        method: 'POST',
        body: JSON.stringify({ simulateExpiredSample }),
      })
    : apiRequest('/api/admin/spapi/purge-pii', {
        method: 'POST',
        body: JSON.stringify({ simulateExpiredSample }),
      });
}

export function revokeStaffAccess(staffId: string): Promise<{ ok: boolean }> {
  /* §Stage 0.4r — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(
        `${functions}/platform-spapi-ops?action=staff-revoke&staffId=${encodeURIComponent(staffId)}`,
        { method: 'POST', body: JSON.stringify({}) }
      )
    : apiRequest(`/api/admin/spapi/staff/${encodeURIComponent(staffId)}/revoke`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
}

export function runIncidentDrill(title?: string): Promise<{ ok: boolean }> {
  /* §Stage 0.4r — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-spapi-ops?action=incident-drill`, {
        method: 'POST',
        body: JSON.stringify({ title }),
      })
    : apiRequest('/api/admin/spapi/incidents/drill', {
        method: 'POST',
        body: JSON.stringify({ title }),
      });
}

export async function runRdtBoundaryCheck(): Promise<{ ok: boolean; rdtPolicy: string; simulated: boolean }> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().rdtCheck();
}

/* ── PINNED EXTERNAL PARTNER API ───────────────────────────────────────────── */

export function fetchPartnerSummary(brandId?: string): Promise<PartnerSummaryResponse> {
  const qs = brandId ? `?brandId=${encodeURIComponent(brandId)}` : '';
  /* §Stage 0.3h — served by Supabase when configured (the static host runs no server). The
     function verifies the session token (added by apiRequest) and returns ONLY that brand's rows. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest<PartnerSummaryResponse>(`${functions}/platform-partner-summary${qs}`)
    : apiRequest<PartnerSummaryResponse>(`/api/partner/summary${qs}`);
}

export function createPartnerCase(input: {
  subject: string;
  description: string;
  category?: string;
  relatedPoNumber?: string;
}): Promise<{ ok: boolean; item: UnifiedCaseDto }> {
  /* §Stage 0.4q — served by Supabase when configured (the static host runs no server). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-partner-actions?action=cases`, {
        method: 'POST',
        body: JSON.stringify(input),
      })
    : apiRequest('/api/partner/cases', {
        method: 'POST',
        body: JSON.stringify(input),
      });
}

export function replyPartnerCase(caseId: string, body: string): Promise<{ ok: boolean; item: UnifiedCaseDto }> {
  /* §Stage 0.4q — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(
        `${functions}/platform-partner-actions?action=case-reply&caseId=${encodeURIComponent(caseId)}`,
        { method: 'POST', body: JSON.stringify({ body }) }
      )
    : apiRequest(`/api/partner/cases/${encodeURIComponent(caseId)}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
}

export function sendPartnerMessage(body: string): Promise<{ ok: boolean; message: UnifiedChatMessageDto }> {
  /* §Stage 0.4q — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-partner-actions?action=messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      })
    : apiRequest('/api/partner/messages', {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
}

export function ackPartnerPo(poId: string): Promise<{ ok: boolean; po: UnifiedPoDto }> {
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-partner-po-decision?poId=${encodeURIComponent(poId)}&mode=acknowledge`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
    : apiRequest(`/api/partner/po/${encodeURIComponent(poId)}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
}

export function approvePartnerCampaign(campaignId: string): Promise<{ ok: boolean; campaign: UnifiedCampaignDto }> {
  /* §Stage 0.4q — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(
        `${functions}/platform-partner-actions?action=campaign-approve&campaignId=${encodeURIComponent(campaignId)}`,
        { method: 'POST', body: JSON.stringify({}) }
      )
    : apiRequest(`/api/partner/campaigns/${encodeURIComponent(campaignId)}/approve`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
}

export interface PlatformConfigResponse {
  platformMode: 'demo' | 'live';
  spapiCredentials: { clientId: string; region: string; configured: boolean };
  adsCredentials: { clientId: string; region: string; configured: boolean };
}

export function fetchPlatformConfig(): Promise<PlatformConfigResponse> {
  /* §Stage 0.3f — served by Supabase when configured (the static host runs no server). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest<PlatformConfigResponse>(`${functions}/platform-platform-config`)
    : apiRequest<PlatformConfigResponse>('/api/admin/platform-config');
}

export function updatePlatformConfig(payload: {
  mode?: 'demo' | 'live';
  spapi?: { clientId?: string; clientSecret?: string; refreshToken?: string; region?: string };
  ads?: { clientId?: string; clientSecret?: string; refreshToken?: string; region?: string };
}): Promise<{ ok: boolean; platformMode: 'demo' | 'live'; spapiConfigured: boolean; adsConfigured: boolean }> {
  return apiRequest('/api/admin/platform-config', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function testApiConnection(apiType: 'spapi' | 'ads'): Promise<{ success: boolean; mode: string; message: string; timestamp: string }> {
  /* §Stage 0.4r — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-spapi-ops?action=test-connection`, {
        method: 'POST',
        body: JSON.stringify({ apiType }),
      })
    : apiRequest('/api/admin/spapi/test-connection', {
        method: 'POST',
        body: JSON.stringify({ apiType }),
      });
}
/** SP-API A+ content connection diagnostic (Super Admin). Returns "awaiting_credentials"
 * until SP-API live credentials are configured, else the real HTTP status of a
 * contentDocuments GET. */
export async function spapiAplusStatus(): Promise<{
  ok: boolean;
  status: 'awaiting_credentials' | 'responded' | 'error';
  message: string;
  configured: boolean;
  httpStatus: number | null;
  marketplaceId: string;
}> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().aplusStatus();
}

/* ── DHL EXPRESS, COMMISSION, COLLECTION ADDRESSES & FULFILLMENT ─────────── */

export interface DhlCommissionDto {
  enabled: boolean;
  mode: 'percentage' | 'flat_gbp' | 'percentage_plus_flat';
  ratePct: number;
  flatFeeGbp: number;
  totalCommissionRevenueGbp: number;
  shipmentsCommissioned: number;
  updatedAt: string;
  updatedBy: string;
}

export interface DhlCalculationDto {
  poNumber: string;
  brandId: string;
  brandName: string;
  destinationType: 'amazon_fc' | 'weprep_storage';
  destinationLabel: string;
  destinationAddress: {
    company: string;
    line1: string;
    city: string;
    postcode: string;
    countryCode: string;
  };
  isCrossBorder: boolean;
  /** §CORRECTION (2026-12-12) — the brand-facing rate list. A brand DOES see which
      carrier and which service ship its goods; the carrier's internal product code and
      the whole commercial back end stay server-side. */
  rates: Array<{
    rateId: string;
    channelCode: string;
    channelName: string;
    /** The carrier operating the rate (e.g. "DHL Express"). Read from the policy owner. */
    carrierName: string;
    /** The carrier's service name (e.g. "DHL Express Worldwide (Priority)"). */
    serviceName: string;
    transitDays: number;
    estimatedDeliveryDate: string;
    totalShippingGbp: number;
    cutoffTime: string;
    bestRate: boolean;
  }>;
  /** §P5 — INTERNAL ONLY. Present for a Mercenta staff viewer, ABSENT for a brand. */
  productCode?: 'P' | 'Y' | 'K';
  productName?: string;
  transitDays: number;
  estimatedDeliveryDate: string;
  pieces: number;
  actualWeightKg: number;
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  volumetricCbm: number;
  dimensionsCm: { length: number; width: number; height: number };
  costBreakdown: {
    shippingAndHandlingGbp: number;
    fuelSurchargeGbp: number;
    transitCoverGbp: number;
    totalShippingGbp: number;
    estimatedDutyGbp: number;
    estimatedVatGbp: number;
    totalLandedCostGbp: number;
    /* §P7 (2026-12-11) — the duty's provenance and the VAT's accounting method.
       A duty figure without its classification state cannot be defended, so the
       type carries both the state and the source, and the brand-facing drawer
       renders them. */
    dutyState?: 'classified' | 'unclassified' | 'not_applicable';
    dutySource?: string;
    dutyBasis?: string;
    dutyUncertain?: boolean;
    dutyRequiresReview?: boolean;
    dutyReviewReasons?: readonly string[];
    vatAccounting?: 'postponed' | 'paid_at_border';
    importVatDueAtBorderGbp?: number;
    importVatPostponedGbp?: number;
  };
  /** §P5 — INTERNAL ONLY. Present for a Mercenta staff viewer, ABSENT for a brand. */
  quoteServices?: Array<{
    productCode: 'P' | 'Y' | 'K';
    productName: string;
    transitDays: number;
    estimatedDeliveryDate: string;
    totalShippingGbp: number;
    cutoffTime: string;
  }>;
  previewWaybillRef: string;
  previewAsnRef: string;
  _internal?: {
    carrierBaseFreightGbp: number;
    mercentaCommissionGbp: number;
    commissionEnabled: boolean;
    commissionMode: string;
    commissionRatePct: number;
    commissionFlatFeeGbp: number;
  };
}

export interface DhlBookedShipmentDto {
  waybillNumber: string;
  asnDocumentRef: string;
  /** §P6 — the PO's own id AND its number travel on EVERY booking (the PO gate). */
  poId: string;
  poNumber: string;
  /** §P6 — the customs declaration, PRE-FILLED from the PO and the customs owner. */
  customs: {
    hsCode: string | null;
    description: string;
    declaredValueGbp: number;
    originCountryCode: string;
    incoterms: string;
    importerOfRecord: { legalName: string; eori: string; vat: string };
  };
  destinationType: 'amazon_fc' | 'weprep_storage';
  brandId: string;
  brandName: string;
  asin: string;
  units: number;
  serviceCode: 'P' | 'Y' | 'K';
  serviceName: string;
  origin: {
    label?: string;
    company: string;
    contactName?: string;
    contactPhone?: string;
    email?: string;
    line1: string;
    city: string;
    postcode: string;
    countryCode: string;
  };
  destination: {
    company: string;
    line1: string;
    city: string;
    postcode: string;
    countryCode: string;
  };
  pieces: number;
  weightKg: number;
  chargeableWeightKg: number;
  totalCostGbp: number;
  estimatedDutyGbp: number;
  estimatedVatGbp: number;
  totalLandedCostGbp: number;
  pickupConfirmationNumber?: string;
  pickupDate?: string;
  bookedAt: string;
  estimatedDeliveryDate: string;
  status: string;
  trackingEvents: Array<{ timestamp: string; location: string; code: string; description: string }>;
  _internal?: {
    carrierBaseFreightGbp: number;
    mercentaCommissionGbp: number;
  };
}

export interface DhlPickupDto {
  confirmationNumber: string;
  waybillNumber?: string;
  brandId: string;
  brandName: string;
  pickupDate: string;
  readyTime: string;
  closeTime: string;
  pieces: number;
  totalWeightKg: number;
  specialInstructions: string;
  createdAt: string;
  status: 'scheduled' | 'collected';
}

/**
 * §P2 (2026-12-10) — THE DHL ACCOUNTS CONFIG SEAM (Super Admin only).
 *
 * The screen renders from the ONE owner and writes through the SAME server
 * route that validates the number, so the rule that an import can never use
 * the outbound account cannot be bypassed by the UI.
 */
export interface DhlAccountsConfigDto {
  accountNumber: string;
  importAccountNumber: string;
}

export function fetchDhlAccountsConfig(): Promise<{ ok: boolean } & DhlAccountsConfigDto> {
  return apiRequest('/api/dhl/config');
}

export function updateDhlAccountsConfig(
  payload: Partial<DhlAccountsConfigDto>
): Promise<{ ok: boolean; config: DhlAccountsConfigDto }> {
  const body = JSON.stringify(payload);
  return apiRequest('/api/dhl/config', { method: 'POST', body });
}

export function fetchDhlCommission(): Promise<{ ok: boolean; commission: DhlCommissionDto }> {
  /* §Stage 0.3i — served by Supabase when configured; the function REQUIRES a Super-Admin session. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-dhl-commission`)
    : apiRequest('/api/dhl/commission');
}

export function updateDhlCommission(
  payload: Partial<Pick<DhlCommissionDto, 'enabled' | 'mode' | 'ratePct' | 'flatFeeGbp'>>
): Promise<{ ok: boolean; commission: DhlCommissionDto }> {
  /* §Stage 0.3r — served by Supabase when configured; the function REQUIRES a Super-Admin session. */
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-dhl-commission`, { method: 'POST', body })
    : apiRequest('/api/dhl/commission', { method: 'POST', body });
}

export function fetchCollectionAddresses(brandId?: string): Promise<{ ok: boolean; addresses: CollectionAddressDto[] }> {
  const qs = brandId ? `?brandId=${encodeURIComponent(brandId)}` : '';
  /* §Stage 0.3d — served by Supabase when configured (the static host runs no server). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-collection-addresses${qs}`)
    : apiRequest(`/api/dhl/collection-addresses${qs}`);
}

export function saveCollectionAddress(
  payload: Omit<CollectionAddressDto, 'id'>
): Promise<{ ok: boolean; address: CollectionAddressDto }> {
  /* §Stage 0.3r — served by Supabase when configured (the add WRITES the tenant's own row). */
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-collection-addresses`, { method: 'POST', body })
    : apiRequest('/api/dhl/collection-addresses', { method: 'POST', body });
}

export function deleteCollectionAddress(addressId: string, brandId?: string): Promise<{ ok: boolean }> {
  /* §Stage 0.3r — served by Supabase when configured. The function takes the id as a QUERY
     parameter (`?addressId=`), because a stateless function has no path parameter to read. */
  const functions = supabaseFunctionsBase();
  const brand = brandId ? `&brandId=${encodeURIComponent(brandId)}` : '';
  return functions
    ? apiRequest(
        `${functions}/platform-collection-addresses?addressId=${encodeURIComponent(addressId)}${brand}`,
        { method: 'DELETE' }
      )
    : apiRequest(
        `/api/dhl/collection-addresses/${encodeURIComponent(addressId)}${
          brandId ? `?brandId=${encodeURIComponent(brandId)}` : ''
        }`,
        { method: 'DELETE' }
      );
}

export function calculateDhlRates(payload: {
  poNumber?: string;
  brandId?: string;
  asin?: string;
  unitsRequested?: number;
  declaredValueGbp?: number;
  destinationType?: 'amazon_fc' | 'weprep_storage';
  originCountryCode?: string;
  serviceCode?: 'P' | 'Y' | 'K';
  includeInsurance?: boolean;
  packageSpec?: { cartons: number; weightPerCartonKg: number; lengthCm: number; widthCm: number; heightCm: number };
}): Promise<{ ok: boolean; calculation: DhlCalculationDto }> {
  /* §Stage 0.3o — served by Supabase when configured (the static host runs no server, so
     `/api/dhl/calculate-po` returned the site's HTML and the DHL quote step failed). The
     function verifies the session and refuses a cross-tenant / unverified-ASIN quote. The
     local server path is kept for a no-Supabase dev run. */
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-dhl-calculate-po`, { method: 'POST', body })
    : apiRequest('/api/dhl/calculate-po', { method: 'POST', body });
}

export function bookDhlPoShipment(payload: {
  poNumber: string;
  collectionAddressId?: string;
  destinationType?: 'amazon_fc' | 'weprep_storage';
  serviceCode?: 'P' | 'Y' | 'K';
  /** §P5 — the OPAQUE rate the brand selected (preferred over serviceCode). */
  rateId?: string;
  includeInsurance?: boolean;
  pickupDate?: string;
  packageSpec?: { cartons: number; weightPerCartonKg: number; lengthCm: number; widthCm: number; heightCm: number };
  originAddress?: Record<string, unknown>;
}): Promise<{ ok: boolean; booking: DhlBookedShipmentDto }> {
  /* §Stage 0.3p — the BOOKING WRITE, served by Supabase when configured. It persists the booking
     (booking + pickup + audit + PO status + commission ledger) and refuses a cross-tenant PO. */
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-dhl-book`, { method: 'POST', body })
    : apiRequest('/api/dhl/book-po', { method: 'POST', body });
}

export function bookDhlStorageShipment(payload: {
  brandId?: string;
  asin: string;
  unitsRequested: number;
  declaredValueGbp?: number;
  collectionAddressId?: string;
  serviceCode?: 'P' | 'Y' | 'K';
  /** §P5 — the OPAQUE rate the brand selected (preferred over serviceCode). */
  rateId?: string;
  includeInsurance?: boolean;
  pickupDate?: string;
  packageSpec?: { cartons: number; weightPerCartonKg: number; lengthCm: number; widthCm: number; heightCm: number };
  originAddress?: Record<string, unknown>;
}): Promise<{ ok: boolean; booking: DhlBookedShipmentDto }> {
  /* §Stage 0.3p — the SAME booking write function (it branches on destinationType / poNumber). */
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-dhl-book`, { method: 'POST', body })
    : apiRequest('/api/dhl/book-storage', { method: 'POST', body });
}

export function scheduleDhlPickup(payload: {
  waybillNumber?: string;
  brandId?: string;
  collectionAddressId?: string;
  pickupDate: string;
  readyTime: string;
  closeTime: string;
  pieces: number;
  totalWeightKg: number;
  specialInstructions?: string;
}): Promise<{ ok: boolean; pickup: DhlPickupDto }> {
  /* §Stage 0.3q — the pickup-scheduling WRITE, served by Supabase when configured. It persists the
     pickup (and an audit row) and refuses a caller that does not name the brand. */
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-dhl-pickup`, { method: 'POST', body })
    : apiRequest('/api/dhl/pickup', { method: 'POST', body });
}

export function fetchDhlShipments(): Promise<{
  ok: boolean;
  shipments: DhlBookedShipmentDto[];
  pickups: DhlPickupDto[];
}> {
  /* §Stage 0.3c — served by Supabase when configured (the static host runs no server, so
     `/api/dhl/shipments` returned the site's HTML); the local server path is kept for a
     no-Supabase dev run. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-dhl-shipments`)
    : apiRequest('/api/dhl/shipments');
}

/* §P8 (2026-12-11) — THE SHIPPING LEDGER, BACKED BY THE ACCOUNTING BRIDGE.
   The THREE postings (carrier payable, brand receivable, Mercenta revenue) and their
   reconciliation. Served by Supabase when configured — which is also what finally
   makes the P4 twin `platform-shipping-ledger` reachable — and by the local server
   otherwise. Super-Admin only at BOTH ends. */
export interface ShippingPostingDto {
  kind: 'carrier_payable' | 'brand_receivable' | 'mercenta_revenue';
  label: string;
  amountGbp: number;
  counterparty: 'carrier' | 'brand' | 'mercenta_revenue';
  settlementRef: string;
  reference: string;
  basis: string;
  source: string;
}

export interface ShippingLedgerRowDto {
  poNumber: string | null;
  brandId: string | null;
  brandName: string | null;
  carrierCostGbp: number;
  mercentaMarginGbp: number;
  brandBilledGbp: number;
  brandSettlementStatus: string;
  carrierPaymentStatus: string;
  accountingJournalRef: string;
  waybillNumber: string | null;
  bridge?: {
    bridgeRef: string;
    state: 'balanced' | 'out_of_balance' | 'blocked';
    blockedReason: string | null;
    postings: {
      carrierPayable: ShippingPostingDto;
      brandReceivable: ShippingPostingDto;
      mercentaRevenue: ShippingPostingDto;
    } | null;
    reconciliation: {
      carrierCostGbp: number;
      marginGbp: number;
      carrierPlusMarginGbp: number;
      brandChargeGbp: number;
      differenceGbp: number;
      balanced: boolean;
      toleranceGbp: number;
      basis: string;
    } | null;
    brandView: {
      reference: string;
      amountGbp: number;
      vatGbp: number;
      totalGbp: number;
      basis: string;
    } | null;
    requiresReview: boolean;
    reviewReasons: readonly string[];
  };
}

export function fetchShippingLedger(): Promise<{ ok: boolean; ledger: ShippingLedgerRowDto[] }> {
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-shipping-ledger`)
    : apiRequest('/api/admin/shipping-ledger');
}

export function trackDhlWaybill(waybill: string): Promise<{ ok: boolean; shipment: DhlBookedShipmentDto }> {
  /* §Stage 0.3k — served by Supabase when configured; the function verifies the session and
     returns ONLY the caller's own shipment (sanitised). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-dhl-track?waybill=${encodeURIComponent(waybill)}`)
    : apiRequest(`/api/dhl/track/${encodeURIComponent(waybill)}`);
}

export function fetchDhlDocumentHtml(
  waybill: string,
  docType: 'label' | 'invoice' | 'asn'
): Promise<{ ok: boolean; filename: string; html: string }> {
  /* §Stage 0.3m — served by Supabase when configured; the function verifies the session and
     refuses a cross-tenant waybill. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-dhl-document?waybill=${encodeURIComponent(waybill)}&docType=${docType}`)
    : apiRequest(`/api/dhl/documents/${encodeURIComponent(waybill)}/${docType}`);
}

export function decidePartnerPo(
  poId: string,
  decision: 'accept' | 'reject'
): Promise<{ ok: boolean; po: UnifiedPoDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify({ decision });
  return functions
    ? apiRequest(
        `${functions}/platform-partner-po-decision?poId=${encodeURIComponent(poId)}&mode=decision`,
        { method: 'POST', body }
      )
    : apiRequest(`/api/partner/po/${encodeURIComponent(poId)}/decision`, {
        method: 'POST',
        body,
      });
}

export function updateTenantFulfillmentTrack(
  brandId: string,
  fulfillmentTrack: FulfillmentTrackDto
): Promise<{ ok: boolean; tenant: UnifiedTenantDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify({ fulfillmentTrack });
  return functions
    ? apiRequest(`${functions}/platform-admin-tenant-track?brandId=${encodeURIComponent(brandId)}`, {
        method: 'PATCH',
        body,
      })
    : apiRequest(`/api/admin/tenants/${encodeURIComponent(brandId)}/track`, { method: 'PATCH', body });
}

export function createAdminCampaign(payload: {
  brandId: string;
  name: string;
  asin: string;
  adFormat: string;
  channel: string;
  headline: string;
  monthlyBudgetGbp: number;
  ageGate18Plus?: boolean;
  rightsSignOffConfirmed?: boolean;
}): Promise<{ ok: boolean; campaign: UnifiedCampaignDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-admin-campaigns`, { method: 'POST', body })
    : apiRequest('/api/admin/campaigns', { method: 'POST', body });
}

export function addAdminCrmNote(
  brandId: string,
  payload: { type: 'note' | 'call' | 'task'; body: string }
): Promise<{ ok: boolean; note: CrmNoteDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-admin-crm-notes?brandId=${encodeURIComponent(brandId)}`, {
        method: 'POST',
        body,
      })
    : apiRequest(`/api/admin/crm/${encodeURIComponent(brandId)}/notes`, { method: 'POST', body });
}

export function toggleAdminCrmTask(noteId: string, completed: boolean): Promise<{ ok: boolean; note: CrmNoteDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify({ completed });
  return functions
    ? apiRequest(`${functions}/platform-admin-crm-notes?id=${encodeURIComponent(noteId)}`, {
        method: 'PATCH',
        body,
      })
    : apiRequest(`/api/admin/crm/notes/${encodeURIComponent(noteId)}`, { method: 'PATCH', body });
}

export function fetchMarketingStudio(): Promise<{
  socialPosts: SocialPostDto[];
  emailCampaigns: EmailCampaignDto[];
}> {
  /* §Stage 0.3e — served by Supabase when configured (the static host runs no server). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-marketing-studio`)
    : apiRequest('/api/admin/marketing-studio');
}

export function createMarketingSocialPost(payload: {
  title: string;
  vertical: OperatingVertical | 'all';
  brandId?: string;
  network: 'instagram' | 'linkedin' | 'x' | 'tiktok';
  copy: string;
  scheduledFor: string;
  status: 'scheduled' | 'published' | 'draft';
}): Promise<{ ok: boolean; post: SocialPostDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-marketing-writes`, { method: 'POST', body })
    : apiRequest('/api/admin/marketing-studio/social', { method: 'POST', body });
}

export function updateMarketingSocialStatus(
  id: string,
  status: 'scheduled' | 'published' | 'draft'
): Promise<{ ok: boolean; post: SocialPostDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify({ status });
  return functions
    ? apiRequest(`${functions}/platform-marketing-writes?postId=${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body,
      })
    : apiRequest(`/api/admin/marketing-studio/social/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}

export function createMarketingEmailCampaign(payload: {
  name: string;
  subject: string;
  preheader: string;
  segment: 'all_partners' | 'core' | 'bws' | 'talent_commerce' | 'prospects';
  heroTitle: string;
  bodyText: string;
  ctaLabel: string;
  status: 'sent' | 'scheduled' | 'draft';
}): Promise<{ ok: boolean; emailCampaign: EmailCampaignDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-marketing-writes?op=email`, { method: 'POST', body })
    : apiRequest('/api/admin/marketing-studio/email', { method: 'POST', body });
}

/* ── MULTI-AGENCY TALENT COMMERCE & AMAZON UK GROWTH SDK ─────────────────── */

export function fetchAgencies(): Promise<{ ok: boolean; agencies: TalentAgencyDto[] }> {
  /* §OWNER RULE (2026-12-05) — THE DEMO ADDRESS SHOWS THE SAMPLE DATA; LIVE DOES NOT.
     The sample agencies/talents live in the platform's own back-end, which serves
     them at /api/agencies. A static host runs no back-end, so this call failed and
     the demo address showed "0 Active Agencies".
     · On the DEMO address the platform's OWN seed is used instead (imported from the
       single source, lazily so the live bundle never carries it).
     · On the LIVE address the result stays EMPTY — a sample row is never shown. */
  const functions = supabaseFunctionsBase();
  const request = functions
    ? apiRequest<{ ok: boolean; agencies: TalentAgencyDto[] }>(`${functions}/platform-agencies?action=list`)
    : apiRequest<{ ok: boolean; agencies: TalentAgencyDto[] }>('/api/agencies');
  return request
    .then((res) => {
      if (Array.isArray(res?.agencies) && res.agencies.length > 0) return res;
      if (isDemoEnvironment()) return demoAgenciesWithSeed();
      return { ok: false, agencies: [] as TalentAgencyDto[] };
    })
    .catch(() => {
      if (isDemoEnvironment()) return demoAgenciesWithSeed();
      return { ok: false, agencies: [] as TalentAgencyDto[] };
    });
}

async function demoAgenciesWithSeed(): Promise<{ ok: boolean; agencies: TalentAgencyDto[] }> {
  const { demoTalentAgencies } = await import('@/data/talent/demoTalentAgencies');
  return { ok: true, agencies: demoTalentAgencies() };
}

export function onboardAgency(payload: {
  name: string;
  shortCode: string;
  region: TalentAgencyDto['region'];
  headquarters: string;
  customLogoUrl?: string;
  accentHex?: string;
  specialties?: string[];
  leadContactName: string;
  leadContactEmail: string;
  authorizedSignatory: string;
  initialTalentName?: string;
  initialBrandName?: string;
}): Promise<{ ok: boolean; agency: TalentAgencyDto }> {
  /* §Stage 0.4s — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-agencies?action=onboard`, { method: 'POST', body: JSON.stringify(payload) })
    : apiRequest('/api/agencies/onboard', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export function activateAgency(agencyId: string): Promise<{ ok: boolean; agency: TalentAgencyDto }> {
  /* §Stage 0.4s — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-agencies?action=activate&agencyId=${encodeURIComponent(agencyId)}`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
    : apiRequest(`/api/agencies/${encodeURIComponent(agencyId)}/activate`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
}

export function addAgencyTeamMember(
  agencyId: string,
  payload: { fullName: string; email: string; teamRole: AgencyTeamRole; department?: string }
): Promise<{ ok: boolean; member: AgencyTeamMemberDto; agency: TalentAgencyDto }> {
  /* §Stage 0.4s — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-agencies?action=team-add&agencyId=${encodeURIComponent(agencyId)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    : apiRequest(`/api/agencies/${encodeURIComponent(agencyId)}/team`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export function updateAgencyTeamMember(
  agencyId: string,
  memberId: string,
  patch: { status?: AgencyTeamMemberDto['status']; teamRole?: AgencyTeamRole }
): Promise<{ ok: boolean; member: AgencyTeamMemberDto; agency: TalentAgencyDto }> {
  /* §Stage 0.4s — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(
        `${functions}/platform-agencies?action=team-update&agencyId=${encodeURIComponent(
          agencyId
        )}&memberId=${encodeURIComponent(memberId)}`,
        { method: 'PATCH', body: JSON.stringify(patch) }
      )
    : apiRequest(`/api/agencies/${encodeURIComponent(agencyId)}/team/${encodeURIComponent(memberId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
}

export function addAgencyTalent(
  agencyId: string,
  payload: {
    name: string;
    brandName: string;
    vertical: AgencyTalentDto['vertical'];
    primaryMarket: string;
    roleSummary?: string;
    portraitUrl?: string;
    ukOpportunitySummary?: string;
    grantAccessNow?: boolean;
  }
): Promise<{ ok: boolean; talent: AgencyTalentDto; agency: TalentAgencyDto }> {
  /* §Stage 0.4s — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-agencies?action=talent-add&agencyId=${encodeURIComponent(agencyId)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    : apiRequest(`/api/agencies/${encodeURIComponent(agencyId)}/talents`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export function setTalentPortalAccess(
  agencyId: string,
  talentId: string,
  portalAccessStatus: AgencyTalentDto['portalAccessStatus']
): Promise<{ ok: boolean; talent: AgencyTalentDto; agency: TalentAgencyDto }> {
  /* §Stage 0.4s — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(
        `${functions}/platform-agencies?action=talent-access&agencyId=${encodeURIComponent(
          agencyId
        )}&talentId=${encodeURIComponent(talentId)}`,
        { method: 'POST', body: JSON.stringify({ portalAccessStatus }) }
      )
    : apiRequest(`/api/agencies/${encodeURIComponent(agencyId)}/talents/${encodeURIComponent(talentId)}/access`, {
        method: 'POST',
        body: JSON.stringify({ portalAccessStatus }),
      });
}

export function fetchTalentConcepts(): Promise<{ ok: boolean; concepts: MerchConceptDto[] }> {
  /* §Stage 0.4t — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-talent?action=concepts-list`)
    : apiRequest('/api/talent/concepts');
}

export function createTalentConcept(payload: {
  agencyId?: string;
  talentId: string;
  title: string;
  collectionName?: string;
  category?: string;
  rrpGbp?: number;
  materialSpec?: string;
  colorway?: string;
  imageUrl?: string;
  comment?: string;
}): Promise<{ ok: boolean; concept: MerchConceptDto }> {
  /* §Stage 0.4t — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-talent?action=concept-create`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    : apiRequest('/api/talent/concepts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export function reviewTalentConcept(
  conceptId: string,
  payload: { decision: 'Approved' | 'Rejected' | 'Changes Requested'; targetArea?: string; comment: string }
): Promise<{ ok: boolean; concept: MerchConceptDto }> {
  /* §Stage 0.4t — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-talent?action=concept-review&conceptId=${encodeURIComponent(conceptId)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    : apiRequest(`/api/talent/concepts/${encodeURIComponent(conceptId)}/review`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export function resubmitTalentConcept(
  conceptId: string,
  payload: {
    title?: string;
    materialSpec?: string;
    colorway?: string;
    rrpGbp?: number;
    imageUrl?: string;
    targetArea?: string;
    comment?: string;
  }
): Promise<{ ok: boolean; concept: MerchConceptDto }> {
  /* §Stage 0.4t — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-talent?action=concept-resubmit&conceptId=${encodeURIComponent(conceptId)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    : apiRequest(`/api/talent/concepts/${encodeURIComponent(conceptId)}/resubmit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export function fetchAmazonStores(): Promise<{ ok: boolean; stores: AmazonUkStoreDto[] }> {
  /* §Stage 0.4u — served by Supabase when configured. A store's product/hero images ARE
     `/api/talent/mockup.svg?...` URLs; on the static host that path returns the site's HTML, so every
     such URL is rewritten to the Supabase mockup function BEFORE the data reaches a component. */
  const functions = supabaseFunctionsBase();
  const request = functions
    ? apiRequest<{ ok: boolean; stores: AmazonUkStoreDto[] }>(`${functions}/platform-talent?action=stores-list`)
    : apiRequest<{ ok: boolean; stores: AmazonUkStoreDto[] }>('/api/talent/stores');
  return request.then((res) => ({
    ...res,
    stores: Array.isArray(res?.stores) ? (res.stores.map(rewriteTalentMockupUrls) as AmazonUkStoreDto[]) : [],
  }));
}

/** Recursively rewrite any `/api/talent/mockup.svg` URL to the Supabase mockup function. */
function rewriteTalentMockupUrls<T>(value: T): T {
  const functions = supabaseFunctionsBase();
  const PREFIX = '/api/talent/mockup.svg';
  if (typeof value === 'string') {
    if (!functions || !value.startsWith(PREFIX)) return value;
    const qs = value.slice(PREFIX.length); // '' or '?a=b&…'
    return `${functions}/platform-talent?action=mockup${qs ? `&${qs.slice(1)}` : ''}` as unknown as T;
  }
  if (Array.isArray(value)) return value.map((v) => rewriteTalentMockupUrls(v)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = rewriteTalentMockupUrls(v);
    return out as unknown as T;
  }
  return value;
}

export function updateAmazonStore(
  brandId: string,
  patch: Partial<Pick<AmazonUkStoreDto, 'heroTitle' | 'heroSubtitle' | 'brandStoryQuote' | 'approvalStatus' | 'aPlusModules'>>
): Promise<{ ok: boolean; store: AmazonUkStoreDto }> {
  /* §Stage 0.4u — served by Supabase when configured. */
  const functions = supabaseFunctionsBase();
  const request = functions
    ? apiRequest<{ ok: boolean; store: AmazonUkStoreDto }>(
        `${functions}/platform-talent?action=store-update&brandId=${encodeURIComponent(brandId)}`,
        { method: 'PATCH', body: JSON.stringify(patch) }
      )
    : apiRequest<{ ok: boolean; store: AmazonUkStoreDto }>(`/api/talent/stores/${encodeURIComponent(brandId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
  return request.then((res) => ({
    ...res,
    store: res?.store ? rewriteTalentMockupUrls(res.store) : res?.store,
  }));
}

export function updateBrandCommercialSettings(
  brandId: string,
  patch: {
    serviceMode?: BrandCommercialSettingsDto['serviceMode'];
    brandRegistryStatus?: BrandCommercialSettingsDto['brandRegistryStatus'];
    modules?: Partial<BrandCommercialSettingsDto['modules']>;
  }
): Promise<{ ok: boolean; commercialSettings: BrandCommercialSettingsDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(patch);
  return functions
    ? apiRequest(`${functions}/platform-admin-commercial-settings?brandId=${encodeURIComponent(brandId)}`, {
        method: 'PATCH',
        body,
      })
    : apiRequest(`/api/admin/brands/${encodeURIComponent(brandId)}/commercial-settings`, {
        method: 'PATCH',
        body,
      });
}

export function requestGrowthModuleActivation(
  brandId: string,
  payload: { module: string; note?: string }
): Promise<{ ok: boolean; note: CrmNoteDto }> {
  const functions = supabaseFunctionsBase();
  const body = JSON.stringify(payload);
  return functions
    ? apiRequest(`${functions}/platform-admin-growth-request?brandId=${encodeURIComponent(brandId)}`, {
        method: 'POST',
        body,
      })
    : apiRequest(`/api/admin/brands/${encodeURIComponent(brandId)}/growth-request`, {
        method: 'POST',
        body,
      });
}

export function fetchAmazonGrowth(brandId: string): Promise<AmazonGrowthResponse> {
  return apiRequest(`/api/amazon/growth?brandId=${encodeURIComponent(brandId)}`);
}

export async function validateAmazonVine(payload: {
  brandRegistryVerified?: boolean;
  reviewCount: number;
  hasActiveRetailOffer?: boolean;
  inStockUnits: number;
  hasBrowseNode?: boolean;
  hasImageAndDescription?: boolean;
  isAdultProduct?: boolean;
  isDigitalOrSoftware?: boolean;
  isBulkyFurniture?: boolean;
  requiresBundleDelivery?: boolean;
  requiresSeparateCompanionProduct?: boolean;
  matchesExactPdp?: boolean;
  isAlcoholBws?: boolean;
}): Promise<{ ok: boolean; check: { eligible: boolean; blockingReasons: string[] } }> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().vineValidate(payload);
}

export async function nominateAmazonVine(payload: {
  brandId: string;
  asin: string;
  productTitle?: string;
  reviewCount: number;
  inStockUnits: number;
  browseNode?: string;
  tierRequested: 'free_2_units' | 'mid_10_units' | 'top_30_units';
  isAdultProduct?: boolean;
  isDigitalOrSoftware?: boolean;
  isBulkyFurniture?: boolean;
  requiresBundleDelivery?: boolean;
  requiresSeparateCompanionProduct?: boolean;
  matchesExactPdp?: boolean;
}): Promise<{ ok: boolean; nomination: VineNominationDto }> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().vineNominate(payload);
}

export async function enrollAmazonVineManual(
  nominationId: string,
  vendorCentralRefId?: string
): Promise<{ ok: boolean; nomination: VineNominationDto }> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().vineEnroll(nominationId, vendorCentralRefId);
}

export async function submitAmazonAPlus(payload: {
  brandId: string;
  title: string;
  targetAsins: string[];
  headline: string;
  bodySections: string[];
  containsSyntheticPeopleAi?: boolean;
  saveAsDraft?: boolean;
}): Promise<{
  ok: boolean;
  doc: APlusDocumentDto;
  audit: { passed: boolean; violations: string[]; warnings: string[] };
}> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().submitAPlus(payload);
}

export async function createAmazonMarketingPackage(payload: {
  brandId: string;
  packageType: MarketingPackageDto['packageType'];
  title: string;
  fundingModel: MarketingPackageDto['fundingModel'];
  proposedBudgetGbp: number;
  coOpCapGbp?: number;
  vssMTermsAccepted: boolean;
}): Promise<{ ok: boolean; pkg: MarketingPackageDto }> {
  /* §Integrations Phase 6 — routed through the Amazon seam (simulated unless the provider is live). */
  const { getAmazonProvider } = await import('@/lib/providers/amazonProvider');
  return getAmazonProvider().createMarketingPackage(payload);
}

/* ── FOOTER BADGES & UK COMPLIANCE TRUST STRIP ────────────────────────────── */

/* §CORRECTION (2026-12-12) — ONE OWNER FOR THE BADGE TYPES AND THE LIST.
   These were declared TWICE (here and in `server/footerBadgesSeed.ts`). Both runtimes now
   read `src/config/footerBadges.ts`. `FooterBadgeDto` is kept as the name the whole app
   already uses, aliased to the owner's record so nothing downstream changes. */
import {
  type FooterBadgeCategory,
  type FooterBadgeArtworkVariant,
  type FooterBadgeRecord,
  PUBLIC_FOOTER_BADGES,
  FOOTER_BADGES_UPDATED_AT,
} from '@/config/footerBadges';

export type { FooterBadgeCategory, FooterBadgeArtworkVariant };
export type FooterBadgeDto = FooterBadgeRecord;
export { FOOTER_BADGES_UPDATED_AT };

export const FOOTER_BADGES_UPDATED_EVENT = 'mercenta:footer-badges-updated';

/* §CORRECTION (2026-12-12) — ONE OWNER: the badge list and its date stamp live in
   `src/config/footerBadges.ts`. The browser fallback used to hold SEVEN rows and the server
   EIGHT (the carrier partner badge was missing here), with two different `updatedAt`
   stamps — so an unavailable badge API rendered a different footer from the seeded one.
   `scripts/validate-footer-badges-ssot.mjs` fails if a second copy returns. */
export const DEFAULT_PUBLIC_FOOTER_BADGES: FooterBadgeDto[] = PUBLIC_FOOTER_BADGES.map((b) => ({ ...b }));

function notifyFooterBadgesUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(FOOTER_BADGES_UPDATED_EVENT));
  }
}

export async function fetchPublicFooterBadges(): Promise<FooterBadgeDto[]> {
  /* §Stage 0.3s — served by Supabase when configured (the static host runs no server, so the footer
     badges failed to load there). A PUBLIC read: the badges are public marketing artwork. */
  const functions = supabaseFunctionsBase();
  const path = functions ? `${functions}/platform-public-footer-badges` : '/api/public/footer-badges';
  const res = await fetch(path);
  if (!res.ok) throw new Error('Unable to load public footer badges.');
  const json = (await res.json()) as { ok: boolean; badges: FooterBadgeDto[] };
  return json.badges ?? DEFAULT_PUBLIC_FOOTER_BADGES;
}

export function fetchAdminFooterBadges(): Promise<{ ok: boolean; badges: FooterBadgeDto[] }> {
  /* §Stage 0.3u — served by Supabase when configured. `?scope=admin` selects the Super-Admin list
     (ALL badges, enabled and disabled); the same function serves the public scope with no token. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(`${functions}/platform-public-footer-badges?scope=admin`)
    : apiRequest('/api/admin/footer-badges');
}

export async function createFooterBadge(payload: {
  category: FooterBadgeCategory;
  artworkVariant: FooterBadgeArtworkVariant;
  title: string;
  detail: string;
  subLabel?: string;
  statusPill?: string;
  linkUrl?: string;
  customArtworkUrl?: string;
  enabled?: boolean;
}): Promise<{ ok: boolean; badge: FooterBadgeDto; badges: FooterBadgeDto[] }> {
  const res = await apiRequest<{ ok: boolean; badge: FooterBadgeDto; badges: FooterBadgeDto[] }>(
    supabaseFunctionsBase()
      ? `${supabaseFunctionsBase()}/platform-public-footer-badges?scope=admin`
      : '/api/admin/footer-badges',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  notifyFooterBadgesUpdated();
  return res;
}

export async function updateFooterBadge(
  badgeId: string,
  patch: Partial<{
    category: FooterBadgeCategory;
    artworkVariant: FooterBadgeArtworkVariant;
    title: string;
    detail: string;
    subLabel: string | null;
    statusPill: string | null;
    linkUrl: string | null;
    customArtworkUrl: string | null;
    enabled: boolean;
  }>
): Promise<{ ok: boolean; badge: FooterBadgeDto; badges: FooterBadgeDto[] }> {
  const res = await apiRequest<{ ok: boolean; badge: FooterBadgeDto; badges: FooterBadgeDto[] }>(
    supabaseFunctionsBase()
      ? `${supabaseFunctionsBase()}/platform-public-footer-badges?scope=admin&id=${encodeURIComponent(badgeId)}`
      : `/api/admin/footer-badges/${encodeURIComponent(badgeId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }
  );
  notifyFooterBadgesUpdated();
  return res;
}

export async function reorderFooterBadges(
  orderedIds: string[]
): Promise<{ ok: boolean; badges: FooterBadgeDto[] }> {
  const res = await apiRequest<{ ok: boolean; badges: FooterBadgeDto[] }>(
    supabaseFunctionsBase()
      ? `${supabaseFunctionsBase()}/platform-public-footer-badges?scope=admin&action=reorder`
      : '/api/admin/footer-badges/reorder',
    {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    }
  );
  notifyFooterBadgesUpdated();
  return res;
}

export async function deleteFooterBadge(
  badgeId: string
): Promise<{ ok: boolean; removedId: string; badges: FooterBadgeDto[] }> {
  const res = await apiRequest<{ ok: boolean; removedId: string; badges: FooterBadgeDto[] }>(
    supabaseFunctionsBase()
      ? `${supabaseFunctionsBase()}/platform-public-footer-badges?scope=admin&id=${encodeURIComponent(badgeId)}`
      : `/api/admin/footer-badges/${encodeURIComponent(badgeId)}`,
    {
      method: 'DELETE',
    }
  );
  notifyFooterBadgesUpdated();
  return res;
}

/* ── §STAGE 2 — THE PUBLIC SUBMISSIONS (staff-only) ──────────────────────────
 *
 * The public shop-front collects two kinds of submission: a brand's "Request Partner Access"
 * application (the `applications` table) and an "Explore UK Market Fit" pre-audit assessment (the
 * `preaudit_assessments` table). This reads BOTH from Supabase via the `platform-submissions`
 * function, which is staff-only. With no Supabase configured (a local dev run) it returns EMPTY
 * lists honestly — never a fabricated row.
 */
export interface SubmissionApplicationRow {
  id: string;
  company_name: string;
  country: string;
  category: string;
  phone: string | null;
  sku_count: number | null;
  monthly_revenue: string | null;
  website_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  website_status: string | null;
  instagram_status: string | null;
  facebook_status: string | null;
  referral_source: string | null;
  description: string | null;
  status: string;
  created_at: string | null;
}

export interface SubmissionPreAuditRow {
  id: string;
  tenant_id: string;
  brand_id: string | null;
  status: string | null;
  qualification: string | null;
  simulated: boolean;
  created_at: string | null;
}

export interface SubmissionsResponse {
  ok: boolean;
  applications: SubmissionApplicationRow[];
  preauditAssessments: SubmissionPreAuditRow[];
  counts: { applications: number; preauditAssessments: number };
}

const EMPTY_SUBMISSIONS: SubmissionsResponse = {
  ok: true,
  applications: [],
  preauditAssessments: [],
  counts: { applications: 0, preauditAssessments: 0 },
};

export async function fetchSubmissions(): Promise<SubmissionsResponse> {
  const functions = supabaseFunctionsBase();
  /* No Supabase (a local dev run): return EMPTY, honestly — never a fabricated submission. */
  if (!functions) return EMPTY_SUBMISSIONS;
  try {
    const res = await apiRequest<SubmissionsResponse>(`${functions}/platform-submissions`);
    return {
      ok: Boolean(res?.ok),
      applications: Array.isArray(res?.applications) ? res.applications : [],
      preauditAssessments: Array.isArray(res?.preauditAssessments) ? res.preauditAssessments : [],
      counts: {
        applications: Array.isArray(res?.applications) ? res.applications.length : 0,
        preauditAssessments: Array.isArray(res?.preauditAssessments) ? res.preauditAssessments.length : 0,
      },
    };
  } catch {
    return { ...EMPTY_SUBMISSIONS, ok: false };
  }
}

/* ── GLOBAL APPEARANCE & SUPER ADMIN OPENROUTER AI KEYS ─────────────────── */

export type LogoShapeMode = 'rounded' | 'circle';

export type AiFeatureId =
  | 'discovery'
  | 'research'
  | 'compliance'
  | 'outreach'
  | 'alert_triage'
  | 'founder_assistant'
  | 'campaign_copy'
  | 'creative_prompt';

export interface OpenRouterModelOptionDto {
  id: string;
  label: string;
  tier: 'free' | 'low_cost' | 'ceiling_flash';
  pricingSummary: string;
  note: string;
}

export interface AiFeaturePublicDto {
  featureId: AiFeatureId;
  name: string;
  workspaceScope: string;
  whereItRuns: string;
  recommendedPaidModel: string;
  recommendedFreeModel: string;
  rationale: string;
  selectedModel: string;
  allowMasterFallback: boolean;
  hasKey: boolean;
  apiKeyMasked: string;
  updatedAt: string;
  lastVerifiedAt: string | null;
  lastVerificationOk: boolean | null;
  lastVerificationMessage: string | null;
  openRouterLabel?: string | null;
  isFreeTierKey?: boolean | null;
}

export interface SuperAdminAiKeysResponse {
  ok: boolean;
  maxPaidModel: string;
  rateLimitNote: string;
  modelOptions: OpenRouterModelOptionDto[];
  hasServerMasterFallback: boolean;
  features: AiFeaturePublicDto[];
}

export async function fetchAppearanceConfig(): Promise<{ ok: boolean; logoShape: LogoShapeMode }> {
  /* §Stage 0.3n — served by Supabase when configured (the static host runs no server). It is a
     PUBLIC read with a safe default, so a failure still yields `rounded`. */
  const functions = supabaseFunctionsBase();
  try {
    const res = await fetch(functions ? `${functions}/platform-appearance` : '/api/appearance');
    if (!res.ok) return { ok: true, logoShape: 'rounded' };
    return (await res.json()) as { ok: boolean; logoShape: LogoShapeMode };
  } catch {
    return { ok: true, logoShape: 'rounded' };
  }
}

export function updateAdminAppearanceConfig(logoShape: LogoShapeMode): Promise<{ ok: boolean; logoShape: LogoShapeMode }> {
  /* §Stage 0.4v — served by Supabase when configured (the same function as the public read). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest<{ ok: boolean; logoShape: LogoShapeMode }>(`${functions}/platform-appearance?action=update`, {
        method: 'PATCH',
        body: JSON.stringify({ logoShape }),
      })
    : apiRequest<{ ok: boolean; logoShape: LogoShapeMode }>('/api/admin/appearance', {
        method: 'PATCH',
        body: JSON.stringify({ logoShape }),
      });
}

export function fetchSuperAdminAiKeys(): Promise<SuperAdminAiKeysResponse> {
  /* §Stage 0.4x — served by Supabase when configured. ONLY the READ is ported: the two WRITE paths
     (`updateSuperAdminAiKey`, `testSuperAdminAiKey`) still call /api and are DELIBERATELY deferred —
     the POST stores an API key and has no settled home, and the test path calls OpenRouter. */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest<SuperAdminAiKeysResponse>(`${functions}/platform-super-admin-ai-keys`)
    : apiRequest<SuperAdminAiKeysResponse>('/api/super-admin/ai-keys');
}

export function updateSuperAdminAiKey(
  featureId: AiFeatureId,
  payload: {
    apiKey?: string;
    clearKey?: boolean;
    selectedModel?: string;
    allowMasterFallback?: boolean;
  }
): Promise<{ ok: boolean; feature: AiFeaturePublicDto; features: AiFeaturePublicDto[] }> {
  /* §Stage 0.4y — served by Supabase when configured. The function writes the NON-SECRET config (the
     chosen model + the fallback flag) and REFUSES a key with the exact remedy, per the OWNER'S DECISION
     (option B: a key is a deployment secret, set outside the app). */
  const functions = supabaseFunctionsBase();
  return functions
    ? apiRequest(
        `${functions}/platform-super-admin-ai-keys?action=update&featureId=${encodeURIComponent(featureId)}`,
        { method: 'POST', body: JSON.stringify(payload) }
      )
    : apiRequest(`/api/super-admin/ai-keys/${encodeURIComponent(featureId)}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
}

export async function testSuperAdminAiKey(
  featureId: AiFeatureId,
  apiKey?: string
): Promise<{
  ok: boolean;
  feature?: AiFeaturePublicDto;
  verification?: { message: string; openRouterLabel?: string | null };
  error?: string;
}> {
  /* §Integrations Phase 5 — routed through the AI seam: in Simulation (the default) NO OpenRouter
     call is made. The dynamic import avoids a static import cycle (the seam imports this module). */
  const { getFeatureAi } = await import('@/lib/ai/featureAi');
  return getFeatureAi().testKey(featureId, apiKey);
}

export async function invokeFeatureAiProxy(payload: {
  featureId: AiFeatureId;
  prompt: string;
  systemPrompt?: string;
}): Promise<{ ok: boolean; model: string; keySource: string; text: string }> {
  /* §Integrations Phase 5 — routed through the AI seam (simulation by default). */
  const { getFeatureAi } = await import('@/lib/ai/featureAi');
  return getFeatureAi().proxy(payload);
}

/* ── §R37 (2026-12-15) — THE APPROVED-ACCOUNTS ADMINISTRATION ────────────────────────────────────
 *
 * The screen that GRANTS the approval `R34`/`R35` enforce. The endpoint is ONE Super-Admin-only Edge
 * Function (`supabase/functions/platform-admin-accounts`, homepage repo): it lists the accounts with the
 * `approved` marker and sets it, with a reason and one audit row per change.
 *
 * THERE IS NO `/api` FALLBACK, DELIBERATELY. Every other function in this file falls back to a local
 * Node route; this one has none, because no local route can reach the Supabase admin API (it needs the
 * service key, which never leaves the server). A fallback would therefore be a route that cannot work —
 * and a call that "succeeds" against nothing is exactly the class of lie this codebase refuses. With no
 * functions base the caller gets a stated refusal instead, and the screen shows its honest error state.
 */
export interface PlatformAccountRow {
  id: string;
  email: string | null;
  role: string;
  tenantId: string | null;
  approved: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
}

export interface PlatformAccountsResponse {
  ok: boolean;
  /** The Supabase project this call actually manages — shown on screen, never assumed. */
  projectRef?: string | null;
  rows: PlatformAccountRow[];
  total?: number;
}

function accountsFunctionBase(): string {
  const functions = functionsBaseForHost();
  if (!functions) {
    throw new Error(
      'ACCOUNTS_UNAVAILABLE — the approved-accounts administration needs the deployed platform functions; this address has none configured.'
    );
  }
  return `${functions}/platform-admin-accounts`;
}

export function fetchPlatformAccounts(): Promise<PlatformAccountsResponse> {
  return apiRequest<PlatformAccountsResponse>(accountsFunctionBase());
}

export function setPlatformAccountApproval(
  userId: string,
  approved: boolean,
  reason: string
): Promise<{
  ok: boolean;
  action?: string;
  auditRecorded?: boolean;
  account?: PlatformAccountRow;
}> {
  return apiRequest(
    `${accountsFunctionBase()}?action=${approved ? 'approve' : 'revoke'}`,
    { method: 'POST', body: JSON.stringify({ userId, reason }) }
  );
}

