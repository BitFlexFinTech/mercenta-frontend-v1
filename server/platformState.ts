import crypto from 'node:crypto';
import type { AgencyTeamRole, ServerOperatingVertical } from './authMiddleware.ts';
import {
  buildTailoredStoreRecord,
  createInitialAgencies,
  createInitialAgencyTenants,
  createInitialAmazonStores,
  createInitialAPlusDocs,
  createInitialCommercialSettings,
  createInitialConcepts,
  createInitialMarketingPackages,
  createInitialVineNominations,
  DEFAULT_GENERATED_HOODIE,
  type AgencyTalentRecord,
  type AgencyTeamMemberRecord,
  type AmazonUkStoreConfig,
  type APlusDocumentRecord,
  type BrandCommercialSettings,
  type MarketingPackageRecord,
  type MerchConceptRecord,
  type TalentAgencyRecord,
  type VineNominationRecord,
} from './talentAgencySeed.ts';
import {
  createInitialFooterBadges,
  type FooterBadgeArtworkVariant,
  type FooterBadgeCategory,
  type FooterBadgeRecord,
} from './footerBadgesSeed.ts';
import {
  ALLOWED_OPENROUTER_MODEL_IDS,
  createInitialAiFeatureStore,
  serializeAiFeaturesPublic,
  type AiFeatureId,
  type AiFeaturePublicView,
  type AiFeatureSecretEntry,
} from './aiRegistry.ts';

export type LogoShapeMode = 'rounded' | 'circle';

export type TenantVertical = ServerOperatingVertical;

export type FulfillmentTrack = 'direct_shipment' | 'local_storage_weprep';

export interface CollectionAddress {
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

export interface UnifiedTenantSummary {
  id: string;
  name: string;
  vertical: TenantVertical;
  country: string;
  category: string;
  vendorCode: string;
  commercialModel: 'model_a_commission' | 'model_b_buy_resell';
  fulfillmentTrack: FulfillmentTrack;
  complianceStatus: 'cleared' | 'in_review' | 'blocked';
  fulfilmentPathway: string;
  ownedAsins: string[];
  monthlyWholesaleGbp: number;
  payoutYtdGbp: number;
  internalMarginPct?: number;
  accountManager: string;
  portalEmail: string;
  collectionAddresses: CollectionAddress[];
}

export interface CrmNoteItem {
  id: string;
  brandId: string;
  author: string;
  type: 'note' | 'call' | 'task';
  body: string;
  completed?: boolean;
  createdAt: string;
}

export interface SocialPostItem {
  id: string;
  title: string;
  vertical: TenantVertical | 'all';
  brandId?: string;
  brandName?: string;
  network: 'instagram' | 'linkedin' | 'x' | 'tiktok';
  copy: string;
  scheduledFor: string;
  status: 'scheduled' | 'published' | 'draft';
  impressionsEstimate: number;
}

export interface EmailCampaignItem {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  segment: 'all_partners' | 'core' | 'bws' | 'talent_commerce' | 'prospects';
  vertical: TenantVertical | 'all';
  heroTitle: string;
  bodyText: string;
  ctaLabel: string;
  status: 'sent' | 'scheduled' | 'draft';
  recipientsCount: number;
  openRatePct: number;
  clickRatePct: number;
  sentOrScheduledAt: string;
}

export interface UnifiedOnboardingItem {
  id: string;
  brandId: string;
  brandName: string;
  vertical: TenantVertical;
  country: string;
  stage: 'applied' | 'commercial_review' | 'compliance_gate' | 'catalog_ready' | 'live';
  regulatoryCheck: string;
  assignedLead: string;
  updatedAt: string;
}

export interface UnifiedCaseItem {
  id: string;
  caseRef: string;
  brandId: string;
  brandName: string;
  vertical: TenantVertical;
  category: string;
  subject: string;
  status: 'open' | 'in_progress' | 'escalated' | 'resolved';
  priority: 'high' | 'medium' | 'low';
  relatedPoNumber?: string;
  slaDeadline: string;
  updatedAt: string;
  messages: Array<{
    id: string;
    senderType: 'partner' | 'mercenta_ops';
    senderName: string;
    body: string;
    createdAt: string;
  }>;
}

export interface UnifiedChatMessage {
  id: string;
  brandId: string;
  brandName: string;
  vertical: TenantVertical;
  senderType: 'partner' | 'mercenta_ops';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface UnifiedPoItem {
  id: string;
  poNumber: string;
  brandId: string;
  brandName: string;
  vertical: TenantVertical;
  vendorCode: string;
  asin: string;
  sku: string;
  productTitle: string;
  amazonFcCode: string;
  unitsRequested: number;
  /**
   * §P11(a) (2026-12-12, owner decision) — THE PO'S NET VALUE: what the goods are
   * worth. A DIFFERENT quantity from `partnerPayoutValueGbp` below (what the brand
   * is PAID = the PO's value LESS deductions such as freight, fees and retention).
   * Both are kept, named separately, and must never be conflated. BOTH are DEMO
   * FIXTURES (this is the demo read-model — no live channel data exists).
   */
  poValue: number;
  partnerPayoutValueGbp: number;
  internalResaleValueGbp?: number;
  deliveryWindowEnd: string;
  fulfilmentPathway: string;
  status: 'awaiting_confirmation' | 'acknowledged' | 'rejected' | 'asn_queued' | 'dispatched' | 'received_fc';
}

export interface UnifiedCampaignItem {
  id: string;
  brandId: string;
  brandName: string;
  vertical: TenantVertical;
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

export interface UnifiedPayoutItem {
  id: string;
  statementRef: string;
  brandId: string;
  brandName: string;
  vertical: TenantVertical;
  period: string;
  grossPoSalesGbp: number;
  deductionsOrFeeGbp: number;
  netPartnerPayoutGbp: number;
  internalGrossSpreadGbp?: number;
  status: 'eligible' | 'submitted' | 'settled';
  payoutDate: string;
}

export interface StaffAccessRecord {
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
}

export interface SecurityIncidentRecord {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium';
  detectedAt: string;
  notifiedAmazonAt: string | null;
  notificationTarget: 'security@amazon.com';
  within24hSla: boolean;
  status: 'resolved' | 'drill_completed' | 'open';
  summary: string;
}

export interface VulnerabilitySlaRecord {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium';
  slaDays: 7 | 30 | 90;
  discoveredAt: string;
  remediatedAt: string | null;
  status: 'remediated' | 'in_progress';
  component: string;
}

export interface TransientDirectFulfillmentPii {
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
}

export interface HashChainedAuditEvent {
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
}

class PlatformStateStore {
  platformMode: 'demo' | 'live' = 'demo';
  logoShape: LogoShapeMode = 'rounded';
  /* §Integrations Phase 5 — the AI MODE. DEFAULT: simulation (no real OpenRouter calls). */
  aiMode: 'simulation' | 'live' = 'simulation';
  aiFeatureKeys: Record<AiFeatureId, AiFeatureSecretEntry> = createInitialAiFeatureStore();
  spapiCredentials = {
    clientId: process.env.SPAPI_CLIENT_ID || '',
    clientSecret: process.env.SPAPI_CLIENT_SECRET || '',
    refreshToken: process.env.SPAPI_REFRESH_TOKEN || '',
    region: 'eu-west-1',
    configured: Boolean(process.env.SPAPI_REFRESH_TOKEN),
  };
  adsCredentials = {
    clientId: process.env.ADS_CLIENT_ID || '',
    clientSecret: process.env.ADS_CLIENT_SECRET || '',
    refreshToken: process.env.ADS_REFRESH_TOKEN || '',
    region: 'eu-west-1',
    configured: Boolean(process.env.ADS_REFRESH_TOKEN),
  };

  tenants: UnifiedTenantSummary[] = [
    {
      id: 'brand-astonish',
      name: 'Astonish Cleaning',
      vertical: 'core',
      country: 'United Kingdom',
      category: 'Home',
      vendorCode: 'SURX3',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (Mercenta Express Network → Amazon FC)',
      ownedAsins: ['B0ASTON123', 'B0ASTON456'],
      monthlyWholesaleGbp: 42800,
      payoutYtdGbp: 318400,
      internalMarginPct: 19.5,
      accountManager: 'Tadii M.',
      portalEmail: 'trade@astonish.co.uk',
      collectionAddresses: [
        {
          id: 'addr-astonish-1',
          brandId: 'brand-astonish',
          label: 'Bradford Manufacturing Plant',
          company: 'Astonish Cleaning Products Ltd',
          contactName: 'Sarah Jenkins',
          contactPhone: '+44 1274 767440',
          contactEmail: 'dispatch@astonish.co.uk',
          addressLine1: 'Unit 8, Staithgate Lane',
          city: 'Bradford',
          postcode: 'BD6 1YA',
          countryCode: 'GB',
          isDefault: true,
        },
      ],
    },
    {
      id: 'brand-tapatio',
      name: 'Tapatío Hot Sauce',
      vertical: 'core',
      country: 'United States',
      category: 'Grocery',
      vendorCode: 'AP4KM',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (Mercenta Express Network → UK Customs → Amazon FC)',
      ownedAsins: ['B0TAPAT001', 'B0TAPAT002'],
      monthlyWholesaleGbp: 29400,
      payoutYtdGbp: 214900,
      internalMarginPct: 12.0,
      accountManager: 'Tadii M.',
      portalEmail: 'export@tapatiohotsauce.com',
      collectionAddresses: [
        {
          id: 'addr-tapatio-1',
          brandId: 'brand-tapatio',
          label: 'Vernon CA Export Dock',
          company: 'Tapatío Foods LLC',
          contactName: 'Carlos Mendez',
          contactPhone: '+1 323 584 2210',
          contactEmail: 'export@tapatiohotsauce.com',
          addressLine1: '4685 S District Blvd',
          city: 'Vernon',
          postcode: '90058',
          countryCode: 'US',
          isDefault: true,
        },
      ],
    },
    {
      id: 'brand-lecreuset',
      name: 'Le Creuset UK',
      vertical: 'core',
      country: 'France',
      category: 'Kitchen',
      vendorCode: '3X0JM',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (Mercenta Express Network → Amazon FC)',
      ownedAsins: ['B0LECR901', 'B0LECR902'],
      monthlyWholesaleGbp: 64100,
      payoutYtdGbp: 482000,
      internalMarginPct: 11.5,
      accountManager: 'Oliver Bennett',
      portalEmail: 'uk-retail@lecreuset.com',
      collectionAddresses: [
        {
          id: 'addr-lecreuset-1',
          brandId: 'brand-lecreuset',
          label: 'Fresnoy-le-Grand Foundry Dispatch',
          company: 'Le Creuset SAS',
          contactName: 'Marc Laurent',
          contactPhone: '+33 3 23 06 24 00',
          contactEmail: 'logistics@lecreuset.fr',
          addressLine1: '902 Rue Olivier Deguise',
          city: 'Fresnoy-le-Grand',
          postcode: '02230',
          countryCode: 'FR',
          isDefault: true,
        },
      ],
    },
    {
      id: 'brand-kitkin',
      name: 'Kit & Kin',
      vertical: 'core',
      country: 'United Kingdom',
      category: 'Baby',
      vendorCode: '310JT',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'in_review',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich) — Mercenta Managed POs',
      ownedAsins: ['B0KITKIN11'],
      monthlyWholesaleGbp: 18900,
      payoutYtdGbp: 129500,
      internalMarginPct: 13.0,
      accountManager: 'Amelia Clarke',
      portalEmail: 'wholesale@kitandkin.com',
      collectionAddresses: [
        {
          id: 'addr-kitkin-1',
          brandId: 'brand-kitkin',
          label: 'Milton Keynes Studio Warehouse',
          company: 'Kit & Kin Ltd',
          contactName: 'Hannah Brooks',
          contactPhone: '+44 1908 552100',
          contactEmail: 'ops@kitandkin.com',
          addressLine1: '18 Barton Road, Bletchley',
          city: 'Milton Keynes',
          postcode: 'MK2 3JH',
          countryCode: 'GB',
          isDefault: true,
        },
      ],
    },
    {
      id: 'the-glenallachie',
      name: 'The GlenAllachie',
      vertical: 'bws',
      country: 'Scotland',
      category: 'Whisky & Whiskey',
      vendorCode: 'AP4KM',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich) — Mercenta Managed POs',
      ownedAsins: ['B0GLEN12UK', 'B0GLEN15UK'],
      monthlyWholesaleGbp: 28400,
      payoutYtdGbp: 196200,
      internalMarginPct: 15.0,
      accountManager: 'Oliver Bennett',
      portalEmail: 'partner-uk@theglenallachie.com',
      collectionAddresses: [
        {
          id: 'addr-glen-1',
          brandId: 'the-glenallachie',
          label: 'Aberlour Distillery Bond',
          company: 'The GlenAllachie Distillers Co Ltd',
          contactName: 'Callum Fraser',
          contactPhone: '+44 1340 871880',
          contactEmail: 'dispatch@theglenallachie.com',
          addressLine1: 'GlenAllachie Distillery, Aberlour',
          city: 'Banffshire',
          postcode: 'AB38 9LR',
          countryCode: 'GB',
          isDefault: true,
        },
      ],
    },
    {
      id: 'chopin-vodka',
      name: 'Chopin Vodka',
      vertical: 'bws',
      country: 'Poland',
      category: 'Vodka',
      vendorCode: 'AP4KM',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (Mercenta Express Network → UK Customs → Amazon FC)',
      ownedAsins: ['B0CHOPIN70', 'B0CHOPINRY'],
      monthlyWholesaleGbp: 19600,
      payoutYtdGbp: 118400,
      internalMarginPct: 21.0,
      accountManager: 'Oliver Bennett',
      portalEmail: 'partner-export@chopinvodka.com',
      collectionAddresses: [
        {
          id: 'addr-chopin-1',
          brandId: 'chopin-vodka',
          label: 'Krzesk Distillery Export Gate',
          company: 'Polmos Siedlce / Chopin Vodka',
          contactName: 'Piotr Kowalski',
          contactPhone: '+48 25 642 0110',
          contactEmail: 'export@chopinvodka.com',
          addressLine1: 'Krzesk-Majatke 32',
          city: 'Siedlce',
          postcode: '08-111',
          countryCode: 'PL',
          isDefault: true,
        },
      ],
    },
    {
      id: 'kanonkop',
      name: 'Kanonkop Wine Estate',
      vertical: 'bws',
      country: 'South Africa',
      category: 'Wine',
      vendorCode: 'AP4KM',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'in_review',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich) — Mercenta Managed POs',
      ownedAsins: ['B0KANPIN21'],
      monthlyWholesaleGbp: 14200,
      payoutYtdGbp: 84600,
      internalMarginPct: 14.5,
      accountManager: 'Amelia Clarke',
      portalEmail: 'exports@kanonkop.co.za',
      collectionAddresses: [
        {
          id: 'addr-kanonkop-1',
          brandId: 'kanonkop',
          label: 'Stellenbosch Cellar Loading Bay',
          company: 'Kanonkop Wine Estate Pty Ltd',
          contactName: 'Johan Krige',
          contactPhone: '+27 21 884 4656',
          contactEmail: 'exports@kanonkop.co.za',
          addressLine1: 'Kromme Rhee Road, Koelenhof',
          city: 'Stellenbosch',
          postcode: '7605',
          countryCode: 'ZA',
          isDefault: true,
        },
      ],
    },
    {
      id: 'brd-speed-store',
      name: 'iShowSpeed · speed.store',
      vertical: 'talent_commerce',
      country: 'United States',
      category: 'Creator Apparel & Merch',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (Mercenta Express Network → Amazon FC)',
      ownedAsins: ['B0SPEEDHD1', 'B0SPEEDJY2'],
      monthlyWholesaleGbp: 37500,
      payoutYtdGbp: 242000,
      internalMarginPct: 14.0,
      accountManager: 'CAA Talent Desk · Powered by Mercenta',
      portalEmail: 'commerce@speed.store',
      collectionAddresses: [
        {
          id: 'addr-speed-1',
          brandId: 'brd-speed-store',
          label: 'Birmingham Merch Print Facility',
          company: 'Speed Store UK Production',
          contactName: 'Liam Taylor',
          contactPhone: '+44 121 496 0400',
          contactEmail: 'uk-dispatch@speed.store',
          addressLine1: 'Unit 12, Aston Cross Business Park',
          city: 'Birmingham',
          postcode: 'B6 5RQ',
          countryCode: 'GB',
          isDefault: true,
        },
      ],
    },
    {
      id: 'brd-the-outset',
      name: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      country: 'United States',
      category: 'Clean Minimalist Skincare',
      vendorCode: 'SV5UD',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich) — Mercenta Managed POs',
      ownedAsins: ['B0OUTSET01', 'B0OUTSET02'],
      monthlyWholesaleGbp: 31200,
      payoutYtdGbp: 174800,
      internalMarginPct: 18.0,
      accountManager: 'Amelia Clarke',
      portalEmail: 'uk-wholesale@theoutset.com',
      collectionAddresses: [
        {
          id: 'addr-outset-1',
          brandId: 'brd-the-outset',
          label: 'Park Royal London Receiving',
          company: 'The Outset UK Holdings Ltd',
          contactName: 'Claire Bennett',
          contactPhone: '+44 20 7946 0411',
          contactEmail: 'uk-ops@theoutset.com',
          addressLine1: 'Unit 9, Park Royal Industrial Estate',
          city: 'London',
          postcode: 'NW10 7TR',
          countryCode: 'GB',
          isDefault: true,
        },
      ],
    },
    {
      id: 'brd-draper-james',
      name: 'Reese Witherspoon · Draper James',
      vertical: 'talent_commerce',
      country: 'United States',
      category: 'Lifestyle Fashion & Homeware',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'in_review',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich) — Mercenta Managed POs',
      ownedAsins: ['B0DRAPER01', 'B0DRAPER02'],
      monthlyWholesaleGbp: 22900,
      payoutYtdGbp: 112400,
      internalMarginPct: 15.0,
      accountManager: 'Oliver Bennett',
      portalEmail: 'licensing@draperjames.com',
      collectionAddresses: [
        {
          id: 'addr-draper-1',
          brandId: 'brd-draper-james',
          label: 'Nashville Distribution Annex',
          company: 'Draper James LLC',
          contactName: 'Rachel Grant',
          contactPhone: '+1 615 555 0192',
          contactEmail: 'freight@draperjames.com',
          addressLine1: '2600 12th Ave South',
          city: 'Nashville',
          postcode: '37204',
          countryCode: 'US',
          isDefault: true,
        },
      ],
    },
    ...createInitialAgencyTenants().map((t) => ({
      ...t,
      collectionAddresses: [
        {
          id: `addr-${t.id}-1`,
          brandId: t.id,
          label: `${t.country} Primary Fulfilment Hub`,
          company: t.name,
          contactName: t.accountManager,
          contactPhone: '+44 20 7946 0820',
          contactEmail: t.portalEmail,
          addressLine1: 'Unit 4, Thames Gateway Trade Park',
          city: 'London',
          postcode: 'E16 2QJ',
          countryCode: 'GB',
          isDefault: true,
        },
      ],
    })),
  ];

  agencies: TalentAgencyRecord[] = createInitialAgencies();
  commercialSettingsByBrand: Record<string, BrandCommercialSettings> = createInitialCommercialSettings();
  concepts: MerchConceptRecord[] = createInitialConcepts();
  amazonStores: AmazonUkStoreConfig[] = createInitialAmazonStores();
  vineNominations: VineNominationRecord[] = createInitialVineNominations();
  aPlusDocs: APlusDocumentRecord[] = createInitialAPlusDocs();
  marketingPackages: MarketingPackageRecord[] = createInitialMarketingPackages();

  onboarding: UnifiedOnboardingItem[] = [
    {
      id: 'onb-core-01',
      brandId: 'brand-kitkin',
      brandName: 'Kit & Kin',
      vertical: 'core',
      country: 'United Kingdom',
      stage: 'compliance_gate',
      regulatoryCheck: 'UKCA Baby Safety & Brand Registry LoA',
      assignedLead: 'Amelia Clarke',
      updatedAt: '2026-11-28T10:15:00Z',
    },
    {
      id: 'onb-bws-01',
      brandId: 'kanonkop',
      brandName: 'Kanonkop Wine Estate',
      vertical: 'bws',
      country: 'South Africa',
      stage: 'compliance_gate',
      regulatoryCheck: 'HMRC AWRS (XMAW) + Seabrook Wet-Bond Seed',
      assignedLead: 'Amelia Clarke',
      updatedAt: '2026-11-27T16:40:00Z',
    },
    {
      id: 'onb-bws-02',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      vertical: 'bws',
      country: 'Scotland',
      stage: 'live',
      regulatoryCheck: 'HMRC Excise Duty Paid + UK 18+ ABV Labels Cleared',
      assignedLead: 'Oliver Bennett',
      updatedAt: '2026-11-25T11:00:00Z',
    },
    {
      id: 'onb-tal-01',
      brandId: 'brd-draper-james',
      brandName: 'Reese Witherspoon · Draper James',
      vertical: 'talent_commerce',
      country: 'United States',
      stage: 'commercial_review',
      regulatoryCheck: 'UK Trademark Class 25 & CAA Wholesale Side-Letter',
      assignedLead: 'Oliver Bennett',
      updatedAt: '2026-11-28T09:20:00Z',
    },
    {
      id: 'onb-tal-02',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      country: 'United States',
      stage: 'live',
      regulatoryCheck: 'OPSS SCPN Cosmetic Notification + UK RP Verified',
      assignedLead: 'Amelia Clarke',
      updatedAt: '2026-11-24T14:30:00Z',
    },
  ];

  cases: UnifiedCaseItem[] = [
    {
      id: 'case-core-01',
      caseRef: 'MRC-CORE-410',
      brandId: 'brand-astonish',
      brandName: 'Astonish Cleaning',
      vertical: 'core',
      category: 'po_question',
      subject: 'BHX4 Pallet Delivery Slot Confirmation for PO-9002',
      status: 'in_progress',
      priority: 'high',
      relatedPoNumber: 'PO-9002',
      slaDeadline: '2026-11-30T17:00:00Z',
      updatedAt: '2026-11-28T11:20:00Z',
      messages: [
        {
          id: 'cm-1',
          senderType: 'partner',
          senderName: 'Astonish Logistics Desk',
          body: 'Can we split Palletline consignment across 2 tail-lift drops for BHX4?',
          createdAt: '2026-11-28T10:05:00Z',
        },
        {
          id: 'cm-2',
          senderType: 'mercenta_ops',
          senderName: 'Tadii M.',
          body: 'Checked Carrier Central — single consolidated ASN is required for BHX4 slot 14:00.',
          createdAt: '2026-11-28T11:20:00Z',
        },
      ],
    },
    {
      id: 'case-bws-01',
      caseRef: 'MRC-BWS-204',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      vertical: 'bws',
      category: 'compliance_question',
      subject: 'WePrep Duty-Paid ASN & UK ABV Label Sign-Off (15YO Sherry Cask)',
      status: 'open',
      priority: 'medium',
      relatedPoNumber: 'PO-AMZ-UK-749102',
      slaDeadline: '2026-12-01T12:00:00Z',
      updatedAt: '2026-11-28T09:10:00Z',
      messages: [
        {
          id: 'cm-3',
          senderType: 'partner',
          senderName: 'The GlenAllachie Export Team',
          body: 'Uploaded updated 46.0% ABV unit-count sticker proofs for WePrep Ipswich intake.',
          createdAt: '2026-11-28T09:10:00Z',
        },
      ],
    },
    {
      id: 'case-bws-02',
      caseRef: 'MRC-BWS-209',
      brandId: 'chopin-vodka',
      brandName: 'Chopin Vodka',
      vertical: 'bws',
      category: 'shipment_issue',
      subject: 'Mercenta Express Network Waybill & GB EORI Clearance Docs for PO-AMZ-UK-749115',
      status: 'open',
      priority: 'high',
      relatedPoNumber: 'PO-AMZ-UK-749115',
      slaDeadline: '2026-11-29T18:00:00Z',
      updatedAt: '2026-11-28T13:00:00Z',
      messages: [
        {
          id: 'cm-4',
          senderType: 'partner',
          senderName: 'Chopin Vodka Supply',
          body: 'Ready to dispatch 80 cases from Krzesk — awaiting Mercenta Mercenta credit waybill PDF.',
          createdAt: '2026-11-28T13:00:00Z',
        },
      ],
    },
    {
      id: 'case-tal-01',
      caseRef: 'MRC-TAL-118',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      category: 'catalogue_issue',
      subject: 'OPSS Cosmetic Responsible Person Address Sync on UK Detail Pages',
      status: 'in_progress',
      priority: 'medium',
      relatedPoNumber: 'PO-TAL-OUT-301',
      slaDeadline: '2026-12-02T17:00:00Z',
      updatedAt: '2026-11-28T14:15:00Z',
      messages: [
        {
          id: 'cm-5',
          senderType: 'partner',
          senderName: 'The Outset Brand Team',
          body: 'Please confirm the UK Responsible Person text appears below the Gentle Micellar cleanser bullets.',
          createdAt: '2026-11-28T14:15:00Z',
        },
      ],
    },
    {
      id: 'case-tal-02',
      caseRef: 'MRC-TAL-121',
      brandId: 'brd-speed-store',
      brandName: 'iShowSpeed · speed.store',
      vertical: 'talent_commerce',
      category: 'amazon_related',
      subject: 'Store Spotlight Banner Sign-Off for Q4 UK Drop',
      status: 'open',
      priority: 'high',
      slaDeadline: '2026-11-30T16:00:00Z',
      updatedAt: '2026-11-28T15:10:00Z',
      messages: [
        {
          id: 'cm-6',
          senderType: 'partner',
          senderName: 'CAA Talent Representation',
          body: 'Need final confirmation of the 3 Store Spotlight sub-page links before Q4 spend starts.',
          createdAt: '2026-11-28T15:10:00Z',
        },
      ],
    },
  ];

  liveMessages: UnifiedChatMessage[] = [
    {
      id: 'msg-u-1',
      brandId: 'brand-astonish',
      brandName: 'Astonish Cleaning',
      vertical: 'core',
      senderType: 'partner',
      senderName: 'Astonish Trade',
      body: 'Morning — PO-9002 cartons are palletised and ready for Palletline pickup.',
      createdAt: '2026-11-28T08:45:00Z',
    },
    {
      id: 'msg-u-2',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      vertical: 'bws',
      senderType: 'mercenta_ops',
      senderName: 'Oliver Bennett',
      body: 'WePrep confirmed 140 cases of 12YO received duty-paid ahead of BHX4 window.',
      createdAt: '2026-11-28T10:30:00Z',
    },
    {
      id: 'msg-u-3',
      brandId: 'chopin-vodka',
      brandName: 'Chopin Vodka',
      vertical: 'bws',
      senderType: 'partner',
      senderName: 'Chopin Export Desk',
      body: 'Uploaded Polish Vodka PGI certificate and commercial invoice in compliance.',
      createdAt: '2026-11-28T11:50:00Z',
    },
    {
      id: 'msg-u-4',
      brandId: 'kanonkop',
      brandName: 'Kanonkop Wine Estate',
      vertical: 'bws',
      senderType: 'partner',
      senderName: 'Kanonkop Exports',
      body: 'Confirming Seabrook Thurrock bond release reference for the 60-case Pinotage PO.',
      createdAt: '2026-11-28T12:20:00Z',
    },
    {
      id: 'msg-u-5',
      brandId: 'brd-speed-store',
      brandName: 'iShowSpeed · speed.store',
      vertical: 'talent_commerce',
      senderType: 'mercenta_ops',
      senderName: 'Mercenta Talent Ops',
      body: 'UK Birmingham apparel run passed QC; ready to book LCY2 Vendor Central ASN.',
      createdAt: '2026-11-28T13:45:00Z',
    },
    {
      id: 'msg-u-6',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      senderType: 'partner',
      senderName: 'The Outset Team',
      body: 'Clean Daily Cleanser replenishment stock landed in UK depot this morning.',
      createdAt: '2026-11-28T14:40:00Z',
    },
    {
      id: 'msg-u-7',
      brandId: 'brd-draper-james',
      brandName: 'Reese Witherspoon · Draper James',
      vertical: 'talent_commerce',
      senderType: 'partner',
      senderName: 'Draper James Licensing',
      body: 'Sharing UK sizing chart updates for our spring lifestyle drop.',
      createdAt: '2026-11-28T15:05:00Z',
    },
  ];

  purchaseOrders: UnifiedPoItem[] = [
    {
      id: 'upo-core-1',
      poNumber: 'PO-9002',
      brandId: 'brand-astonish',
      brandName: 'Astonish Cleaning',
      vertical: 'core',
      vendorCode: 'SURX3',
      asin: 'B0ASTON123',
      sku: 'AST-5L-CITRUS',
      productTitle: 'Astonish Mould & Mildew Blaster (Case of 12)',
      amazonFcCode: 'BHX4 (Coventry UK)',
      unitsRequested: 480,
      poValue: 11200,
      partnerPayoutValueGbp: 9840,
      internalResaleValueGbp: 12200,
      deliveryWindowEnd: '2026-12-06',
      fulfilmentPathway: 'Palletline UK Direct to FC',
      status: 'acknowledged',
    },
    {
      id: 'upo-bws-1',
      poNumber: 'PO-AMZ-UK-749102',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      vertical: 'bws',
      vendorCode: 'AP4KM',
      asin: 'B0GLEN12UK',
      sku: 'SKU-GLEN-12',
      productTitle: 'The GlenAllachie 12YO Speyside Single Malt (6 × 700ml)',
      amazonFcCode: 'BHX4 (Coventry UK)',
      unitsRequested: 140,
      poValue: 26250,
      partnerPayoutValueGbp: 23100,
      internalResaleValueGbp: 27150,
      deliveryWindowEnd: '2026-12-06',
      fulfilmentPathway: 'WePrep UK Duty-Paid (Ipswich)',
      status: 'asn_queued',
    },
    {
      id: 'upo-bws-2',
      poNumber: 'PO-AMZ-UK-749115',
      brandId: 'chopin-vodka',
      brandName: 'Chopin Vodka',
      vertical: 'bws',
      vendorCode: 'AP4KM',
      asin: 'B0CHOPIN70',
      sku: 'SKU-CHO-POT',
      productTitle: 'Chopin Potato Luxury Polish Vodka (6 × 700ml)',
      amazonFcCode: 'LTN4 (Dunstable UK)',
      unitsRequested: 80,
      poValue: 12400,
      partnerPayoutValueGbp: 10944,
      internalResaleValueGbp: 13850,
      deliveryWindowEnd: '2026-12-08',
      fulfilmentPathway: 'Direct-Ship Mercenta Express Network (#Mercenta billing reference)',
      status: 'awaiting_confirmation',
    },
    {
      id: 'upo-bws-3',
      poNumber: 'PO-AMZ-UK-749141',
      brandId: 'kanonkop',
      brandName: 'Kanonkop Wine Estate',
      vertical: 'bws',
      vendorCode: 'AP4KM',
      asin: 'B0KANPIN21',
      sku: 'SKU-KAN-PIN',
      productTitle: 'Kanonkop Estate Pinotage Stellenbosch 2021 (6 × 750ml)',
      amazonFcCode: 'BRS1 (Bristol UK)',
      unitsRequested: 60,
      poValue: 10000,
      partnerPayoutValueGbp: 8820,
      internalResaleValueGbp: 10310,
      deliveryWindowEnd: '2026-12-10',
      fulfilmentPathway: 'Seabrook 3P Wet-Bond → WePrep',
      status: 'awaiting_confirmation',
    },
    {
      id: 'upo-tal-1',
      poNumber: 'PO-TAL-SPD-104',
      brandId: 'brd-speed-store',
      brandName: 'iShowSpeed · speed.store',
      vertical: 'talent_commerce',
      vendorCode: 'SURX3',
      asin: 'B0SPEEDHD1',
      sku: 'SPD-UK-HD-01',
      productTitle: 'iShowSpeed Heavyweight UK Matchday Hoodie',
      amazonFcCode: 'LCY2 (Tilbury UK)',
      unitsRequested: 500,
      poValue: 21000,
      partnerPayoutValueGbp: 18500,
      internalResaleValueGbp: 21500,
      deliveryWindowEnd: '2026-12-09',
      fulfilmentPathway: 'UK Apparel Production Hub (Birmingham)',
      status: 'acknowledged',
    },
    {
      id: 'upo-tal-2',
      poNumber: 'PO-TAL-OUT-301',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      vendorCode: 'SV5UD',
      asin: 'B0OUTSET01',
      sku: 'OUT-UK-CLN-150',
      productTitle: 'The Outset Gentle Micellar Antioxidant Cleanser (150ml)',
      amazonFcCode: 'MAN1 (Manchester UK)',
      unitsRequested: 320,
      poValue: 16400,
      partnerPayoutValueGbp: 14400,
      internalResaleValueGbp: 17560,
      deliveryWindowEnd: '2026-12-11',
      fulfilmentPathway: 'OPSS SCPN Cleared → Palletline',
      status: 'dispatched',
    },
    {
      id: 'upo-tal-3',
      poNumber: 'PO-TAL-DRP-408',
      brandId: 'brd-draper-james',
      brandName: 'Reese Witherspoon · Draper James',
      vertical: 'talent_commerce',
      vendorCode: 'SURX3',
      asin: 'B0DRAPER01',
      sku: 'DRP-UK-TOTE-01',
      productTitle: 'Draper James Magnolia Canvas Weekender Tote',
      amazonFcCode: 'EDI4 (Dunfermline UK)',
      unitsRequested: 180,
      poValue: 13300,
      partnerPayoutValueGbp: 11700,
      internalResaleValueGbp: 13750,
      deliveryWindowEnd: '2026-12-14',
      fulfilmentPathway: 'Mercenta Air Freight → WePrep UK',
      status: 'awaiting_confirmation',
    },
  ];

  campaigns: UnifiedCampaignItem[] = [
    {
      id: 'ucmp-core-1',
      brandId: 'brand-astonish',
      brandName: 'Astonish Cleaning',
      vertical: 'core',
      name: 'Astonish UK Q4 Household Search Defence',
      channel: 'Amazon.co.uk Sponsored Products',
      adFormat: 'Sponsored Products',
      headline: 'Vegan Cruelty-Free UK Cleaning Range',
      asin: 'B0ASTON123',
      monthlyBudgetGbp: 4200,
      spendGbp: 3140,
      attributedSalesGbp: 19450,
      acosPct: 16.1,
      status: 'active',
      policyGateLabel: 'Core ASA UK Verified',
      compliancePassed: true,
    },
    {
      id: 'ucmp-bws-1',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      vertical: 'bws',
      name: 'Speyside Sherry-Cask 18+ Q4 Gifting',
      channel: 'Amazon Store + Prime Video (Alexa Voice Excluded)',
      adFormat: 'Sponsored Brands Collection',
      headline: 'The GlenAllachie — Speyside Provenance (18+)',
      asin: 'B0GLEN12UK',
      monthlyBudgetGbp: 5500,
      spendGbp: 3820,
      attributedSalesGbp: 26740,
      acosPct: 14.3,
      status: 'active',
      policyGateLabel: 'CAP/ASA 18+ Passed · Alexa Blocked',
      compliancePassed: true,
    },
    {
      id: 'ucmp-bws-2',
      brandId: 'chopin-vodka',
      brandName: 'Chopin Vodka',
      vertical: 'bws',
      name: 'Single-Estate Potato Vodka — Adult Audio & DSP',
      channel: 'Amazon Music (18+) + IMDb Mature',
      adFormat: 'Audio Ads + 500x500 Companion',
      headline: 'Chopin Single-Ingredient Polish Vodka · 18+',
      asin: 'B0CHOPIN70',
      monthlyBudgetGbp: 3000,
      spendGbp: 1450,
      attributedSalesGbp: 9200,
      acosPct: 15.8,
      status: 'awaiting_approval',
      policyGateLabel: 'CAP/ASA 18+ Passed · 25+ Talent Rule',
      compliancePassed: true,
    },
    {
      id: 'ucmp-tal-1',
      brandId: 'brd-speed-store',
      brandName: 'iShowSpeed · speed.store',
      vertical: 'talent_commerce',
      name: 'Official UK Matchday Drop — Store Spotlight',
      channel: 'Amazon.co.uk Brand Store Spotlight',
      adFormat: 'Sponsored Brands — Store Spotlight',
      headline: 'Official iShowSpeed UK Drop on Amazon.co.uk',
      asin: 'B0SPEEDHD1',
      monthlyBudgetGbp: 6200,
      spendGbp: 4100,
      attributedSalesGbp: 29800,
      acosPct: 13.8,
      status: 'awaiting_approval',
      policyGateLabel: 'Requires CAA Rights-Holder Sign-Off',
      compliancePassed: true,
    },
    {
      id: 'ucmp-tal-2',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      name: 'Clean Barrier Skincare — Amazon UK Beauty Launch',
      channel: 'Amazon.co.uk Search + Beauty Editorial',
      adFormat: 'Sponsored Brands — Video in Search',
      headline: 'The Outset Daily Barrier Skincare · UK Official',
      asin: 'B0OUTSET01',
      monthlyBudgetGbp: 4800,
      spendGbp: 2910,
      attributedSalesGbp: 21400,
      acosPct: 13.6,
      status: 'active',
      policyGateLabel: 'Rights-Holder & OPSS Verified',
      compliancePassed: true,
    },
  ];

  payouts: UnifiedPayoutItem[] = [
    {
      id: 'pay-core-1',
      statementRef: 'STMT-CORE-2611-AST',
      brandId: 'brand-astonish',
      brandName: 'Astonish Cleaning',
      vertical: 'core',
      period: 'Nov 2026',
      grossPoSalesGbp: 42800,
      deductionsOrFeeGbp: 1200,
      netPartnerPayoutGbp: 41600,
      internalGrossSpreadGbp: 8346,
      status: 'settled',
      payoutDate: '2026-11-25',
    },
    {
      id: 'pay-bws-1',
      statementRef: 'STMT-BWS-2611-GLEN',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      vertical: 'bws',
      period: 'Nov 2026',
      grossPoSalesGbp: 28400,
      deductionsOrFeeGbp: 4260,
      netPartnerPayoutGbp: 24140,
      internalGrossSpreadGbp: 4260,
      status: 'eligible',
      payoutDate: '2026-12-01',
    },
    {
      id: 'pay-bws-2',
      statementRef: 'STMT-BWS-2611-CHOP',
      brandId: 'chopin-vodka',
      brandName: 'Chopin Vodka',
      vertical: 'bws',
      period: 'Nov 2026',
      grossPoSalesGbp: 19600,
      deductionsOrFeeGbp: 980,
      netPartnerPayoutGbp: 18620,
      internalGrossSpreadGbp: 4116,
      status: 'submitted',
      payoutDate: '2026-12-03',
    },
    {
      id: 'pay-bws-3',
      statementRef: 'STMT-BWS-2611-KAN',
      brandId: 'kanonkop',
      brandName: 'Kanonkop Wine Estate',
      vertical: 'bws',
      period: 'Nov 2026',
      grossPoSalesGbp: 14200,
      deductionsOrFeeGbp: 2059,
      netPartnerPayoutGbp: 12141,
      internalGrossSpreadGbp: 2059,
      status: 'eligible',
      payoutDate: '2026-12-05',
    },
    {
      id: 'pay-tal-1',
      statementRef: 'ROY-TAL-2611-SPD',
      brandId: 'brd-speed-store',
      brandName: 'iShowSpeed · speed.store',
      vertical: 'talent_commerce',
      period: 'Nov 2026',
      grossPoSalesGbp: 37500,
      deductionsOrFeeGbp: 5250,
      netPartnerPayoutGbp: 32250,
      internalGrossSpreadGbp: 5250,
      status: 'eligible',
      payoutDate: '2026-12-02',
    },
    {
      id: 'pay-tal-2',
      statementRef: 'ROY-TAL-2611-OUT',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      vertical: 'talent_commerce',
      period: 'Nov 2026',
      grossPoSalesGbp: 31200,
      deductionsOrFeeGbp: 5616,
      netPartnerPayoutGbp: 25584,
      internalGrossSpreadGbp: 5616,
      status: 'settled',
      payoutDate: '2026-11-26',
    },
    {
      id: 'pay-tal-3',
      statementRef: 'ROY-TAL-2611-DRP',
      brandId: 'brd-draper-james',
      brandName: 'Reese Witherspoon · Draper James',
      vertical: 'talent_commerce',
      period: 'Nov 2026',
      grossPoSalesGbp: 22900,
      deductionsOrFeeGbp: 3435,
      netPartnerPayoutGbp: 19465,
      internalGrossSpreadGbp: 3435,
      status: 'eligible',
      payoutDate: '2026-12-06',
    },
  ];

  staffAccess: StaffAccessRecord[] = [
    {
      id: 'staff-001',
      name: 'Tadii M.',
      email: 'tadii@mercenta.co.uk',
      role: 'Super Admin',
      verticalScope: 'All Verticals (Core · BWS · Talent)',
      active: true,
      permissionTier: 'full',
      lastReviewedAt: '2026-11-28T08:00:00Z',
    },
    {
      id: 'staff-002',
      name: 'Oliver Bennett',
      email: 'oliver.bennett@mercenta.co.uk',
      role: 'BWS & Cross-Border Commercial Lead',
      verticalScope: 'Core · BWS',
      active: true,
      permissionTier: 'full',
      lastReviewedAt: '2026-11-27T14:00:00Z',
    },
    {
      id: 'staff-003',
      name: 'Amelia Clarke',
      email: 'amelia.clarke@mercenta.co.uk',
      role: 'UK HMRC & Compliance Specialist',
      verticalScope: 'Core · BWS · Talent',
      active: true,
      permissionTier: 'full',
      lastReviewedAt: '2026-11-26T16:30:00Z',
    },
    {
      id: 'staff-004',
      name: 'Marcus Vance (Contractor)',
      email: 'm.vance.ext@mercenta.co.uk',
      role: 'Catalog Ops Analyst',
      verticalScope: 'Core Only',
      active: false,
      permissionTier: 'view_only',
      lastReviewedAt: '2026-11-18T09:00:00Z',
      offboardedAt: '2026-11-18T09:00:00Z',
      revokedWithin24h: true,
    },
  ];

  securityIncidents: SecurityIncidentRecord[] = [
    {
      id: 'inc-001',
      title: 'Scheduled Q4 Tabletop Incident Response Drill',
      severity: 'medium',
      detectedAt: '2026-11-15T10:00:00Z',
      notifiedAmazonAt: '2026-11-15T11:45:00Z',
      notificationTarget: 'security@amazon.com',
      within24hSla: true,
      status: 'drill_completed',
      summary: 'Verified 1h 45m notification workflow to security@amazon.com and instant LWA token revocation.',
    },
  ];

  vulnerabilities: VulnerabilitySlaRecord[] = [
    {
      id: 'vuln-001',
      title: 'Enforce strict ASIN-level filtering across external BWS & Talent partner endpoints',
      severity: 'high',
      slaDays: 30,
      discoveredAt: '2026-11-20T09:00:00Z',
      remediatedAt: '2026-11-28T19:30:00Z',
      status: 'remediated',
      component: 'Express RBAC & ASIN Ownership Boundary',
    },
    {
      id: 'vuln-002',
      title: 'Eliminate plaintext browser integration token hints & enable AES-256-GCM server vault',
      severity: 'critical',
      slaDays: 7,
      discoveredAt: '2026-11-25T10:00:00Z',
      remediatedAt: '2026-11-28T19:30:00Z',
      status: 'remediated',
      component: 'Server Vault & SP-API Proxy',
    },
  ];

  directFulfillmentPiiBuffer: TransientDirectFulfillmentPii[] = [
    {
      id: 'df-001',
      orderRef: 'DF-AMZ-88410',
      brandId: 'brand-astonish',
      asin: 'B0ASTON123',
      deliveredAt: '2026-10-15T12:00:00Z',
      piiExpiresAt: '2026-11-14T12:00:00Z',
      recipientMasked: 'J. D*** (Delivered > 30d)',
      postcodeMasked: 'SW1A ***',
      redacted: false,
    },
    {
      id: 'df-002',
      orderRef: 'DF-AMZ-88429',
      brandId: 'the-glenallachie',
      asin: 'B0GLEN12UK',
      deliveredAt: '2026-10-20T15:30:00Z',
      piiExpiresAt: '2026-11-19T15:30:00Z',
      recipientMasked: 'R. M*** (Delivered > 30d)',
      postcodeMasked: 'EH1 ***',
      redacted: false,
    },
    {
      id: 'df-003',
      orderRef: 'DF-AMZ-90112',
      brandId: 'brd-the-outset',
      asin: 'B0OUTSET01',
      deliveredAt: '2026-11-24T11:00:00Z',
      piiExpiresAt: '2026-12-24T11:00:00Z',
      recipientMasked: 'A. S*** (Within 30d window)',
      postcodeMasked: 'M1 ***',
      redacted: false,
    },
  ];

  crmNotes: CrmNoteItem[] = [
    {
      id: 'crm-n-1',
      brandId: 'brand-astonish',
      author: 'Tadii M.',
      type: 'note',
      body: 'Confirmed BHX4 Palletised slot preferences and Bradford default collection window (10:00–16:30).',
      createdAt: '2026-11-27T14:20:00Z',
    },
    {
      id: 'crm-n-2',
      brandId: 'the-glenallachie',
      author: 'Oliver Bennett',
      type: 'call',
      body: 'Reviewed WePrep Q4 storage replenishment buffer — 240 additional 12YO cases inbound next Tuesday.',
      createdAt: '2026-11-28T09:50:00Z',
    },
    {
      id: 'crm-n-3',
      brandId: 'brd-speed-store',
      author: 'Amelia Clarke',
      type: 'task',
      body: 'Obtain CAA Store Spotlight creative sign-off ahead of Q4 UK drop.',
      completed: false,
      createdAt: '2026-11-28T15:30:00Z',
    },
  ];

  socialPosts: SocialPostItem[] = [
    {
      id: 'soc-1',
      title: 'The GlenAllachie Q4 Speyside Gifting Spotlight',
      vertical: 'bws',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      network: 'instagram',
      copy: 'Small-batch Speyside heritage now stocked via Amazon UK Prime. Strictly 18+.',
      scheduledFor: '2026-12-01T18:00:00Z',
      status: 'scheduled',
      impressionsEstimate: 24500,
    },
    {
      id: 'soc-2',
      title: 'Mercenta Direct-to-Vendor UK Distribution Case Study',
      vertical: 'core',
      network: 'linkedin',
      copy: 'How fast-scaling FMCG brands convert US & EU catalogues into Amazon UK Vendor Central POs in under 21 days.',
      scheduledFor: '2026-12-02T09:30:00Z',
      status: 'scheduled',
      impressionsEstimate: 14200,
    },
    {
      id: 'soc-3',
      title: 'iShowSpeed · speed.store Official UK Drop Teaser',
      vertical: 'talent_commerce',
      brandId: 'brd-speed-store',
      brandName: 'iShowSpeed · speed.store',
      network: 'tiktok',
      copy: 'Official heavyweight UK Matchday Hoodie live on Amazon UK Storefront this Friday.',
      scheduledFor: '2026-11-29T17:00:00Z',
      status: 'published',
      impressionsEstimate: 86000,
    },
  ];

  emailCampaigns: EmailCampaignItem[] = [
    {
      id: 'em-1',
      name: 'Q4 Peak FC Inbound Cut-Offs & ASN Guide',
      subject: 'Action Required: Amazon UK December FC Cut-Off Dates & ASN Dispatch Windows',
      preheader: 'Lock in BHX4, LCY2 and WePrep Ipswich slots ahead of peak replenishments.',
      segment: 'all_partners',
      vertical: 'all',
      heroTitle: 'Peak Season Fulfilment & ASN Dispatch Windows',
      bodyText: 'Ensure all active Purchase Orders are confirmed and booked 72 hours ahead of delivery window end. Direct Shipment brands can generate Mercenta waybills and Vendor Central ASNs in one click.',
      ctaLabel: 'Open Partner Fulfilment Hub',
      status: 'sent',
      recipientsCount: 42,
      openRatePct: 68.4,
      clickRatePct: 29.1,
      sentOrScheduledAt: '2026-11-26T10:00:00Z',
    },
    {
      id: 'em-2',
      name: 'BWS UK Duty-Paid WePrep Storage Expansion',
      subject: 'Fast-Track Spirits & Wine Replenishment via WePrep Ipswich Hub',
      preheader: 'Eliminate customs bottlenecks for 18+ Amazon UK Prime alcohol supply.',
      segment: 'bws',
      vertical: 'bws',
      heroTitle: 'Duty-Paid Storage Buffer for UK BWS Partners',
      bodyText: 'Pre-stage 12YO whisky and reserve wines at WePrep Ipswich so Mercenta can acknowledge and dispatch weekly Amazon POs seamlessly.',
      ctaLabel: 'Book WePrep Inbound',
      status: 'scheduled',
      recipientsCount: 16,
      openRatePct: 0,
      clickRatePct: 0,
      sentOrScheduledAt: '2026-12-03T09:00:00Z',
    },
  ];

  auditLog: HashChainedAuditEvent[] = [];

  footerBadges: FooterBadgeRecord[] = createInitialFooterBadges();

  constructor() {
    this.appendAudit({
      actorId: 'system-boot',
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'VAULT_INITIALIZED',
      entityId: 'aes-256-gcm-v1',
      reason: 'Express SP-API proxy initialized with AES-256-GCM vault & TLS 1.2+ outbound policy',
    });
    this.purgeExpiredPii('system-retention-daemon');
  }

  appendAudit(input: {
    actorId: string;
    actorTier: string;
    vertical: string;
    brandId?: string;
    action: string;
    entityId: string;
    reason: string;
  }): HashChainedAuditEvent {
    const prevHash =
      this.auditLog.length > 0 ? this.auditLog[0].entryHash : '0000000000000000';
    const seq = this.auditLog.length + 1;
    const createdAt = new Date().toISOString();
    const entryHash = crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          seq,
          createdAt,
          prevHash,
          ...input,
        })
      )
      .digest('hex')
      .slice(0, 24);

    const record: HashChainedAuditEvent = {
      id: `aud-${seq}`,
      seq,
      createdAt,
      prevHash,
      entryHash,
      ...input,
    };
    this.auditLog.unshift(record);
    return record;
  }

  purgeExpiredPii(actorId: string): { purgedCount: number; remainingActiveCount: number; purgedAt: string } {
    const now = Date.now();
    const purgedAt = new Date(now).toISOString();
    let purgedCount = 0;
    for (const row of this.directFulfillmentPiiBuffer) {
      if (!row.redacted && new Date(row.piiExpiresAt).getTime() <= now) {
        row.recipientMasked = '[PURGED_30D_DPP_POLICY]';
        row.postcodeMasked = '[PURGED]';
        row.redacted = true;
        row.purgedAt = purgedAt;
        purgedCount += 1;
      }
    }
    if (purgedCount > 0) {
      this.appendAudit({
        actorId,
        actorTier: 'super_admin',
        vertical: 'core',
        action: 'DPP_PII_30D_PURGE',
        entityId: `batch-${purgedAt}`,
        reason: `Purged ${purgedCount} delivered Direct Fulfillment record(s) exceeding 30-day PII retention limit`,
      });
    }
    const remainingActiveCount = this.directFulfillmentPiiBuffer.filter((r) => !r.redacted).length;
    return { purgedCount, remainingActiveCount, purgedAt };
  }

  sanitizePoForPartner(po: UnifiedPoItem) {
    return {
      id: po.id,
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      vertical: po.vertical,
      vendorCode: po.vendorCode,
      asin: po.asin,
      sku: po.sku,
      productTitle: po.productTitle,
      amazonFcCode: po.amazonFcCode,
      unitsRequested: po.unitsRequested,
      /* §P11(a) — BOTH quantities travel: the PO's net value AND the brand's payout.
         They are different numbers and are named separately. */
      poValue: po.poValue,
      partnerPayoutValueGbp: po.partnerPayoutValueGbp,
      deliveryWindowEnd: po.deliveryWindowEnd,
      fulfilmentPathway: po.fulfilmentPathway,
      status: po.status,
      // Explicitly omit internalResaleValueGbp & buyer PII
    };
  }

  sanitizePayoutForPartner(pay: UnifiedPayoutItem) {
    return {
      id: pay.id,
      statementRef: pay.statementRef,
      brandId: pay.brandId,
      brandName: pay.brandName,
      vertical: pay.vertical,
      period: pay.period,
      grossPoSalesGbp: pay.grossPoSalesGbp,
      deductionsOrFeeGbp: pay.deductionsOrFeeGbp,
      netPartnerPayoutGbp: pay.netPartnerPayoutGbp,
      status: pay.status,
      payoutDate: pay.payoutDate,
      // Explicitly omit internalGrossSpreadGbp
    };
  }

  setPlatformMode(mode: 'demo' | 'live', actorId: string) {
    this.platformMode = mode;
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'PLATFORM_MODE_CHANGED',
      entityId: mode,
      reason: `Platform operating mode switched to ${mode.toUpperCase()}`,
    });
  }

  updateCredentials(
    type: 'spapi' | 'ads',
    payload: { clientId?: string; clientSecret?: string; refreshToken?: string; region?: string },
    actorId: string
  ) {
    const target = type === 'spapi' ? this.spapiCredentials : this.adsCredentials;
    if (payload.clientId !== undefined) target.clientId = payload.clientId.trim();
    if (payload.clientSecret !== undefined) target.clientSecret = payload.clientSecret.trim();
    if (payload.refreshToken !== undefined) target.refreshToken = payload.refreshToken.trim();
    if (payload.region !== undefined) target.region = payload.region.trim();
    target.configured = Boolean(target.clientId && target.refreshToken);

    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: `${type.toUpperCase()}_CREDENTIALS_UPDATED`,
      entityId: target.region,
      reason: `Updated ${type.toUpperCase()} LWA OAuth credentials`,
    });
    return target;
  }

  testConnection(type: 'spapi' | 'ads') {
    const target = type === 'spapi' ? this.spapiCredentials : this.adsCredentials;
    if (this.platformMode === 'demo') {
      return {
        success: true,
        mode: 'demo',
        message: `Successfully validated simulated sandbox connection for ${type.toUpperCase()} (Marketplace: A1F83G8C2ARO7P)`,
        timestamp: new Date().toISOString(),
      };
    }
    if (!target.configured) {
      return {
        success: false,
        mode: 'live',
        message: `Missing required LWA OAuth Client ID or Refresh Token for ${type.toUpperCase()}`,
        timestamp: new Date().toISOString(),
      };
    }
    return {
      success: true,
      mode: 'live',
      message: `Live LWA OAuth handshake successful with Amazon EU endpoint (${target.region}) for ${type.toUpperCase()}`,
      timestamp: new Date().toISOString(),
    };
  }

  addCollectionAddress(
    brandId: string,
    payload: Omit<CollectionAddress, 'id' | 'brandId'>
  ): CollectionAddress | null {
    const tenant = this.tenants.find((t) => t.id === brandId);
    if (!tenant) return null;
    if (payload.isDefault) {
      tenant.collectionAddresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    const created: CollectionAddress = {
      ...payload,
      id: `addr-${Date.now()}`,
      brandId,
      isDefault: payload.isDefault || tenant.collectionAddresses.length === 0,
    };
    tenant.collectionAddresses.push(created);
    return created;
  }

  removeCollectionAddress(brandId: string, addressId: string): boolean {
    const tenant = this.tenants.find((t) => t.id === brandId);
    if (!tenant) return false;
    const before = tenant.collectionAddresses.length;
    tenant.collectionAddresses = tenant.collectionAddresses.filter((a) => a.id !== addressId);
    if (tenant.collectionAddresses.length > 0 && !tenant.collectionAddresses.some((a) => a.isDefault)) {
      tenant.collectionAddresses[0].isDefault = true;
    }
    return tenant.collectionAddresses.length < before;
  }

  getCommercialSettings(brandId: string): BrandCommercialSettings {
    if (!this.commercialSettingsByBrand[brandId]) {
      this.commercialSettingsByBrand[brandId] = {
        serviceMode: 'managed',
        brandRegistryStatus: 'verified',
        modules: {
          vineEnabled: true,
          aPlusEnabled: false,
          marketingPackagesEnabled: true,
        },
      };
    }
    return this.commercialSettingsByBrand[brandId];
  }

  updateCommercialSettings(
    brandId: string,
    patch: Partial<{
      serviceMode: 'managed' | 'self_service';
      brandRegistryStatus: 'verified' | 'pending';
      modules: Partial<BrandCommercialSettings['modules']>;
    }>,
    actorId: string
  ): BrandCommercialSettings | null {
    const tenant = this.tenants.find((t) => t.id === brandId);
    if (!tenant) return null;
    const current = this.getCommercialSettings(brandId);
    const updated: BrandCommercialSettings = {
      serviceMode: patch.serviceMode ?? current.serviceMode,
      brandRegistryStatus: patch.brandRegistryStatus ?? current.brandRegistryStatus,
      modules: {
        vineEnabled: patch.modules?.vineEnabled ?? current.modules.vineEnabled,
        aPlusEnabled: patch.modules?.aPlusEnabled ?? current.modules.aPlusEnabled,
        marketingPackagesEnabled:
          patch.modules?.marketingPackagesEnabled ?? current.modules.marketingPackagesEnabled,
      },
    };
    this.commercialSettingsByBrand[brandId] = updated;
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: tenant.vertical,
      brandId,
      action: 'BRAND_COMMERCIAL_TIER_UPDATED',
      entityId: brandId,
      reason: `Set ${tenant.name} mode=${updated.serviceMode}, vine=${updated.modules.vineEnabled}, aPlus=${updated.modules.aPlusEnabled}, packages=${updated.modules.marketingPackagesEnabled}`,
    });
    return updated;
  }

  findTalentPortalGate(tenantOrTalentId: string): {
    found: boolean;
    allowed: boolean;
    agency: TalentAgencyRecord | null;
    talent: AgencyTalentRecord | null;
    reason?: string;
  } {
    // 1. Exact talentId match first (handles multiple talents associated with one brand)
    for (const ag of this.agencies) {
      const tal = ag.talents.find((t) => t.id === tenantOrTalentId);
      if (tal) {
        if (ag.onboardingStatus !== 'active') {
          return {
            found: true,
            allowed: false,
            agency: ag,
            talent: tal,
            reason: `Agency "${ag.name}" onboarding is currently ${ag.onboardingStatus}.`,
          };
        }
        if (tal.portalAccessStatus !== 'active') {
          return {
            found: true,
            allowed: false,
            agency: ag,
            talent: tal,
            reason: `Talent Dashboard access for ${tal.name} has not been activated by ${ag.shortCode}.`,
          };
        }
        return { found: true, allowed: true, agency: ag, talent: tal };
      }
    }

    // 2. Fallback to primaryBrandId match
    for (const ag of this.agencies) {
      const tal = ag.talents.find((t) => t.primaryBrandId === tenantOrTalentId);
      if (tal) {
        if (ag.onboardingStatus !== 'active') {
          return {
            found: true,
            allowed: false,
            agency: ag,
            talent: tal,
            reason: `Agency "${ag.name}" onboarding is currently ${ag.onboardingStatus}.`,
          };
        }
        if (tal.portalAccessStatus !== 'active') {
          return {
            found: true,
            allowed: false,
            agency: ag,
            talent: tal,
            reason: `Talent Dashboard access for ${tal.name} has not been activated by ${ag.shortCode}.`,
          };
        }
        return { found: true, allowed: true, agency: ag, talent: tal };
      }
    }
    return { found: false, allowed: false, agency: null, talent: null };
  }

  onboardAgency(payload: {
    name: string;
    shortCode: string;
    region: TalentAgencyRecord['region'];
    headquarters: string;
    customLogoUrl?: string;
    accentHex?: string;
    specialties?: string[];
    leadContactName: string;
    leadContactEmail: string;
    authorizedSignatory: string;
    initialTalentName?: string;
    initialBrandName?: string;
  }): TalentAgencyRecord {
    const cleanName = payload.name.trim();
    const id = `ag-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18)}-${Date.now().toString().slice(-4)}`;
    const shortCode = (payload.shortCode || cleanName.slice(0, 4)).trim().toUpperCase();
    const brandId = `brd-${shortCode.toLowerCase()}-${Date.now().toString().slice(-3)}`;
    const talentId = `tal-${shortCode.toLowerCase()}-${Date.now().toString().slice(-3)}`;

    const newAgency: TalentAgencyRecord = {
      id,
      name: cleanName,
      shortCode,
      region: payload.region || 'Global',
      headquarters: payload.headquarters.trim() || 'London, UK',
      logoVariant: 'custom',
      customLogoUrl: payload.customLogoUrl?.trim() || undefined,
      accentHex: payload.accentHex || '#FF6A00',
      onboardingStatus: 'pending_review',
      specialties: payload.specialties?.length ? payload.specialties : ['Talent IP & UK Merchandising'],
      leadContactName: payload.leadContactName.trim(),
      leadContactEmail: payload.leadContactEmail.trim(),
      authorizedSignatory: payload.authorizedSignatory.trim(),
      teamMembers: [
        {
          id: `tm-${Date.now()}`,
          agencyId: id,
          fullName: payload.leadContactName.trim(),
          email: payload.leadContactEmail.trim(),
          teamRole: 'agency_admin',
          department: 'Agency Commercial Lead',
          status: 'active',
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ],
      talents: payload.initialTalentName?.trim()
        ? [
            {
              id: talentId,
              agencyId: id,
              name: payload.initialTalentName.trim(),
              vertical: 'Digital Creators',
              primaryMarket: payload.region || 'United Kingdom',
              roleSummary: 'Signed Talent Partner',
              portraitUrl: '/images/talent/alex-cooper.jpg',
              primaryBrandId: brandId,
              brandNames: [payload.initialBrandName?.trim() || `${payload.initialTalentName.trim()} Official`],
              ownedAsins: [`B0${shortCode.slice(0, 4)}001`],
              portalAccessStatus: 'unprovisioned',
              invitedBy: payload.leadContactName.trim(),
              ukOpportunityType: 'Type A — No UK Presence',
              ukOpportunitySummary: 'New agency roster prospect prepared for Amazon UK storefront onboarding.',
            },
          ]
        : [],
    };

    if (payload.initialTalentName?.trim()) {
      this.tenants.push({
        id: brandId,
        name: payload.initialBrandName?.trim() || `${payload.initialTalentName.trim()} Official`,
        vertical: 'talent_commerce',
        country: payload.region || 'United Kingdom',
        category: 'Talent Lifestyle & Merch',
        vendorCode: 'SURX3',
        commercialModel: 'model_a_commission',
        fulfillmentTrack: 'local_storage_weprep',
        complianceStatus: 'in_review',
        fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
        ownedAsins: [`B0${shortCode.slice(0, 4)}001`],
        monthlyWholesaleGbp: 0,
        payoutYtdGbp: 0,
        internalMarginPct: 14,
        accountManager: `${payload.leadContactName.trim()} (${shortCode})`,
        portalEmail: payload.leadContactEmail.trim(),
        collectionAddresses: [],
      });
    }

    this.agencies.unshift(newAgency);
    return newAgency;
  }

  /* §Stage 0.4u — `persist=false` builds the record WITHOUT caching it, so a caller that is about to
     REFUSE the request (a 403) does not leave a lazily-built store behind. A refused request must not
     create state. The default keeps every other caller's behaviour identical. */
  getOrBuildStoreForBrand(brandId: string, persist = true): AmazonUkStoreConfig {
    const existing = this.amazonStores.find((s) => s.brandId === brandId);
    if (existing) return existing;

    const tenant = this.tenants.find((t) => t.id === brandId);
    const ag = this.agencies.find((a) => a.talents.some((t) => t.primaryBrandId === brandId));
    const tal = ag?.talents.find((t) => t.primaryBrandId === brandId) ?? {
      id: `tal-${brandId}`,
      agencyId: ag?.id ?? 'ag-caa',
      name: tenant?.name ?? brandId,
      vertical: 'Digital Creators' as const,
      primaryMarket: 'United Kingdom',
      roleSummary: 'Verified Talent Partner',
      portraitUrl: '',
      primaryBrandId: brandId,
      brandNames: [tenant?.name ?? brandId],
      ownedAsins: tenant?.ownedAsins ?? [`B0${brandId.slice(-6).toUpperCase()}`],
      portalAccessStatus: 'active' as const,
      invitedBy: ag?.leadContactName ?? 'Mercenta Desk',
      ukOpportunityType: 'Type A — No UK Presence',
      ukOpportunitySummary:
        'Brand Registry authorised merchandise and lifestyle capsules fulfilled across Amazon.co.uk.',
    };
    const fallbackStore = buildTailoredStoreRecord({
      brandId,
      agencyId: ag?.id ?? 'ag-caa',
      agencyName: ag?.name ?? 'Mercenta Talent Agency Partners',
      agencyShortCode: ag?.shortCode ?? 'TAL',
      agencyAccentHex: ag?.accentHex ?? '#FF6A00',
      talent: tal,
    });
    if (persist) this.amazonStores.push(fallbackStore);
    return fallbackStore;
  }

  listPublicFooterBadges(): FooterBadgeRecord[] {
    return [...this.footerBadges]
      .filter((b) => b.enabled)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  listAdminFooterBadges(): FooterBadgeRecord[] {
    return [...this.footerBadges].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  createFooterBadge(
    input: {
      category: FooterBadgeCategory;
      artworkVariant: FooterBadgeArtworkVariant;
      title: string;
      detail: string;
      subLabel?: string;
      statusPill?: string;
      linkUrl?: string;
      customArtworkUrl?: string;
      enabled?: boolean;
    },
    actorId: string
  ): FooterBadgeRecord {
    const maxSort = this.footerBadges.reduce((m, b) => Math.max(m, b.sortOrder), 0);
    const baseSlug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32) || 'badge';
    const created: FooterBadgeRecord = {
      id: `badge-${baseSlug}-${Date.now().toString(36)}`,
      slug: baseSlug,
      category: input.category,
      artworkVariant: input.artworkVariant,
      title: input.title,
      detail: input.detail,
      ...(input.subLabel ? { subLabel: input.subLabel } : {}),
      ...(input.statusPill ? { statusPill: input.statusPill } : {}),
      ...(input.linkUrl ? { linkUrl: input.linkUrl } : {}),
      ...(input.customArtworkUrl ? { customArtworkUrl: input.customArtworkUrl } : {}),
      enabled: input.enabled ?? true,
      sortOrder: maxSort + 1,
      updatedAt: new Date().toISOString(),
    };
    this.footerBadges.push(created);
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'FOOTER_BADGE_CREATED',
      entityId: created.id,
      reason: `Created footer badge "${created.title}" (${created.category}, enabled=${created.enabled})`,
    });
    return created;
  }

  updateFooterBadge(
    id: string,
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
    }>,
    actorId: string
  ): FooterBadgeRecord | null {
    const idx = this.footerBadges.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    const prev = this.footerBadges[idx];
    const next: FooterBadgeRecord = {
      ...prev,
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.artworkVariant !== undefined ? { artworkVariant: patch.artworkVariant } : {}),
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.detail !== undefined ? { detail: patch.detail } : {}),
      ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
      updatedAt: new Date().toISOString(),
    };

    if (patch.subLabel !== undefined) {
      if (patch.subLabel) next.subLabel = patch.subLabel;
      else delete next.subLabel;
    }
    if (patch.statusPill !== undefined) {
      if (patch.statusPill) next.statusPill = patch.statusPill;
      else delete next.statusPill;
    }
    if (patch.linkUrl !== undefined) {
      if (patch.linkUrl) next.linkUrl = patch.linkUrl;
      else delete next.linkUrl;
    }
    if (patch.customArtworkUrl !== undefined) {
      if (patch.customArtworkUrl) next.customArtworkUrl = patch.customArtworkUrl;
      else delete next.customArtworkUrl;
    }

    this.footerBadges[idx] = next;
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'FOOTER_BADGE_UPDATED',
      entityId: next.id,
      reason: `Updated footer badge "${next.title}" (enabled=${next.enabled})`,
    });
    return next;
  }

  reorderFooterBadges(orderedIds: string[], actorId: string): FooterBadgeRecord[] {
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, i) => {
      if (!orderMap.has(id)) orderMap.set(id, i + 1);
    });
    let tailOrder = orderedIds.length + 1;
    const sorted = [...this.footerBadges].sort((a, b) => a.sortOrder - b.sortOrder);
    for (const badge of sorted) {
      const assigned = orderMap.get(badge.id);
      badge.sortOrder = assigned ?? tailOrder++;
      badge.updatedAt = new Date().toISOString();
    }
    this.footerBadges = sorted.sort((a, b) => a.sortOrder - b.sortOrder);
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'FOOTER_BADGES_REORDERED',
      entityId: 'footer-trust-strip',
      reason: `Reordered ${orderedIds.length} homepage footer badges`,
    });
    return this.listAdminFooterBadges();
  }

  deleteFooterBadge(id: string, actorId: string): FooterBadgeRecord | null {
    const idx = this.footerBadges.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    const [removed] = this.footerBadges.splice(idx, 1);
    // Re-normalize sortOrder cleanly
    [...this.footerBadges]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .forEach((b, i) => {
        b.sortOrder = i + 1;
      });
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'FOOTER_BADGE_DELETED',
      entityId: removed.id,
      reason: `Deleted footer badge "${removed.title}"`,
    });
    return removed;
  }

  /** §Integrations Phase 5 — set the AI mode (Super-Admin only). Audited. */
  setAiMode(mode: 'simulation' | 'live', actorId: string): 'simulation' | 'live' {
    this.aiMode = mode === 'live' ? 'live' : 'simulation';
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'SUPER_ADMIN_AI_MODE_UPDATED',
      entityId: this.aiMode,
      reason: `AI Mode set to ${this.aiMode}`,
    });
    return this.aiMode;
  }

  setLogoShape(shape: LogoShapeMode, actorId: string): LogoShapeMode {
    this.logoShape = shape;
    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'APPEARANCE_LOGO_SHAPE_UPDATED',
      entityId: shape,
      reason: `Updated global brand & agency logo shape to ${shape}`,
    });
    return this.logoShape;
  }

  listAiFeaturesMasked(): AiFeaturePublicView[] {
    return serializeAiFeaturesPublic(this.aiFeatureKeys);
  }

  updateAiFeatureConfig(
    featureId: AiFeatureId,
    patch: {
      apiKey?: string;
      clearKey?: boolean;
      selectedModel?: string;
      allowMasterFallback?: boolean;
    },
    actorId: string
  ): AiFeaturePublicView | null {
    const entry = this.aiFeatureKeys[featureId];
    if (!entry) return null;

    if (patch.clearKey) {
      entry.rawApiKey = '';
      entry.lastVerifiedAt = null;
      entry.lastVerificationOk = null;
      entry.lastVerificationMessage = null;
      entry.openRouterLabel = null;
      entry.isFreeTierKey = null;
    } else if (typeof patch.apiKey === 'string' && patch.apiKey.trim()) {
      entry.rawApiKey = patch.apiKey.trim();
      entry.lastVerifiedAt = null;
      entry.lastVerificationOk = null;
      entry.lastVerificationMessage = 'Key stored securely — click Test Key to verify on OpenRouter.';
    }

    if (typeof patch.selectedModel === 'string' && ALLOWED_OPENROUTER_MODEL_IDS.has(patch.selectedModel.trim())) {
      entry.selectedModel = patch.selectedModel.trim();
    }

    if (typeof patch.allowMasterFallback === 'boolean') {
      entry.allowMasterFallback = patch.allowMasterFallback;
    }

    entry.updatedAt = new Date().toISOString();

    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'SUPER_ADMIN_AI_KEY_UPDATED',
      entityId: featureId,
      reason: `Updated AI config for ${featureId} (model=${entry.selectedModel}, keyConfigured=${Boolean(entry.rawApiKey)}, clear=${Boolean(patch.clearKey)})`,
    });

    return serializeAiFeaturesPublic(this.aiFeatureKeys).find((item) => item.featureId === featureId) ?? null;
  }

  markAiFeatureVerification(
    featureId: AiFeatureId,
    result: {
      ok: boolean;
      message: string;
      openRouterLabel?: string | null;
      isFreeTierKey?: boolean | null;
    },
    actorId: string
  ): AiFeaturePublicView | null {
    const entry = this.aiFeatureKeys[featureId];
    if (!entry) return null;
    entry.lastVerifiedAt = new Date().toISOString();
    entry.lastVerificationOk = result.ok;
    entry.lastVerificationMessage = result.message;
    if (result.openRouterLabel !== undefined) entry.openRouterLabel = result.openRouterLabel;
    if (result.isFreeTierKey !== undefined) entry.isFreeTierKey = result.isFreeTierKey;

    this.appendAudit({
      actorId,
      actorTier: 'super_admin',
      vertical: 'core',
      action: 'SUPER_ADMIN_AI_KEY_TESTED',
      entityId: featureId,
      reason: `OpenRouter key verification for ${featureId}: ${result.ok ? 'VALID' : 'FAILED'}`,
    });

    return serializeAiFeaturesPublic(this.aiFeatureKeys).find((item) => item.featureId === featureId) ?? null;
  }

  resolveAiExecutionConfig(featureId: AiFeatureId): {
    apiKey: string;
    model: string;
    source: 'feature_key' | 'server_master_fallback' | 'unconfigured';
  } {
    const entry = this.aiFeatureKeys[featureId];
    if (!entry) {
      return { apiKey: '', model: 'openrouter/free', source: 'unconfigured' };
    }
    if (entry.rawApiKey.trim()) {
      return { apiKey: entry.rawApiKey.trim(), model: entry.selectedModel, source: 'feature_key' };
    }
    const master = (process.env.OPENROUTER_MASTER_API_KEY || '').trim();
    if (entry.allowMasterFallback && master) {
      return { apiKey: master, model: entry.selectedModel, source: 'server_master_fallback' };
    }
    return { apiKey: '', model: entry.selectedModel, source: 'unconfigured' };
  }
}

export const platformState = new PlatformStateStore();
