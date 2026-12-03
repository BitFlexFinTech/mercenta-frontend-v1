import type { AgencyTeamRole, ServerOperatingVertical } from './authMiddleware.ts';
import {
  buildPortfolioEntries,
  CAA_PORTFOLIO_SPECS,
  HYBE_PORTFOLIO_SPECS,
  INTERTALENT_PORTFOLIO_SPECS,
  MAVIN_PORTFOLIO_SPECS,
  NIGHT_PORTFOLIO_SPECS,
  PLUGGED_PORTFOLIO_SPECS,
  RISING88_PORTFOLIO_SPECS,
  ROCNATION_PORTFOLIO_SPECS,
  SMENT_PORTFOLIO_SPECS,
  SPACESHIP_PORTFOLIO_SPECS,
  STUDIO71_PORTFOLIO_SPECS,
  TEMPLE_PORTFOLIO_SPECS,
  UTA_PORTFOLIO_SPECS,
  WASSERMAN_PORTFOLIO_SPECS,
  WEBEDIA_PORTFOLIO_SPECS,
  WME_PORTFOLIO_SPECS,
  YMU_PORTFOLIO_SPECS,
  YRF_PORTFOLIO_SPECS,
} from './agencyRosterCatalog.ts';
import {
  buildProductMockupUrl,
  resolveBrandStoreTheme,
  type ProductSilhouette,
} from './storefrontMockupSvg.ts';

export interface BrandCommercialSettings {
  serviceMode: 'managed' | 'self_service';
  brandRegistryStatus: 'verified' | 'pending';
  modules: {
    vineEnabled: boolean;
    aPlusEnabled: boolean;
    marketingPackagesEnabled: boolean;
  };
}

export interface AgencyTeamMemberRecord {
  id: string;
  agencyId: string;
  fullName: string;
  email: string;
  teamRole: AgencyTeamRole;
  department: string;
  status: 'active' | 'invited' | 'suspended';
  createdAt: string;
}

export interface AgencyTalentRecord {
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

export interface TalentAgencyRecord {
  id: string;
  name: string;
  shortCode: string;
  region: 'North America' | 'United Kingdom & Europe' | 'Africa' | 'Asia-Pacific' | 'Global';
  headquarters: string;
  logoVariant:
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
  customLogoUrl?: string;
  accentHex: string;
  onboardingStatus: 'active' | 'pending_review' | 'suspended';
  specialties: string[];
  leadContactName: string;
  leadContactEmail: string;
  authorizedSignatory: string;
  teamMembers: AgencyTeamMemberRecord[];
  talents: AgencyTalentRecord[];
}

export interface ConceptRevisionEntry {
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

export interface MerchConceptRecord {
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
  revisions: ConceptRevisionEntry[];
}

export interface AmazonStoreProductCard {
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

export interface AmazonAPlusModuleBlock {
  id: string;
  type: 'HeaderText' | 'StandardThreeUp' | 'InteractiveHotspots' | 'ComparisonChart' | 'BrandStory';
  heading: string;
  subhead: string;
  bodyCopy: string;
  imageUrl: string;
  features?: Array<{ title: string; detail: string; spec: string }>;
  hotspots?: Array<{ id: string; xPct: number; yPct: number; label: string; detail: string }>;
}

export interface AmazonUkStoreConfig {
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
  products: AmazonStoreProductCard[];
  aPlusModules: AmazonAPlusModuleBlock[];
}

export interface VineNominationRecord {
  id: string;
  brandId: string;
  brandName: string;
  vertical: ServerOperatingVertical;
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

export interface APlusDocumentRecord {
  id: string;
  brandId: string;
  brandName: string;
  vertical: ServerOperatingVertical;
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

export interface MarketingPackageRecord {
  id: string;
  brandId: string;
  brandName: string;
  vertical: ServerOperatingVertical;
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

export const DEFAULT_GENERATED_HERO = '/src/assets/images/store_hero_streetwear_1795945707559.jpg';
export const DEFAULT_GENERATED_HOODIE = '/src/assets/images/product_heavyweight_hoodie_1795945706784.jpg';
export const DEFAULT_GENERATED_SKINCARE = '/src/assets/images/product_clean_skincare_1795945707803.jpg';
export const DEFAULT_GENERATED_TOTE = '/src/assets/images/product_botanical_tote_1795945708066.jpg';
export const DEFAULT_GENERATED_CRAFT = '/src/assets/images/aplus_editorial_craft_1795945708935.jpg';

export function createInitialAgencies(): TalentAgencyRecord[] {
  return [
    // --- NORTH AMERICA & GLOBAL (6) ---
    {
      id: 'ag-caa',
      name: 'Creative Artists Agency (CAA)',
      shortCode: 'CAA',
      region: 'Global',
      headquarters: 'Los Angeles · London (Hammersmith Grove)',
      logoVariant: 'caa',
      accentHex: '#18181B',
      onboardingStatus: 'active',
      specialties: ['Global Consumer Brands', 'Creator Apparel', 'Luxury Beauty', 'Sports Licensing'],
      leadContactName: 'Marcus Vance',
      leadContactEmail: 'talentcommerce@caa.com',
      authorizedSignatory: 'CAA Global Consumer Products',
      teamMembers: [
        {
          id: 'tm-caa-1',
          agencyId: 'ag-caa',
          fullName: 'Marcus Vance',
          email: 'm.vance@caa.com',
          teamRole: 'agency_admin',
          department: 'Consumer Brands UK',
          status: 'active',
          createdAt: '2026-09-12',
        },
      ],
      talents: [
        {
          id: 'tal-ishowspeed',
          agencyId: 'ag-caa',
          name: 'IShowSpeed (Darren Watkins Jr.)',
          vertical: 'Digital Creators',
          primaryMarket: 'United States / Global UK Tour',
          roleSummary: 'Global Creator, Musician & Streetwear Founder',
          portraitUrl: '/images/talent/speed-rr25.jpg',
          primaryBrandId: 'brd-speed-store',
          brandNames: ['speed.store Official Merch'],
          ownedAsins: ['B0SPEEDHD1', 'B0SPEEDJY2'],
          portalAccessStatus: 'active',
          invitedBy: 'Marcus Vance',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'High UK youth search volume (+340% YoY) with counterfeit 3P tee leakage on Amazon UK requiring official Brand Registry storefront defense.',
        },
        {
          id: 'tal-scarlett-johansson',
          agencyId: 'ag-caa',
          name: 'Scarlett Johansson',
          vertical: 'Film & TV',
          primaryMarket: 'United States',
          roleSummary: 'Actor, Producer & Clean Skincare Founder',
          portraitUrl: '/images/talent/scarlett-johansson.jpg',
          primaryBrandId: 'brd-the-outset',
          brandNames: ['The Outset'],
          ownedAsins: ['B0OUTSET01', 'B0OUTSET02'],
          portalAccessStatus: 'active',
          invitedBy: 'Marcus Vance',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Clean skincare demand in UK Premium Beauty; 1P Vendor Central Hero Serum + Prep Set scaling with Cult Beauty & Amazon UK parity.',
        },
        {
          id: 'tal-reese-witherspoon',
          agencyId: 'ag-caa',
          name: 'Reese Witherspoon',
          vertical: 'Film & TV',
          primaryMarket: 'United States',
          roleSummary: 'Actor, Hello Sunshine & Lifestyle Founder',
          portraitUrl: '/images/talent/reese-witherspoon.jpg',
          primaryBrandId: 'brd-draper-james',
          brandNames: ['Draper James', "Reese's Book Club"],
          ownedAsins: ['B0DRAPER01', 'B0DRAPER02'],
          portalAccessStatus: 'active',
          invitedBy: 'Marcus Vance',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Strong UK lifestyle giftware & weekend travel demand via WePrep Ipswich buffer stock.',
        },
        ...buildPortfolioEntries('ag-caa', 'Marcus Vance', CAA_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-wme',
      name: 'WME (William Morris Endeavor)',
      shortCode: 'WME',
      region: 'Global',
      headquarters: 'Beverly Hills · London (Oxford Street)',
      logoVariant: 'wme',
      accentHex: '#0F172A',
      onboardingStatus: 'active',
      specialties: ['Music & Touring', 'Beauty & Lifestyle', 'Football / UK Culture'],
      leadContactName: 'Charlotte Hughes',
      leadContactEmail: 'ukbrands@wmeagency.com',
      authorizedSignatory: 'WME Commercial UK Ltd',
      teamMembers: [
        {
          id: 'tm-wme-1',
          agencyId: 'ag-wme',
          fullName: 'Charlotte Hughes',
          email: 'chughes@wmeagency.com',
          teamRole: 'agency_admin',
          department: 'London Commercial Partnerships',
          status: 'active',
          createdAt: '2026-10-05',
        },
      ],
      talents: [
        {
          id: 'tal-dua-lipa',
          agencyId: 'ag-wme',
          name: 'Dua Lipa',
          vertical: 'Music',
          primaryMarket: 'United Kingdom / Global',
          roleSummary: 'Grammy & BRIT-Winning Artist & Service95 Founder',
          portraitUrl: '/images/talent/dua-lipa.jpg',
          primaryBrandId: 'brd-service95',
          brandNames: ['Service95', 'Radical Optimism UK Tour Capsule'],
          ownedAsins: ['B0DUALIPA1', 'B0DUALIPA2'],
          portalAccessStatus: 'active',
          invitedBy: 'Charlotte Hughes',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Wembley & UK arena tour capsule apparel + Service95 editorial tote & hardcover editions tailored for Amazon.co.uk Prime.',
        },
        {
          id: 'tal-ryan-reynolds',
          agencyId: 'ag-wme',
          name: 'Ryan Reynolds',
          vertical: 'Film & TV',
          primaryMarket: 'North America / Wales UK',
          roleSummary: 'Actor, Producer & Wrexham AFC Co-Owner',
          portraitUrl: '/images/talent/ryan-reynolds.jpg',
          primaryBrandId: 'brd-aviation-wrexham',
          brandNames: ['Wrexham AFC Fan Merch', 'Maximum Effort Collabs'],
          ownedAsins: ['B0WREXHAM1'],
          portalAccessStatus: 'active',
          invitedBy: 'Charlotte Hughes',
          ukOpportunityType: 'Type B — 3P / Unauthorised UK Sellers',
          ukOpportunitySummary: 'Protect UK football apparel buy-box against unofficial 3P novelty tees via Brand Registry.',
        },
        {
          id: 'tal-ben-affleck',
          agencyId: 'ag-wme',
          name: 'Ben Affleck',
          vertical: 'Film & TV',
          primaryMarket: 'United States',
          roleSummary: 'Actor, Director & Artists Equity Co-Founder',
          portraitUrl: '/images/talent/ben-affleck.jpg',
          primaryBrandId: 'brd-artists-equity',
          brandNames: ['Artists Equity Studio Apparel'],
          ownedAsins: ['B0AFFLECK1'],
          portalAccessStatus: 'active',
          invitedBy: 'Charlotte Hughes',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Cinematic apparel merchandise collection for UK distribution.',
        },
        ...buildPortfolioEntries('ag-wme', 'Charlotte Hughes', WME_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-uta',
      name: 'United Talent Agency (UTA)',
      shortCode: 'UTA',
      region: 'Global',
      headquarters: 'Los Angeles · London (Wardour Street)',
      logoVariant: 'uta',
      accentHex: '#B91C1C',
      onboardingStatus: 'active',
      specialties: ['Film & TV Talent', 'Creator Ventures', 'Beauty & Music'],
      leadContactName: 'Hannah Brooks',
      leadContactEmail: 'licensing@unitedtalent.com',
      authorizedSignatory: 'UTA UK Commercial Ventures',
      teamMembers: [
        {
          id: 'tm-uta-1',
          agencyId: 'ag-uta',
          fullName: 'Hannah Brooks',
          email: 'hannah.brooks@unitedtalent.com',
          teamRole: 'agency_admin',
          department: 'UTA Marketing & Ventures',
          status: 'active',
          createdAt: '2026-10-18',
        },
      ],
      talents: [
        {
          id: 'tal-florence-pugh',
          agencyId: 'ag-uta',
          name: 'Florence Pugh',
          vertical: 'Film & TV',
          primaryMarket: 'United Kingdom',
          roleSummary: 'Academy Award-Nominated British Actor',
          portraitUrl: '/images/talent/florence-pugh.jpg',
          primaryBrandId: 'brd-florence',
          brandNames: ['Cooking With Flo', 'Oxfordshire Botanical Editions'],
          ownedAsins: ['B0FLOPUGH1'],
          portalAccessStatus: 'active',
          invitedBy: 'Hannah Brooks',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'British linen apron, ceramic tableware & kitchen capsule primed for Amazon UK home gifting.',
        },
        {
          id: 'tal-timothee-chalamet',
          agencyId: 'ag-uta',
          name: 'Timothée Chalamet',
          vertical: 'Film & TV',
          primaryMarket: 'United States / France / UK',
          roleSummary: 'Global Award-Winning Actor & Style Icon',
          portraitUrl: '/images/talent/timothee-chalamet.jpg',
          primaryBrandId: 'brd-chalamet-uta',
          brandNames: ['Wonka & Dune Archive Capsules'],
          ownedAsins: ['B0CHALAMET1'],
          portalAccessStatus: 'active',
          invitedBy: 'Hannah Brooks',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Exclusive collector cinema apparel capsule for UK release windows.',
        },
        {
          id: 'tal-lil-nas-x',
          agencyId: 'ag-uta',
          name: 'Lil Nas X',
          vertical: 'Music',
          primaryMarket: 'United States / Global',
          roleSummary: 'Grammy-Winning Recording Artist & Cultural Innovator',
          portraitUrl: '/images/talent/lil-nas-x.jpg',
          primaryBrandId: 'brd-montero-uta',
          brandNames: ['Montero Archive Merch'],
          ownedAsins: ['B0LILNASX1'],
          portalAccessStatus: 'active',
          invitedBy: 'Hannah Brooks',
          ukOpportunityType: 'Type C — Amazon UK Present, Unclear Wholesale',
          ukOpportunitySummary: 'Direct Amazon UK store representation for festival merchandise drops.',
        },
        ...buildPortfolioEntries('ag-uta', 'Hannah Brooks', UTA_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-wasserman',
      name: 'Wasserman',
      shortCode: 'WASS',
      region: 'Global',
      headquarters: 'Los Angeles · London (Paddington)',
      logoVariant: 'wasserman',
      accentHex: '#1D4ED8',
      onboardingStatus: 'active',
      specialties: ['Premier League & NFL Athletes', 'Live Music', 'Athletic Apparel'],
      leadContactName: 'Callum Fraser',
      leadContactEmail: 'eucommerce@teamwass.com',
      authorizedSignatory: 'Wasserman EMEA Brands',
      teamMembers: [
        {
          id: 'tm-wass-1',
          agencyId: 'ag-wasserman',
          fullName: 'Callum Fraser',
          email: 'c.fraser@teamwass.com',
          teamRole: 'agency_admin',
          department: 'EMEA Athlete Commerce',
          status: 'active',
          createdAt: '2026-10-09',
        },
      ],
      talents: [
        {
          id: 'tal-travis-kelce',
          agencyId: 'ag-wasserman',
          name: 'Travis Kelce',
          vertical: 'Sports',
          primaryMarket: 'United States / London NFL Games',
          roleSummary: 'All-Pro Tight End & Tru Kolors Founder',
          portraitUrl: '/images/talent/travis-kelce.jpg',
          primaryBrandId: 'brd-tru-kolors',
          brandNames: ['Tru Kolors'],
          ownedAsins: ['B0TRUKOL1'],
          portalAccessStatus: 'active',
          invitedBy: 'Callum Fraser',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'NFL London Games surge creates high UK demand for varsity fleece & heavyweight Tru Kolors streetwear.',
        },
        {
          id: 'tal-john-stones',
          agencyId: 'ag-wasserman',
          name: 'John Stones',
          vertical: 'Sports',
          primaryMarket: 'United Kingdom',
          roleSummary: 'England & Manchester City Defender',
          portraitUrl: '/images/talent/john-stones.jpg',
          primaryBrandId: 'brd-stones-wass',
          brandNames: ['JS5 Performance UK'],
          ownedAsins: ['B0STONES5'],
          portalAccessStatus: 'active',
          invitedBy: 'Callum Fraser',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Official England & Manchester defensive leader training capsule and youth academy essentials for Amazon UK.',
        },
        {
          id: 'tal-megan-rapinoe',
          agencyId: 'ag-wasserman',
          name: 'Megan Rapinoe',
          vertical: 'Sports',
          primaryMarket: 'United States',
          roleSummary: 'World Cup Champion, Author & Activist',
          portraitUrl: '/images/talent/megan-rapinoe.jpg',
          primaryBrandId: 'brd-rapinoe-wass',
          brandNames: ['Rapinoe Lifestyle Capsule'],
          ownedAsins: ['B0RAPINOE1'],
          portalAccessStatus: 'active',
          invitedBy: 'Callum Fraser',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Advocacy and lifestyle book/apparel distribution in the UK.',
        },
        ...buildPortfolioEntries('ag-wasserman', 'Callum Fraser', WASSERMAN_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-night',
      name: 'Night Media',
      shortCode: 'NIGHT',
      region: 'North America',
      headquarters: 'Austin · Los Angeles · London Expansion',
      logoVariant: 'night',
      accentHex: '#4F46E5',
      onboardingStatus: 'active',
      specialties: ['Mega Creators', 'Mass-Market CPG', 'Creator Apparel'],
      leadContactName: 'Jordan Vance',
      leadContactEmail: 'commerce@night.co',
      authorizedSignatory: 'Night Ventures LLC',
      teamMembers: [
        {
          id: 'tm-night-1',
          agencyId: 'ag-night',
          fullName: 'Jordan Vance',
          email: 'jordan@night.co',
          teamRole: 'agency_admin',
          department: 'Creator CPG & Merch',
          status: 'active',
          createdAt: '2026-10-08',
        },
      ],
      talents: [
        {
          id: 'tal-mrbeast',
          agencyId: 'ag-night',
          name: 'MrBeast (Jimmy Donaldson)',
          vertical: 'Digital Creators',
          primaryMarket: 'United States / United Kingdom Retail',
          roleSummary: 'Global Creator & Feastables Founder',
          portraitUrl: '/images/talent/mrbeast.png',
          primaryBrandId: 'brd-feastables',
          brandNames: ['Feastables', 'ShopMrBeast'],
          ownedAsins: ['B0FEAST001', 'B0MRBSTHD1'],
          portalAccessStatus: 'active',
          invitedBy: 'Jordan Vance',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Scale UK multipack snacking & panther-logo heavyweight hoodies through WePrep UK 1P replenishment.',
        },
        {
          id: 'tal-airrack',
          agencyId: 'ag-night',
          name: 'Airrack (Eric Decker)',
          vertical: 'Digital Creators',
          primaryMarket: 'United States',
          roleSummary: 'Creator, Pizza Party Founder & Digital Producer',
          portraitUrl: '/images/talent/airrack.png',
          primaryBrandId: 'brd-airrack-night',
          brandNames: ['Pizza Party Merch Co.'],
          ownedAsins: ['B0AIRRACK1'],
          portalAccessStatus: 'active',
          invitedBy: 'Jordan Vance',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Creator merchandise collaboration for Amazon UK.',
        },
        {
          id: 'tal-karl-jacobs',
          agencyId: 'ag-night',
          name: 'Karl Jacobs',
          vertical: 'Digital Creators',
          primaryMarket: 'United States / Global',
          roleSummary: 'Creator, Author & Comic Writer',
          portraitUrl: '/images/talent/karl-jacobs.jpg',
          primaryBrandId: 'brd-karl-night',
          brandNames: ['Karl Jacobs Graphic Novels & Merch'],
          ownedAsins: ['B0KARL01'],
          portalAccessStatus: 'active',
          invitedBy: 'Jordan Vance',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Graphic novel and apparel collection for UK fans.',
        },
        ...buildPortfolioEntries('ag-night', 'Jordan Vance', NIGHT_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-rocnation',
      name: 'Roc Nation',
      shortCode: 'ROC',
      region: 'Global',
      headquarters: 'New York · London (King Street)',
      logoVariant: 'rocnation',
      accentHex: '#D97706',
      onboardingStatus: 'active',
      specialties: ['Music & Culture', 'Premium Beauty', 'Luxury Spirits & Fashion'],
      leadContactName: 'Devon Carter',
      leadContactEmail: 'ukcommerce@rocnation.com',
      authorizedSignatory: 'Roc Nation International',
      teamMembers: [
        {
          id: 'tm-roc-1',
          agencyId: 'ag-rocnation',
          fullName: 'Devon Carter',
          email: 'd.carter@rocnation.com',
          teamRole: 'agency_admin',
          department: 'International Brand Licensing',
          status: 'active',
          createdAt: '2026-10-25',
        },
      ],
      talents: [
        {
          id: 'tal-beyonce',
          agencyId: 'ag-rocnation',
          name: 'Beyoncé',
          vertical: 'Music',
          primaryMarket: 'United States / Global',
          roleSummary: 'Artist, Cultural Icon & Cécred Founder',
          portraitUrl: '/images/talent/beyonce.jpg',
          primaryBrandId: 'brd-cecred',
          brandNames: ['Cécred', 'Parkwood Touring Apparel'],
          ownedAsins: ['B0CECRED01'],
          portalAccessStatus: 'active',
          invitedBy: 'Devon Carter',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Premium textured-hair care ritual collection positioned for Luxury Beauty & UK Brand Storefront.',
        },
        {
          id: 'tal-rihanna',
          agencyId: 'ag-rocnation',
          name: 'Rihanna',
          vertical: 'Music',
          primaryMarket: 'Global / UK',
          roleSummary: 'Global Music Icon & Fenty Beauty Founder',
          portraitUrl: '/images/talent/rihanna.png',
          primaryBrandId: 'brd-fenty-roc',
          brandNames: ['Fenty Beauty Roster / Roc Nation Legacy'],
          ownedAsins: ['B0RIHANNA1'],
          portalAccessStatus: 'active',
          invitedBy: 'Devon Carter',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Official merchandise and beauty collaboration archive.',
        },
        {
          id: 'tal-lil-uzi-vert',
          agencyId: 'ag-rocnation',
          name: 'Lil Uzi Vert',
          vertical: 'Music',
          primaryMarket: 'United States',
          roleSummary: 'Grammy-Nominated Recording Artist',
          portraitUrl: '/images/talent/lil-uzi-vert.png',
          primaryBrandId: 'brd-uzi-roc',
          brandNames: ['Pink Tape Tour Archive'],
          ownedAsins: ['B0UZIVERT1'],
          portalAccessStatus: 'active',
          invitedBy: 'Devon Carter',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Limited edition vinyl and apparel drops.',
        },
        ...buildPortfolioEntries('ag-rocnation', 'Devon Carter', ROCNATION_PORTFOLIO_SPECS),
      ],
    },

    // --- EUROPE (4) ---
    {
      id: 'ag-studio71',
      name: 'Studio71',
      shortCode: 'S71',
      region: 'United Kingdom & Europe',
      headquarters: 'Berlin · London · Munich',
      logoVariant: 'studio71',
      accentHex: '#E11D48',
      onboardingStatus: 'active',
      specialties: ['European Digital Creators', 'Podcast Networks', 'Brand Commerce'],
      leadContactName: 'Matthias Weber',
      leadContactEmail: 'brands@studio71.com',
      authorizedSignatory: 'Studio71 EMEA GmbH',
      teamMembers: [
        {
          id: 'tm-s71-1',
          agencyId: 'ag-studio71',
          fullName: 'Matthias Weber',
          email: 'm.weber@studio71.com',
          teamRole: 'agency_admin',
          department: 'European Creator Commerce',
          status: 'active',
          createdAt: '2026-10-10',
        },
      ],
      talents: [
        {
          id: 'tal-gronkh',
          agencyId: 'ag-studio71',
          name: 'Gronkh (Erik Range)',
          vertical: 'Digital Creators',
          primaryMarket: 'Germany / Central Europe',
          roleSummary: 'Pioneer Gaming Creator & Streamer',
          portraitUrl: '/images/talent/gronkh.jpg',
          primaryBrandId: 'brd-gronkh-s71',
          brandNames: ['Super Games Community Merch'],
          ownedAsins: ['B0GRONKH01'],
          portalAccessStatus: 'active',
          invitedBy: 'Matthias Weber',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'German gaming creator expanding into pan-European Amazon FBA distribution.',
        },
        {
          id: 'tal-pamela-reif',
          agencyId: 'ag-studio71',
          name: 'Pamela Reif',
          vertical: 'Digital Creators',
          primaryMarket: 'Germany / United Kingdom',
          roleSummary: 'Fitness Entrepreneur & Naturally Pam Founder',
          portraitUrl: '/images/talent/pamela-reif.jpg',
          primaryBrandId: 'brd-pamreif-s71',
          brandNames: ['Naturally Pam Organic Food'],
          ownedAsins: ['B0PAMREIF1'],
          portalAccessStatus: 'active',
          invitedBy: 'Matthias Weber',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'High-growth health food and fitness apparel brand scaling in UK Amazon grocery & lifestyle.',
        },
        {
          id: 'tal-julien-bam',
          agencyId: 'ag-studio71',
          name: 'Julien Bam',
          vertical: 'Digital Creators',
          primaryMarket: 'Germany',
          roleSummary: 'Cinematic Creator & Storyteller',
          portraitUrl: '/images/talent/julien-bam.jpg',
          primaryBrandId: 'brd-jbam-s71',
          brandNames: ['JBAM Studio Apparel'],
          ownedAsins: ['B0JULIENB1'],
          portalAccessStatus: 'active',
          invitedBy: 'Matthias Weber',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'High production value merch drops tailored for European fans.',
        },
        ...buildPortfolioEntries('ag-studio71', 'Matthias Weber', STUDIO71_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-webedia',
      name: 'Webedia',
      shortCode: 'WEB',
      region: 'United Kingdom & Europe',
      headquarters: 'Paris · Madrid · London · Berlin',
      logoVariant: 'webedia',
      accentHex: '#2563EB',
      onboardingStatus: 'active',
      specialties: ['Entertainment Media', 'Influencer Marketing', 'Gaming & Food'],
      leadContactName: 'Camille Dupont',
      leadContactEmail: 'partnerships@webedia-group.com',
      authorizedSignatory: 'Webedia France & International',
      teamMembers: [
        {
          id: 'tm-web-1',
          agencyId: 'ag-webedia',
          fullName: 'Camille Dupont',
          email: 'c.dupont@webedia.fr',
          teamRole: 'agency_admin',
          department: 'Talent & Brand Partnerships',
          status: 'active',
          createdAt: '2026-10-14',
        },
      ],
      talents: [
        {
          id: 'tal-mister-v',
          agencyId: 'ag-webedia',
          name: 'Mister V (Yvick Letexier)',
          vertical: 'Digital Creators',
          primaryMarket: 'France / Europe',
          roleSummary: 'Creator, Musician & Pizza Del Delice Founder',
          portraitUrl: '/images/talent/mister-v.png',
          primaryBrandId: 'brd-misterv-web',
          brandNames: ['Pizza Del Delice CPG & Merch'],
          ownedAsins: ['B0MISTERV1'],
          portalAccessStatus: 'active',
          invitedBy: 'Camille Dupont',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Successful creator food brand expanding across European Amazon grocery hubs.',
        },
        {
          id: 'tal-cyprien',
          agencyId: 'ag-webedia',
          name: 'Cyprien Iov',
          vertical: 'Digital Creators',
          primaryMarket: 'France',
          roleSummary: 'Creator, Animator & Comic Author',
          portraitUrl: '/images/talent/cyprien-iov.jpg',
          primaryBrandId: 'brd-cyprien-web',
          brandNames: ['Cyprien Animation & Books'],
          ownedAsins: ['B0CYPRIEN1'],
          portalAccessStatus: 'active',
          invitedBy: 'Camille Dupont',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Graphic novels and apparel distribution across European Amazon channels.',
        },
        {
          id: 'tal-natoo',
          agencyId: 'ag-webedia',
          name: 'Natoo (Nathalie Odziemczyk)',
          vertical: 'Digital Creators',
          primaryMarket: 'France',
          roleSummary: 'Creator, Entrepreneur & Jewelry Designer',
          portraitUrl: '/images/talent/natoo.jpg',
          primaryBrandId: 'brd-natoo-web',
          brandNames: ['By Natoo Accessories'],
          ownedAsins: ['B0NATOO01'],
          portalAccessStatus: 'active',
          invitedBy: 'Camille Dupont',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Accessory and lifestyle brand collection.',
        },
        ...buildPortfolioEntries('ag-webedia', 'Camille Dupont', WEBEDIA_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-ymu',
      name: 'YMU Group',
      shortCode: 'YMU',
      region: 'United Kingdom & Europe',
      headquarters: 'London (Soho) · Los Angeles',
      logoVariant: 'ymu',
      accentHex: '#0D9488',
      onboardingStatus: 'active',
      specialties: ['UK Broadcasters & Podcast IP', 'British Culinary & Wine', 'Music'],
      leadContactName: 'Sophie Thornton',
      leadContactEmail: 'brands@ymugroup.com',
      authorizedSignatory: 'YMU Entertainment UK Ltd',
      teamMembers: [
        {
          id: 'tm-ymu-1',
          agencyId: 'ag-ymu',
          fullName: 'Sophie Thornton',
          email: 'sthornton@ymugroup.com',
          teamRole: 'agency_admin',
          department: 'UK Talent Ventures',
          status: 'active',
          createdAt: '2026-10-15',
        },
      ],
      talents: [
        {
          id: 'tal-amelia-dimoldenberg',
          agencyId: 'ag-ymu',
          name: 'Amelia Dimoldenberg',
          vertical: 'Podcasts & Media',
          primaryMarket: 'United Kingdom',
          roleSummary: 'Chicken Shop Date Creator & Host',
          portraitUrl: '/images/talent/amelia-dimoldenberg.jpg',
          primaryBrandId: 'brd-gn-wines',
          brandNames: ['Dimz Inc. Studio Merch', 'CSD Sauces & Apparel'],
          ownedAsins: ['B0AMELIA01'],
          portalAccessStatus: 'active',
          invitedBy: 'Sophie Thornton',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Iconic British Gen-Z pop culture gifting items primed for Q4 Amazon.co.uk storefront launch.',
        },
        {
          id: 'tal-claudia-winkleman',
          agencyId: 'ag-ymu',
          name: 'Claudia Winkleman',
          vertical: 'Podcasts & Media',
          primaryMarket: 'United Kingdom',
          roleSummary: 'BBC Broadcaster & Traitors Host',
          portraitUrl: '/images/talent/claudia-winkleman.jpg',
          primaryBrandId: 'brd-claudia-ymu',
          brandNames: ['Claudia Knitwear & Book Collection'],
          ownedAsins: ['B0CLAUDIA1'],
          portalAccessStatus: 'active',
          invitedBy: 'Sophie Thornton',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'British knitwear and cozy lifestyle accessories for Amazon UK Prime.',
        },
        {
          id: 'tal-ant-and-dec',
          agencyId: 'ag-ymu',
          name: 'Ant & Dec',
          vertical: 'Podcasts & Media',
          primaryMarket: 'United Kingdom',
          roleSummary: 'Television Icons & Entertainment Producers',
          portraitUrl: '/images/talent/ant-dec.jpg',
          primaryBrandId: 'brd-antdec-ymu',
          brandNames: ['Heriot & Prime Publishing Merch'],
          ownedAsins: ['B0ANTDEC01'],
          portalAccessStatus: 'active',
          invitedBy: 'Sophie Thornton',
          ukOpportunityType: 'Type C — Amazon UK Present, Unclear Wholesale',
          ukOpportunitySummary: 'Official autobiography and entertainment companion merchandise.',
        },
        ...buildPortfolioEntries('ag-ymu', 'Sophie Thornton', YMU_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-intertalent',
      name: 'InterTalent Rights Group',
      shortCode: 'ITRG',
      region: 'United Kingdom & Europe',
      headquarters: 'London (Covent Garden)',
      logoVariant: 'intertalent',
      accentHex: '#059669',
      onboardingStatus: 'active',
      specialties: ['British Broadcast & Comedy', 'Publishing & Gifts', 'UK Creators'],
      leadContactName: 'Oliver Bennett',
      leadContactEmail: 'rights@intertalentgroup.com',
      authorizedSignatory: 'InterTalent Rights Group Ltd',
      teamMembers: [
        {
          id: 'tm-itrg-1',
          agencyId: 'ag-intertalent',
          fullName: 'Oliver Bennett',
          email: 'o.bennett@intertalentgroup.com',
          teamRole: 'agency_admin',
          department: 'UK Rights & Merchandising',
          status: 'active',
          createdAt: '2026-11-05',
        },
      ],
      talents: [
        {
          id: 'tal-ksi',
          agencyId: 'ag-intertalent',
          name: 'KSI (Olajide Olatunji) Collaborations',
          vertical: 'Digital Creators',
          primaryMarket: 'United Kingdom',
          roleSummary: 'UK Musician, Sidemen Co-Founder & Prime Partner',
          portraitUrl: '/images/talent/ksi.png',
          primaryBrandId: 'brd-prime',
          brandNames: ['PRIME UK Limited Drop Merch', 'Sidemen UK Capsules'],
          ownedAsins: ['B0KSIUK001'],
          portalAccessStatus: 'active',
          invitedBy: 'Oliver Bennett',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'High UK search intent for creator streetwear & hydration accessories via Amazon.co.uk Vendor Central.',
        },
        {
          id: 'tal-joan-collins',
          agencyId: 'ag-intertalent',
          name: 'Dame Joan Collins',
          vertical: 'Film & TV',
          primaryMarket: 'United Kingdom / Global',
          roleSummary: 'Legendary British Actor & Author',
          portraitUrl: '/images/talent/dame-joan-collins.jpg',
          primaryBrandId: 'brd-joan-itrg',
          brandNames: ['Joan Collins Timeless Beauty'],
          ownedAsins: ['B0JOANCOLL1'],
          portalAccessStatus: 'active',
          invitedBy: 'Oliver Bennett',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Prestige British beauty and fragrance collection for Amazon UK Luxury Beauty.',
        },
        {
          id: 'tal-oti-mabuse',
          agencyId: 'ag-intertalent',
          name: 'Oti Mabuse',
          vertical: 'Sports',
          primaryMarket: 'United Kingdom',
          roleSummary: 'Strictly Champion, Dancer & Author',
          portraitUrl: '/images/talent/oti-mabuse.jpg',
          primaryBrandId: 'brd-oti-itrg',
          brandNames: ['Oti Dance Fitness & Children Books'],
          ownedAsins: ['B0OTIMABUSE1'],
          portalAccessStatus: 'active',
          invitedBy: 'Oliver Bennett',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Fitness and children books distribution across UK retail.',
        },
        ...buildPortfolioEntries('ag-intertalent', 'Oliver Bennett', INTERTALENT_PORTFOLIO_SPECS),
      ],
    },

    // --- AFRICA (4) ---
    {
      id: 'ag-mavin',
      name: 'Mavin Records',
      shortCode: 'MAVIN',
      region: 'Africa',
      headquarters: 'Lagos (Victoria Island) · London',
      logoVariant: 'mavin',
      accentHex: '#000000',
      onboardingStatus: 'active',
      specialties: ['Afrobeats Global Export', 'Artist Merchandise', 'African Music IP'],
      leadContactName: 'Don Jazzy (Michael Collins Ajereh)',
      leadContactEmail: 'commerce@mavinrecords.com',
      authorizedSignatory: 'Mavin Global Holdings',
      teamMembers: [
        {
          id: 'tm-mavin-1',
          agencyId: 'ag-mavin',
          fullName: 'Tega Oghenejobo',
          email: 'tega@mavinrecords.com',
          teamRole: 'agency_admin',
          department: 'Chief Operating Officer & Commercial',
          status: 'active',
          createdAt: '2026-10-01',
        },
      ],
      talents: [
        {
          id: 'tal-rema',
          agencyId: 'ag-mavin',
          name: 'Rema (Divine Ikubor)',
          vertical: 'Music',
          primaryMarket: 'Nigeria / United Kingdom / Global',
          roleSummary: 'Global Afrobeats Superstar & Rave & Roses Founder',
          portraitUrl: '/images/talent/rema.jpg',
          primaryBrandId: 'brd-rema-mavin',
          brandNames: ['Rave & Roses Official Tour Merch', 'Mavin Apparel'],
          ownedAsins: ['B0REMA001', 'B0REMA002'],
          portalAccessStatus: 'active',
          invitedBy: 'Tega Oghenejobo',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Massive O2 Arena & UK streaming audience demand for official Rema streetwear and vinyl editions fulfilled via WePrep Ipswich.',
        },
        {
          id: 'tal-ayra-starr',
          agencyId: 'ag-mavin',
          name: 'Ayra Starr (Oyinkansola Sarah Aderibigbe)',
          vertical: 'Music',
          primaryMarket: 'Nigeria / United Kingdom',
          roleSummary: 'Grammy-Nominated Afrobeats Star & Fashion Icon',
          portraitUrl: '/images/talent/ayra-starr.jpg',
          primaryBrandId: 'brd-ayra-mavin',
          brandNames: ['The Year I Turned 21 Capsule'],
          ownedAsins: ['B0AYRA001'],
          portalAccessStatus: 'active',
          invitedBy: 'Tega Oghenejobo',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Sizzling UK fashion and music crossover demand on Amazon.co.uk Prime.',
        },
        {
          id: 'tal-johnny-drille',
          agencyId: 'ag-mavin',
          name: 'Johnny Drille (John Ighodaro)',
          vertical: 'Music',
          primaryMarket: 'Nigeria',
          roleSummary: 'Alternative Folk-Soul Singer & Songwriter',
          portraitUrl: '/images/talent/johnny-drille.jpg',
          primaryBrandId: 'brd-johnny-mavin',
          brandNames: ['Johnny’s Room Acoustic Merch'],
          ownedAsins: ['B0JOHNNY01'],
          portalAccessStatus: 'active',
          invitedBy: 'Tega Oghenejobo',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Acoustic vinyl and intimate apparel merchandise.',
        },
        ...buildPortfolioEntries('ag-mavin', 'Tega Oghenejobo', MAVIN_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-temple',
      name: 'Temple Management Company',
      shortCode: 'TEMPLE',
      region: 'Africa',
      headquarters: 'Lagos (Ikeja) · Nairobi · London',
      logoVariant: 'temple',
      accentHex: '#1E3A8A',
      onboardingStatus: 'active',
      specialties: ['African Creative Talent', 'Sports & Media Rights', 'Art & Fashion'],
      leadContactName: 'Idris Olorunnimbe',
      leadContactEmail: 'brandmgmt@templecompany.com',
      authorizedSignatory: 'Temple Management Africa',
      teamMembers: [
        {
          id: 'tm-temple-1',
          agencyId: 'ag-temple',
          fullName: 'Kemi Fadojutimi',
          email: 'kemi@templecompany.com',
          teamRole: 'agency_admin',
          department: 'Creative & Brand Licensing',
          status: 'active',
          createdAt: '2026-10-12',
        },
      ],
      talents: [
        {
          id: 'tal-tiwa-savage',
          agencyId: 'ag-temple',
          name: 'Tiwa Savage',
          vertical: 'Music',
          primaryMarket: 'Nigeria / United Kingdom',
          roleSummary: 'Queen of Afrobeats & Global Recording Artist',
          portraitUrl: '/images/talent/tiwa-savage.jpg',
          primaryBrandId: 'brd-tiwa-temple',
          brandNames: ['Water & Garri Collection'],
          ownedAsins: ['B0TIWA001'],
          portalAccessStatus: 'active',
          invitedBy: 'Kemi Fadojutimi',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Established UK fan base requesting official African luxury lifestyle and music merchandise.',
        },
        {
          id: 'tal-9ice',
          agencyId: 'ag-temple',
          name: '9ice (Abolore Akande)',
          vertical: 'Music',
          primaryMarket: 'Nigeria',
          roleSummary: 'Legendary Afrobeats Pioneer & Songwriter',
          portraitUrl: '/images/talent/9ice.jpg',
          primaryBrandId: 'brd-9ice-temple',
          brandNames: ['Gongo Aso Anniversary Vinyl'],
          ownedAsins: ['B0NINE01'],
          portalAccessStatus: 'active',
          invitedBy: 'Kemi Fadojutimi',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Collector vinyl editions for the UK diaspora community.',
        },
        {
          id: 'tal-bisola-aiyeola',
          agencyId: 'ag-temple',
          name: 'Bisola Aiyeola',
          vertical: 'Film & TV',
          primaryMarket: 'Nigeria / UK',
          roleSummary: 'Award-Winning Actor & Media Producer',
          portraitUrl: '/images/talent/bisola-aiyeola.jpg',
          primaryBrandId: 'brd-bisola-temple',
          brandNames: ['Bisola Creative Living'],
          ownedAsins: ['B0BISOLA01'],
          portalAccessStatus: 'active',
          invitedBy: 'Kemi Fadojutimi',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Nollywood cross-cultural entertainment merchandise.',
        },
        ...buildPortfolioEntries('ag-temple', 'Kemi Fadojutimi', TEMPLE_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-spaceship',
      name: 'Spaceship Collective',
      shortCode: 'SPACE',
      region: 'Africa',
      headquarters: 'Lagos · London',
      logoVariant: 'spaceship',
      accentHex: '#B45309',
      onboardingStatus: 'active',
      specialties: ['Burna Boy Roster', 'African Luxury Streetwear', 'Music Publishing'],
      leadContactName: 'Bose Ogulu (Mama Burna)',
      leadContactEmail: 'management@spaceshipcollective.com',
      authorizedSignatory: 'Spaceship Music & Publishing Ltd',
      teamMembers: [
        {
          id: 'tm-space-1',
          agencyId: 'ag-spaceship',
          fullName: 'Ronami Ogulu',
          email: 'ronami@spaceshipcollective.com',
          teamRole: 'agency_admin',
          department: 'Creative Director & Fashion',
          status: 'active',
          createdAt: '2026-10-04',
        },
      ],
      talents: [
        {
          id: 'tal-burna-boy',
          agencyId: 'ag-spaceship',
          name: 'Burna Boy (Damini Ebunoluwa Ogulu)',
          vertical: 'Music',
          primaryMarket: 'Nigeria / United Kingdom / Global',
          roleSummary: 'Grammy-Winning African Giant & Stadium Headliner',
          portraitUrl: '/images/talent/burna-boy.jpg',
          primaryBrandId: 'brd-burna-space',
          brandNames: ['Twice As Tall / I Told Them Merch', 'Spaceship Apparel'],
          ownedAsins: ['B0BURNA001', 'B0BURNA002'],
          portalAccessStatus: 'active',
          invitedBy: 'Ronami Ogulu',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Unprecedented UK stadium demand (London Stadium sell-outs) for premium Burna Boy heavyweight hoodies and vinyl records.',
        },
        {
          id: 'tal-nissi',
          agencyId: 'ag-spaceship',
          name: 'Nissi (Nissi Ogulu)',
          vertical: 'Music',
          primaryMarket: 'Nigeria / United Kingdom',
          roleSummary: 'Afro-Jazz Artist & Industrial Designer',
          portraitUrl: '/images/talent/nissi.jpg',
          primaryBrandId: 'brd-nissi-space',
          brandNames: ['Nissi Design & Music Capsule'],
          ownedAsins: ['B0NISSI01'],
          portalAccessStatus: 'active',
          invitedBy: 'Ronami Ogulu',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Artistic design goods and music merchandise for UK market.',
        },
        {
          id: 'tal-telz',
          agencyId: 'ag-spaceship',
          name: 'Telz (Papi Telz)',
          vertical: 'Music',
          primaryMarket: 'Nigeria',
          roleSummary: 'Grammy-Winning Producer & Artist',
          portraitUrl: '/images/talent/telz.jpg',
          primaryBrandId: 'brd-telz-space',
          brandNames: ['Papi Telz Sound Lab Merch'],
          ownedAsins: ['B0TELZ01'],
          portalAccessStatus: 'active',
          invitedBy: 'Ronami Ogulu',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Producer kit and merchandise line.',
        },
        ...buildPortfolioEntries('ag-spaceship', 'Ronami Ogulu', SPACESHIP_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-plugged',
      name: 'The Plug (Plug NG)',
      shortCode: 'PLUG',
      region: 'Africa',
      headquarters: 'Lagos · London (Soho)',
      logoVariant: 'plugged',
      accentHex: '#9333EA',
      onboardingStatus: 'active',
      specialties: ['Afrobeats Management', 'Brand Influencing', 'UK Distribution'],
      leadContactName: 'Spiff (Gmibo)',
      leadContactEmail: 'info@theplugng.com',
      authorizedSignatory: 'The Plug Entertainment Ltd',
      teamMembers: [
        {
          id: 'tm-plug-1',
          agencyId: 'ag-plugged',
          fullName: 'Asa Asika',
          email: 'asa@theplugng.com',
          teamRole: 'agency_admin',
          department: 'Co-Founder & Talent Management',
          status: 'active',
          createdAt: '2026-10-19',
        },
      ],
      talents: [
        {
          id: 'tal-asake',
          agencyId: 'ag-plugged',
          name: 'Asake (Ahmed Ololade)',
          vertical: 'Music',
          primaryMarket: 'Nigeria / United Kingdom',
          roleSummary: 'Afrobeats Phenomenon & Arena Headliner',
          portraitUrl: '/images/talent/asake.png',
          primaryBrandId: 'brd-asake-plug',
          brandNames: ['Mr. Money With The Vibe Merch', 'Work of Art Apparel'],
          ownedAsins: ['B0ASAKE001', 'B0ASAKE002'],
          portalAccessStatus: 'active',
          invitedBy: 'Asa Asika',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Massive UK arena touring footprint generating high search volume for Asake branded apparel on Amazon UK.',
        },
        {
          id: 'tal-davido-collab',
          agencyId: 'ag-plugged',
          name: 'Davido (Brand Licensing Partner)',
          vertical: 'Music',
          primaryMarket: 'Nigeria / Global',
          roleSummary: 'Global Afrobeats Icon & 30BG Founder',
          portraitUrl: '/images/talent/davido.jpg',
          primaryBrandId: 'brd-davido-plug',
          brandNames: ['30BG Official UK Drop'],
          ownedAsins: ['B0DAVIDO01'],
          portalAccessStatus: 'active',
          invitedBy: 'Asa Asika',
          ukOpportunityType: 'Type B — 3P / Unauthorised UK Sellers',
          ukOpportunitySummary: 'Protecting 30BG trademark apparel listings on Amazon.co.uk.',
        },
        {
          id: 'tal-focalistic',
          agencyId: 'ag-plugged',
          name: 'Focalistic',
          vertical: 'Music',
          primaryMarket: 'South Africa / UK',
          roleSummary: 'Amapiano Star & Hitmaker',
          portraitUrl: '/images/talent/focalistic.png',
          primaryBrandId: 'brd-focal-plug',
          brandNames: ['Keep Apaoke Active Merch'],
          ownedAsins: ['B0FOCAL01'],
          portalAccessStatus: 'active',
          invitedBy: 'Asa Asika',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Amapiano culture merchandise line for UK fans.',
        },
        ...buildPortfolioEntries('ag-plugged', 'Asa Asika', PLUGGED_PORTFOLIO_SPECS),
      ],
    },

    // --- ASIA-PACIFIC (4) ---
    {
      id: 'ag-hybe',
      name: 'HYBE',
      shortCode: 'HYBE',
      region: 'Asia-Pacific',
      headquarters: 'Seoul · Tokyo · Los Angeles',
      logoVariant: 'hybe',
      accentHex: '#7C3AED',
      onboardingStatus: 'active',
      specialties: ['K-Pop & Global Music IP', 'Collectibles & Photobooks', 'Weverse Merch'],
      leadContactName: 'Min-Jun Park',
      leadContactEmail: 'uk.ip@hybecorp.com',
      authorizedSignatory: 'HYBE IPX Global Commerce',
      teamMembers: [
        {
          id: 'tm-hybe-1',
          agencyId: 'ag-hybe',
          fullName: 'Min-Jun Park',
          email: 'mj.park@hybecorp.com',
          teamRole: 'agency_admin',
          department: 'HYBE IPX Europe',
          status: 'active',
          createdAt: '2026-11-01',
        },
      ],
      talents: [
        {
          id: 'tal-bts',
          agencyId: 'ag-hybe',
          name: 'BTS (RM, Jin, Suga, J-Hope, Jimin, V, Jungkook)',
          vertical: 'Music',
          primaryMarket: 'South Korea / Global / United Kingdom',
          roleSummary: 'Global Pop Icons & Cultural Phenomenon',
          portraitUrl: '/images/talent/bts.jpg',
          primaryBrandId: 'brd-bt21-hybe',
          brandNames: ['BTS Official Collector Merch', 'BT21 Capsules'],
          ownedAsins: ['B0BTS001', 'B0BTS002'],
          portalAccessStatus: 'active',
          invitedBy: 'Min-Jun Park',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Enormous UK fan base demand for official BT21 and solo album collector editions via Amazon UK Prime.',
        },
        {
          id: 'tal-le-sserafim',
          agencyId: 'ag-hybe',
          name: 'LE SSERAFIM',
          vertical: 'Music',
          primaryMarket: 'South Korea / Global',
          roleSummary: 'Global Girl Group & Fashion Icons',
          portraitUrl: '/images/talent/le-sserafim.png',
          primaryBrandId: 'brd-lesserafim-hybe',
          brandNames: ['LE SSERAFIM Studio Merch'],
          ownedAsins: ['B0LESSERAF1'],
          portalAccessStatus: 'active',
          invitedBy: 'Min-Jun Park',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Exclusive album photo book and apparel merchandise drops.',
        },
        {
          id: 'tal-newjeans',
          agencyId: 'ag-hybe',
          name: 'NewJeans',
          vertical: 'Music',
          primaryMarket: 'South Korea / Global',
          roleSummary: 'Gen-Z Pop Sensations & Brand Ambassadors',
          portraitUrl: '/images/talent/newjeans.jpg',
          primaryBrandId: 'brd-newjeans-hybe',
          brandNames: ['NewJeans Bunny Bag & Collabs'],
          ownedAsins: ['B0NEWJEANS1'],
          portalAccessStatus: 'active',
          invitedBy: 'Min-Jun Park',
          ukOpportunityType: 'Type B — 3P / Unauthorised UK Sellers',
          ukOpportunitySummary: 'Counterfeit plush bag protection on Amazon.co.uk Brand Registry.',
        },
        ...buildPortfolioEntries('ag-hybe', 'Min-Jun Park', HYBE_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-rising88',
      name: '88rising',
      shortCode: '88R',
      region: 'Asia-Pacific',
      headquarters: 'Los Angeles · Seoul · Tokyo · Shanghai',
      logoVariant: 'rising88',
      accentHex: '#DC2626',
      onboardingStatus: 'active',
      specialties: ['Asian Music & Youth Culture', 'Head in the Clouds Festival Merch', 'Streetwear'],
      leadContactName: 'Sean Miyashiro',
      leadContactEmail: 'commerce@88rising.com',
      authorizedSignatory: '88rising Worldwide',
      teamMembers: [
        {
          id: 'tm-88r-1',
          agencyId: 'ag-rising88',
          fullName: 'Derrick Lee',
          email: 'derrick@88rising.com',
          teamRole: 'agency_admin',
          department: 'Global Merchandise & Licensing',
          status: 'active',
          createdAt: '2026-10-16',
        },
      ],
      talents: [
        {
          id: 'tal-joji',
          agencyId: 'ag-rising88',
          name: 'Joji (George Miller)',
          vertical: 'Music',
          primaryMarket: 'Japan / United States / United Kingdom',
          roleSummary: 'Multi-Platinum Recording Artist & Producer',
          portraitUrl: '/images/talent/joji.png',
          primaryBrandId: 'brd-joji-88r',
          brandNames: ['Nectar & Smithereens Archive Merch'],
          ownedAsins: ['B0JOJI001', 'B0JOJI002'],
          portalAccessStatus: 'active',
          invitedBy: 'Derrick Lee',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'High UK vinyl and apparel demand for Joji melodic alternative albums.',
        },
        {
          id: 'tal-rich-brian',
          agencyId: 'ag-rising88',
          name: 'Rich Brian',
          vertical: 'Music',
          primaryMarket: 'Indonesia / United States',
          roleSummary: 'Rapper, Producer & Actor',
          portraitUrl: '/images/talent/rich-brian.jpg',
          primaryBrandId: 'brd-richbrian-88r',
          brandNames: ['Rich Brian Official Apparel'],
          ownedAsins: ['B0RICHBRIAN1'],
          portalAccessStatus: 'active',
          invitedBy: 'Derrick Lee',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Streetwear drops for UK hip-hop fans.',
        },
        {
          id: 'tal-niki',
          agencyId: 'ag-rising88',
          name: 'NIKI (Nicole Zefanya)',
          vertical: 'Music',
          primaryMarket: 'Indonesia / United States',
          roleSummary: 'Singer-Songwriter & Producer',
          portraitUrl: '/images/talent/niki.jpg',
          primaryBrandId: 'brd-niki-88r',
          brandNames: ['Nicole Tour Merch Collection'],
          ownedAsins: ['B0NIKI01'],
          portalAccessStatus: 'active',
          invitedBy: 'Derrick Lee',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Indie pop vinyl and tour merchandise.',
        },
        ...buildPortfolioEntries('ag-rising88', 'Derrick Lee', RISING88_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-sment',
      name: 'SM Entertainment',
      shortCode: 'SM',
      region: 'Asia-Pacific',
      headquarters: 'Seoul (Gangnam-gu) · Tokyo · Los Angeles',
      logoVariant: 'sment',
      accentHex: '#047857',
      onboardingStatus: 'active',
      specialties: ['K-Pop Legacy IP', 'Global Fanclub Goods', 'SMCU Photobooks'],
      leadContactName: 'Jang Cheol-hyuk',
      leadContactEmail: 'global@smtown.com',
      authorizedSignatory: 'SM Entertainment Co. Ltd',
      teamMembers: [
        {
          id: 'tm-sm-1',
          agencyId: 'ag-sment',
          fullName: 'Eun-Kyung Lee',
          email: 'ek.lee@smtown.com',
          teamRole: 'agency_admin',
          department: 'SM Global Commerce',
          status: 'active',
          createdAt: '2026-10-20',
        },
      ],
      talents: [
        {
          id: 'tal-aespa',
          agencyId: 'ag-sment',
          name: 'aespa',
          vertical: 'Music',
          primaryMarket: 'South Korea / Global',
          roleSummary: 'Global K-Pop Supergroup & Meta-verse Pioneers',
          portraitUrl: '/images/talent/aespa.jpg',
          primaryBrandId: 'brd-aespa-sm',
          brandNames: ['aespa Official World Tour Merch'],
          ownedAsins: ['B0AESPA001', 'B0AESPA002'],
          portalAccessStatus: 'active',
          invitedBy: 'Eun-Kyung Lee',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'High collector demand for aespa album versions and lightsticks on Amazon UK.',
        },
        {
          id: 'tal-exo',
          agencyId: 'ag-sment',
          name: 'EXO',
          vertical: 'Music',
          primaryMarket: 'South Korea / China',
          roleSummary: 'Legendary K-Pop Icon Group',
          portraitUrl: '/images/talent/exo.png',
          primaryBrandId: 'brd-exo-sm',
          brandNames: ['EXO Planet Archive Goods'],
          ownedAsins: ['B0EXO01'],
          portalAccessStatus: 'active',
          invitedBy: 'Eun-Kyung Lee',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Legacy album and photobook distribution.',
        },
        {
          id: 'tal-nct',
          agencyId: 'ag-sment',
          name: 'NCT (Neo Culture Technology)',
          vertical: 'Music',
          primaryMarket: 'South Korea / Global',
          roleSummary: 'Infinite Expansion K-Pop Collective',
          portraitUrl: '/images/talent/nct.png',
          primaryBrandId: 'brd-nct-sm',
          brandNames: ['NCT Nation Official Merch'],
          ownedAsins: ['B0NCT01'],
          portalAccessStatus: 'active',
          invitedBy: 'Eun-Kyung Lee',
          ukOpportunityType: 'Type C — Amazon UK Present, Unclear Wholesale',
          ukOpportunitySummary: 'Concert merchandise and collector packages.',
        },
        ...buildPortfolioEntries('ag-sment', 'Eun-Kyung Lee', SMENT_PORTFOLIO_SPECS),
      ],
    },
    {
      id: 'ag-yrf',
      name: 'YRF Talent (Yash Raj Films)',
      shortCode: 'YRF',
      region: 'Asia-Pacific',
      headquarters: 'Mumbai (Andheri West) · London',
      logoVariant: 'yrf',
      accentHex: '#B45309',
      onboardingStatus: 'active',
      specialties: ['Bollywood Superstars', 'Cinematic IP & Merchandise', 'Global Indian Diaspora'],
      leadContactName: 'Akshaye Widhani',
      leadContactEmail: 'talent@yashrajfilms.com',
      authorizedSignatory: 'Yash Raj Films Private Limited',
      teamMembers: [
        {
          id: 'tm-yrf-1',
          agencyId: 'ag-yrf',
          fullName: 'Anand Gurnani',
          email: 'anand.g@yashrajfilms.com',
          teamRole: 'agency_admin',
          department: 'YRF Digital & Licensing',
          status: 'active',
          createdAt: '2026-10-28',
        },
      ],
      talents: [
        {
          id: 'tal-ranveer-singh',
          agencyId: 'ag-yrf',
          name: 'Ranveer Singh',
          vertical: 'Film & TV',
          primaryMarket: 'India / United Kingdom',
          roleSummary: 'Bollywood Superstar & Global Fashion Icon',
          portraitUrl: '/images/talent/ranveer-singh.jpg',
          primaryBrandId: 'brd-ranveer-yrf',
          brandNames: ['Ranveer Singh Signature Fashion & Eyewear'],
          ownedAsins: ['B0RANVEER1'],
          portalAccessStatus: 'active',
          invitedBy: 'Anand Gurnani',
          ukOpportunityType: 'Type E — Partial / Limited UK Catalogue',
          ukOpportunitySummary: 'Massive UK South Asian diaspora and mainstream fashion demand for Ranveer Singh branded apparel & lifestyle products.',
        },
        {
          id: 'tal-anushka-sharma',
          agencyId: 'ag-yrf',
          name: 'Anushka Sharma',
          vertical: 'Film & TV',
          primaryMarket: 'India / United Kingdom',
          roleSummary: 'Leading Actor, Producer & Nush Founder',
          portraitUrl: '/images/talent/anushka-sharma.jpg',
          primaryBrandId: 'brd-anushka-yrf',
          brandNames: ['Nush Clothing & Clean Beauty'],
          ownedAsins: ['B0ANUSHKA1'],
          portalAccessStatus: 'active',
          invitedBy: 'Anand Gurnani',
          ukOpportunityType: 'Type A — No UK Presence',
          ukOpportunitySummary: 'Sustainable women fashion line tailored for UK retail.',
        },
        {
          id: 'tal-sharvari-wagh',
          agencyId: 'ag-yrf',
          name: 'Sharvari Wagh',
          vertical: 'Film & TV',
          primaryMarket: 'India',
          roleSummary: 'Rising Bollywood Star & Global Brand Face',
          portraitUrl: '/images/talent/sharvari-wagh.jpg',
          primaryBrandId: 'brd-sharvari-yrf',
          brandNames: ['Sharvari Activewear & Lifestyle'],
          ownedAsins: ['B0SHARVARI1'],
          portalAccessStatus: 'active',
          invitedBy: 'Anand Gurnani',
          ukOpportunityType: 'Type D — UK DTC Site Only, No Amazon UK',
          ukOpportunitySummary: 'Activewear and lifestyle capsule collection.',
        },
        ...buildPortfolioEntries('ag-yrf', 'Anand Gurnani', YRF_PORTFOLIO_SPECS),
      ],
    },
  ];
}

export function createInitialAgencyTenants(): Array<{
  id: string;
  name: string;
  vertical: 'talent_commerce';
  country: string;
  category: string;
  vendorCode: string;
  commercialModel: 'model_a_commission' | 'model_b_buy_resell';
  fulfillmentTrack: 'direct_shipment' | 'local_storage_weprep';
  complianceStatus: 'cleared' | 'in_review' | 'blocked';
  fulfilmentPathway: string;
  ownedAsins: string[];
  monthlyWholesaleGbp: number;
  payoutYtdGbp: number;
  internalMarginPct: number;
  accountManager: string;
  portalEmail: string;
}> {
  return [
    {
      id: 'brd-service95',
      name: 'Dua Lipa · Service95 & Tour Merch',
      vertical: 'talent_commerce',
      country: 'United Kingdom',
      category: 'Music Apparel & Publishing',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (DHL Express → Amazon UK)',
      ownedAsins: ['B0DUALIPA1', 'B0DUALIPA2'],
      monthlyWholesaleGbp: 41200,
      payoutYtdGbp: 218000,
      internalMarginPct: 14,
      accountManager: 'Charlotte Hughes (WME)',
      portalEmail: 'shop@service95.com',
    },
    {
      id: 'brd-aviation-wrexham',
      name: 'Ryan Reynolds · Wrexham Fan Capsule',
      vertical: 'talent_commerce',
      country: 'United Kingdom',
      category: 'Sports Apparel & Lifestyle',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0WREXHAM1'],
      monthlyWholesaleGbp: 29400,
      payoutYtdGbp: 156000,
      internalMarginPct: 15,
      accountManager: 'Charlotte Hughes (WME)',
      portalEmail: 'merch@wrexhamafc.co.uk',
    },
    {
      id: 'brd-florence',
      name: 'Florence Pugh · Botanical Kitchen & Linen',
      vertical: 'talent_commerce',
      country: 'United Kingdom',
      category: 'Homeware & Culinary Lifestyle',
      vendorCode: 'SV5UD',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0FLOPUGH1'],
      monthlyWholesaleGbp: 19800,
      payoutYtdGbp: 84200,
      internalMarginPct: 16,
      accountManager: 'Hannah Brooks (UTA)',
      portalEmail: 'studio@cookingwithflo.co.uk',
    },
    {
      id: 'brd-tru-kolors',
      name: 'Travis Kelce · Tru Kolors UK',
      vertical: 'talent_commerce',
      country: 'United States',
      category: 'Athletic & Varsity Apparel',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (DHL Express → Amazon UK)',
      ownedAsins: ['B0TRUKOL1', 'B0STONES5'],
      monthlyWholesaleGbp: 33600,
      payoutYtdGbp: 149000,
      internalMarginPct: 14,
      accountManager: 'Callum Fraser (Wasserman)',
      portalEmail: 'uk@trukolors.com',
    },
    {
      id: 'brd-gn-wines',
      name: 'Amelia Dimoldenberg · Dimz Inc. Merch',
      vertical: 'talent_commerce',
      country: 'United Kingdom',
      category: 'Creator Apparel & Lifestyle Gifts',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0AMELIA01'],
      monthlyWholesaleGbp: 22100,
      payoutYtdGbp: 98400,
      internalMarginPct: 14,
      accountManager: 'Sophie Thornton (YMU)',
      portalEmail: 'shop@chickenshopdate.co.uk',
    },
    {
      id: 'brd-feastables',
      name: 'MrBeast · Feastables & ShopMrBeast UK',
      vertical: 'talent_commerce',
      country: 'United States',
      category: 'Creator CPG & Apparel',
      vendorCode: 'SV5UD',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0FEAST001', 'B0MRBSTHD1'],
      monthlyWholesaleGbp: 68500,
      payoutYtdGbp: 412000,
      internalMarginPct: 16,
      accountManager: 'Jordan Vance (Night Media)',
      portalEmail: 'wholesale@feastables.com',
    },
    {
      id: 'brd-cecred',
      name: 'Beyoncé · Cécred Haircare UK',
      vertical: 'talent_commerce',
      country: 'United States',
      category: 'Luxury Haircare & Beauty',
      vendorCode: 'SV5UD',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0CECRED01'],
      monthlyWholesaleGbp: 54000,
      payoutYtdGbp: 320000,
      internalMarginPct: 18,
      accountManager: 'Devon Carter (Roc Nation)',
      portalEmail: 'trade@cecred.com',
    },
    {
      id: 'brd-bt21-hybe',
      name: 'HYBE IPX & BTS Collector Merch',
      vertical: 'talent_commerce',
      country: 'South Korea',
      category: 'Collectibles & K-Pop Apparel',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0BTS001', 'B0BTS002', 'B0HYBEUK01'],
      monthlyWholesaleGbp: 72000,
      payoutYtdGbp: 490000,
      internalMarginPct: 14,
      accountManager: 'Min-Jun Park (HYBE)',
      portalEmail: 'global@hybecorp.com',
    },
    {
      id: 'brd-prime',
      name: 'KSI & PRIME Hydration Merch',
      vertical: 'talent_commerce',
      country: 'United Kingdom',
      category: 'Beverage Apparel & Hydration',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'direct_shipment',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Direct Shipment (DHL Express → Amazon UK)',
      ownedAsins: ['B0KSIUK001'],
      monthlyWholesaleGbp: 85000,
      payoutYtdGbp: 620000,
      internalMarginPct: 15,
      accountManager: 'Oliver Bennett (InterTalent)',
      portalEmail: 'trade@drinkprime.com',
    },
    {
      id: 'brd-rema-mavin',
      name: 'Rema · Rave & Roses Tour Merch',
      vertical: 'talent_commerce',
      country: 'Nigeria',
      category: 'Afrobeats Apparel & Vinyl',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0REMA001', 'B0REMA002'],
      monthlyWholesaleGbp: 38000,
      payoutYtdGbp: 195000,
      internalMarginPct: 15,
      accountManager: 'Tega Oghenejobo (Mavin)',
      portalEmail: 'merch@mavinrecords.com',
    },
    {
      id: 'brd-tiwa-temple',
      name: 'Tiwa Savage · Water & Garri Merch',
      vertical: 'talent_commerce',
      country: 'Nigeria',
      category: 'Afrobeats Music & Fashion',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0TIWA001'],
      monthlyWholesaleGbp: 24000,
      payoutYtdGbp: 110000,
      internalMarginPct: 14,
      accountManager: 'Kemi Fadojutimi (Temple)',
      portalEmail: 'brand@templecompany.com',
    },
    {
      id: 'brd-burna-space',
      name: 'Burna Boy · Spaceship Apparel',
      vertical: 'talent_commerce',
      country: 'Nigeria',
      category: 'Afrobeats Luxury Streetwear',
      vendorCode: 'SV5UD',
      commercialModel: 'model_b_buy_resell',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0BURNA001', 'B0BURNA002'],
      monthlyWholesaleGbp: 74000,
      payoutYtdGbp: 480000,
      internalMarginPct: 17,
      accountManager: 'Ronami Ogulu (Spaceship)',
      portalEmail: 'store@spaceshipcollective.com',
    },
    {
      id: 'brd-asake-plug',
      name: 'Asake · Mr. Money Streetwear',
      vertical: 'talent_commerce',
      country: 'Nigeria',
      category: 'Afrobeats Tour Apparel',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'cleared',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: ['B0ASAKE001', 'B0ASAKE002'],
      monthlyWholesaleGbp: 46000,
      payoutYtdGbp: 230000,
      internalMarginPct: 14,
      accountManager: 'Asa Asika (The Plug)',
      portalEmail: 'shop@theplugng.com',
    },
  ];
}

export function createInitialConcepts(): MerchConceptRecord[] {
  return [
    {
      id: 'conc-1',
      agencyId: 'ag-caa',
      talentId: 'tal-ishowspeed',
      talentName: 'IShowSpeed',
      brandId: 'brd-speed-store',
      brandName: 'speed.store Official Merch',
      collectionName: 'UK Matchday Heavyweight Drop',
      title: 'Speed UK Champions Heavyweight Hoodie 440gsm',
      category: 'Apparel & Streetwear',
      asin: 'B0SPEEDHD1',
      sku: 'MRC-CAA-001',
      rrpGbp: 65,
      materialSpec: '100% Organic Heavyweight Cotton 440gsm',
      colorway: 'Obsidian Black / Solar Orange',
      imageUrl: DEFAULT_GENERATED_HOODIE,
      status: 'Approved',
      version: 2,
      updatedAt: '2026-11-28',
      revisions: [
        {
          id: 'rev-1',
          version: 1,
          authorRole: 'agency',
          authorName: 'Marcus Vance',
          action: 'submitted',
          targetArea: 'Full Spec',
          comment: 'Initial heavyweight hoodie design for UK tour launch.',
          createdAt: '2026-11-20',
        },
        {
          id: 'rev-2',
          version: 2,
          authorRole: 'talent',
          authorName: 'IShowSpeed',
          action: 'approved',
          targetArea: 'Colorway & Fit',
          comment: 'Approved by Speed. Ready for Amazon UK FBA dispatch.',
          createdAt: '2026-11-28',
        },
      ],
    },
    {
      id: 'conc-2',
      agencyId: 'ag-mavin',
      talentId: 'tal-rema',
      talentName: 'Rema',
      brandId: 'brd-rema-mavin',
      brandName: 'Rave & Roses Official Tour Merch',
      collectionName: 'O2 Arena Limited Vinyl & Hoodie',
      title: 'Rema Rave & Roses Collector Vinyl & Embroidered Hoodie',
      category: 'Music Merch & Vinyl',
      asin: 'B0REMA001',
      sku: 'MRC-MAVIN-001',
      rrpGbp: 55,
      materialSpec: 'Heavyweight Fleece & 180g Vinyl Gatefold',
      colorway: 'Crimson Red / Velvet Black',
      imageUrl: DEFAULT_GENERATED_HOODIE,
      status: 'Pending Review',
      version: 1,
      updatedAt: '2026-11-28',
      revisions: [
        {
          id: 'rev-m1',
          version: 1,
          authorRole: 'agency',
          authorName: 'Tega Oghenejobo',
          action: 'submitted',
          targetArea: 'UK Tour Merch Bundle',
          comment: 'Submitted gatefold vinyl and embroidered hoodie bundle for Rema approval.',
          createdAt: '2026-11-28',
        },
      ],
    },
    {
      id: 'conc-3',
      agencyId: 'ag-hybe',
      talentId: 'tal-bts',
      talentName: 'BTS',
      brandId: 'brd-bt21-hybe',
      brandName: 'BTS Official Collector Merch',
      collectionName: 'SMCU Collector Edition',
      title: 'BTS Special Edition Photobook & Collector Tote',
      category: 'Collectibles & Accessories',
      asin: 'B0BTS001',
      sku: 'MRC-HYBE-001',
      rrpGbp: 48,
      materialSpec: 'Recycled Canvas & Hardcover Metallic Foil',
      colorway: 'Purple Dream / Midnight',
      imageUrl: DEFAULT_GENERATED_TOTE,
      status: 'Approved',
      version: 1,
      updatedAt: '2026-11-27',
      revisions: [
        {
          id: 'rev-h1',
          version: 1,
          authorRole: 'agency',
          authorName: 'Min-Jun Park',
          action: 'approved',
          targetArea: 'Packaging Spec',
          comment: 'Approved for UK WePrep staging.',
          createdAt: '2026-11-27',
        },
      ],
    },
  ];
}

const BRAND_LOGO_BY_ID: Record<string, string> = {
  'brd-speed-store': '/images/brands/speed-store.jpg',
  'brd-the-outset': '/images/brands/the-outset.png',
  'brd-draper-james': '/images/brands/draper-james.jpg',
  'brd-feastables': '/images/brands/feastables.jpg',
  'brd-cecred': '/images/brands/cecred.jpg',
  'brd-prime': '/images/brands/prime-hydration.png',
  'brd-florence': '/images/brands/florence-by-mills.jpg',
  'brd-aviation-wrexham': '/images/brands/aviation-gin.png',
};

const REAL_SKU_IMAGE_BY_BRAND: Record<string, string[]> = {
  'brd-speed-store': ['/images/products/speed-hoodie.jpg', '/images/products/speed-fwc-tee.png'],
  'brd-the-outset': ['/images/products/the-outset-kit.png'],
  'brd-draper-james': ['/images/products/draper-james-denim-jacket.jpg'],
  'brd-feastables': ['/images/products/feastables-milk-pack.png', '/images/products/feastables-pb-cups.png'],
  'brd-cecred': ['/images/products/cecred-ritual-shampoo.jpg'],
  'brd-prime': ['/images/products/prime-ksi-nightmare.png'],
  'brd-florence': ['/images/products/florence-suite-trio.jpg'],
  'brd-aviation-wrexham': ['/images/products/aviation-gin-bottle.webp'],
};

interface SkuBlueprint {
  suffix: string;
  titleBuilder: (brandLabel: string, cleanTalent: string) => string;
  silhouette: ProductSilhouette;
  subtitle: string;
  priceGbp: number;
  rating: number;
  reviewCount: number;
  badgeText: string;
  material: string;
  categorySlot: number; // index into navPages
}

function getSkuBlueprintsForVertical(
  brandId: string,
  vertical: AgencyTalentRecord['vertical'],
  brandLabel: string
): SkuBlueprint[] {
  const hay = `${brandId} ${brandLabel}`.toLowerCase();
  const isBeauty =
    hay.includes('outset') ||
    hay.includes('cecred') ||
    hay.includes('fenty') ||
    hay.includes('beauty') ||
    hay.includes('skincare') ||
    hay.includes('nush');
  const isFoodDrink =
    hay.includes('feastables') ||
    hay.includes('prime') ||
    hay.includes('aviation') ||
    hay.includes('pizza') ||
    hay.includes('pam') ||
    hay.includes('wine');

  if (isBeauty) {
    return [
      {
        suffix: 'SERUM',
        titleBuilder: (b) => `${b} Signature Prep Barrier Serum (30ml)`,
        silhouette: 'bottle',
        subtitle: 'Hyaluroset Complex',
        priceGbp: 42.0,
        rating: 4.9,
        reviewCount: 418,
        badgeText: 'Amazon UK Bestseller',
        material: 'Clinically Tested Botanical Formula · 30ml',
        categorySlot: 0,
      },
      {
        suffix: 'CREAM',
        titleBuilder: (b) => `${b} Daily Botanical Moisture Elixir (50ml)`,
        silhouette: 'bottle',
        subtitle: 'Daily Barrier Care',
        priceGbp: 38.5,
        rating: 4.8,
        reviewCount: 264,
        badgeText: 'UK Prime Exclusive',
        material: 'Vegan Fragrance-Free Emulsion · 50ml',
        categorySlot: 1,
      },
      {
        suffix: 'VANITY',
        titleBuilder: (b, t) => `${b} × ${t} Organic Canvas Vanity Tote`,
        silhouette: 'tote',
        subtitle: 'Autograph Edition',
        priceGbp: 29.0,
        rating: 4.8,
        reviewCount: 152,
        badgeText: 'Limited Capsule',
        material: '14oz Unbleached Organic Canvas with Signature Print',
        categorySlot: 2,
      },
      {
        suffix: 'FLEECE',
        titleBuilder: (b) => `${b} Studio Lounge Heavyweight Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Atelier Collection',
        priceGbp: 68.0,
        rating: 4.9,
        reviewCount: 119,
        badgeText: 'Official Merch',
        material: '420gsm Brushed Organic Fleece · Embroidered Crest',
        categorySlot: 1,
      },
      {
        suffix: 'BOOK',
        titleBuilder: (b, t) => `${t}: ${b} Ritual Hardcover Lookbook`,
        silhouette: 'book',
        subtitle: 'Foil Signed Sleeve',
        priceGbp: 26.0,
        rating: 4.7,
        reviewCount: 94,
        badgeText: 'Collector Print',
        material: 'Linen-Bound 180pp Hardcover with Gold Foil Stamp',
        categorySlot: 2,
      },
    ];
  }

  if (isFoodDrink) {
    return [
      {
        suffix: 'PACK',
        titleBuilder: (b) => `${b} Official UK Hero Pack & Signature Bundle`,
        silhouette: 'bottle',
        subtitle: 'Official UK Pack',
        priceGbp: 24.99,
        rating: 4.9,
        reviewCount: 842,
        badgeText: 'Amazon UK Choice',
        material: 'UK Compliant Multipack Formulation · Brand Registry',
        categorySlot: 0,
      },
      {
        suffix: 'HOODIE',
        titleBuilder: (b, t) => `${b} × ${t} Heavyweight Signature Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Crest & Autograph',
        priceGbp: 64.0,
        rating: 4.8,
        reviewCount: 310,
        badgeText: 'Fan Favourite',
        material: '440gsm Heavyweight Cotton · Chest Logo & Signature',
        categorySlot: 1,
      },
      {
        suffix: 'TEE',
        titleBuilder: (b) => `${b} Official Studio Graphic Crewneck Tee`,
        silhouette: 'tee',
        subtitle: 'UK Drop 2026',
        priceGbp: 34.0,
        rating: 4.8,
        reviewCount: 225,
        badgeText: 'Prime Next-Day',
        material: '280gsm Combed Jersey · Screenprinted Crest',
        categorySlot: 1,
      },
      {
        suffix: 'FLASK',
        titleBuilder: (b) => `${b} Matte Insulated Hydration Tumbler (750ml)`,
        silhouette: 'tumbler',
        subtitle: 'Laser Engraved',
        priceGbp: 28.0,
        rating: 4.9,
        reviewCount: 194,
        badgeText: 'Official Drinkware',
        material: 'Double-Wall Stainless Steel · Laser Autograph',
        categorySlot: 2,
      },
      {
        suffix: 'CAP',
        titleBuilder: (b) => `${b} Embroidered Structured 6-Panel Cap`,
        silhouette: 'cap',
        subtitle: 'Woven Crest Badge',
        priceGbp: 26.0,
        rating: 4.7,
        reviewCount: 141,
        badgeText: 'UK Exclusive',
        material: 'Brushed Cotton Twill · 3D Raised Crest Embroidery',
        categorySlot: 2,
      },
    ];
  }

  if (vertical === 'Music') {
    return [
      {
        suffix: 'HOODIE',
        titleBuilder: (b, t) => `${t} · ${b} Heavyweight UK Tour Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Official Tour Crest',
        priceGbp: 68.0,
        rating: 4.9,
        reviewCount: 486,
        badgeText: 'Amazon UK Bestseller',
        material: '440gsm Organic Heavyweight Fleece · Woven Emblem & Autograph',
        categorySlot: 0,
      },
      {
        suffix: 'VINYL',
        titleBuilder: (b, t) => `${t} — ${b} Deluxe 180g Collector Gatefold Vinyl`,
        silhouette: 'vinyl',
        subtitle: 'UK Collector Pressing',
        priceGbp: 36.0,
        rating: 4.9,
        reviewCount: 612,
        badgeText: 'Deluxe 180g LP',
        material: 'Gatefold Sleeve + Foil Stamped Signature Insert',
        categorySlot: 0,
      },
      {
        suffix: 'TEE',
        titleBuilder: (b, t) => `${t} · ${b} Boxy Graphic Tour T-Shirt`,
        silhouette: 'tee',
        subtitle: 'London Live Capsule',
        priceGbp: 36.0,
        rating: 4.8,
        reviewCount: 304,
        badgeText: 'Prime Next-Day',
        material: '280gsm Vintage Wash Cotton · Front Crest Print',
        categorySlot: 1,
      },
      {
        suffix: 'CAP',
        titleBuilder: (b) => `${b} Embroidered Monogram Tour Cap`,
        silhouette: 'cap',
        subtitle: 'Side Signature Stitch',
        priceGbp: 28.0,
        rating: 4.8,
        reviewCount: 179,
        badgeText: 'Official Tour Drop',
        material: 'Structured Twill · 3D Crest & Side Autograph',
        categorySlot: 2,
      },
      {
        suffix: 'TOTE',
        titleBuilder: (b, t) => `${t} · ${b} Heavy Canvas Record Tote & Photobook`,
        silhouette: 'tote',
        subtitle: 'Vinyl Carry Spec',
        priceGbp: 32.0,
        rating: 4.8,
        reviewCount: 148,
        badgeText: 'Collector Bundle',
        material: '16oz Heavy Canvas · Reinforced LP Strap Sizing',
        categorySlot: 2,
      },
    ];
  }

  if (vertical === 'Sports') {
    return [
      {
        suffix: 'HOODIE',
        titleBuilder: (b, t) => `${t} · ${b} Pro-Weight Stadium Crest Hoodie`,
        silhouette: 'hoodie',
        subtitle: 'Player Signature Spec',
        priceGbp: 65.0,
        rating: 4.9,
        reviewCount: 392,
        badgeText: 'Amazon UK Choice',
        material: '440gsm Athletic Terry · Raised Emblem & Autograph',
        categorySlot: 0,
      },
      {
        suffix: 'TEE',
        titleBuilder: (b, t) => `${t} · ${b} Matchday Performance Graphic Tee`,
        silhouette: 'tee',
        subtitle: 'UK Matchday Drop',
        priceGbp: 35.0,
        rating: 4.8,
        reviewCount: 247,
        badgeText: 'Official Kit',
        material: 'Breathable 260gsm Cotton-Tech Jersey',
        categorySlot: 1,
      },
      {
        suffix: 'CAP',
        titleBuilder: (b) => `${b} Structured Sideline Crest Cap`,
        silhouette: 'cap',
        subtitle: 'Embroidered Crest',
        priceGbp: 27.0,
        rating: 4.8,
        reviewCount: 185,
        badgeText: 'Prime Eligible',
        material: 'Structured Performance Twill · Official Hologram Tag',
        categorySlot: 2,
      },
      {
        suffix: 'FLASK',
        titleBuilder: (b, t) => `${t} · ${b} Matte Insulated Pitch Tumbler`,
        silhouette: 'tumbler',
        subtitle: 'Hydration Series',
        priceGbp: 29.0,
        rating: 4.9,
        reviewCount: 163,
        badgeText: 'Athlete Spec',
        material: 'Laser-Etched Signature Steel Vessel (750ml)',
        categorySlot: 2,
      },
      {
        suffix: 'TOTE',
        titleBuilder: (b) => `${b} Clubhouse Heavy Canvas Gear Tote`,
        silhouette: 'tote',
        subtitle: 'Reinforced Webbing',
        priceGbp: 34.0,
        rating: 4.7,
        reviewCount: 118,
        badgeText: 'Limited UK Run',
        material: '16oz Heavyweight Duck Canvas with Internal Zip Pocket',
        categorySlot: 1,
      },
    ];
  }

  // Digital Creators, Film & TV, Podcasts & Media
  return [
    {
      suffix: 'HOODIE',
      titleBuilder: (b, t) => `${b} · ${t} Official Heavyweight Signature Hoodie`,
      silhouette: 'hoodie',
      subtitle: 'Crest & Autograph',
      priceGbp: 59.0,
      rating: 4.9,
      reviewCount: 412,
      badgeText: 'Amazon UK Bestseller',
      material: '440gsm 100% Organic Cotton · Printed Crest & Autograph',
      categorySlot: 0,
    },
    {
      suffix: 'TEE',
      titleBuilder: (b, t) => `${b} × ${t} Official UK Studio Graphic Tee`,
      silhouette: 'tee',
      subtitle: 'Signature Drop',
      priceGbp: 32.0,
      rating: 4.8,
      reviewCount: 289,
      badgeText: 'Prime Next-Day',
      material: '280gsm Heavyweight Combed Cotton · Screenprinted Lockup',
      categorySlot: 1,
    },
    {
      suffix: 'CAP',
      titleBuilder: (b) => `${b} Embroidered Monogram Structured Cap`,
      silhouette: 'cap',
      subtitle: '3D Crest Stitch',
      priceGbp: 26.0,
      rating: 4.8,
      reviewCount: 174,
      badgeText: 'Official Merch',
      material: '100% Organic Cotton Twill · Autograph Side Stitch',
      categorySlot: 2,
    },
    {
      suffix: 'TOTE',
      titleBuilder: (b, t) => `${b} · ${t} Archival Canvas Carryall Tote`,
      silhouette: 'tote',
      subtitle: 'Official Print Spec',
      priceGbp: 28.0,
      rating: 4.7,
      reviewCount: 143,
      badgeText: 'UK Capsule',
      material: '14oz Reinforced Organic Canvas · Woven Brand Tag',
      categorySlot: 2,
    },
    {
      suffix: 'BOOK',
      titleBuilder: (b, t) => `${t} — ${b} Signed Collector Lookbook & Flask Gift Set`,
      silhouette: 'tumbler',
      subtitle: 'Signed Collector Edition',
      priceGbp: 38.0,
      rating: 4.9,
      reviewCount: 126,
      badgeText: 'Gift Edition',
      material: 'Matte Engraved Vessel + Signed Authenticity Card',
      categorySlot: 0,
    },
  ];
}

export function buildTailoredStoreRecord(input: {
  brandId: string;
  agencyId: string;
  agencyName: string;
  agencyShortCode: string;
  agencyAccentHex: string;
  talent: AgencyTalentRecord;
  overrideMeta?: Partial<AmazonUkStoreConfig>;
}): AmazonUkStoreConfig {
  const { brandId, agencyId, agencyName, agencyShortCode, agencyAccentHex, talent, overrideMeta } = input;
  const brandLabel = talent.brandNames[0] || `${talent.name} Official`;
  const cleanTalent = talent.name.replace(/\s*\([^)]*\)/g, '').trim();
  const theme = resolveBrandStoreTheme({
    brandId,
    talentName: talent.name,
    brandName: brandLabel,
    vertical: talent.vertical,
    agencyAccentHex,
  });

  const navPages =
    overrideMeta?.navPages ??
    (talent.vertical === 'Music'
      ? ['Featured Drop', 'Tour Apparel', 'Vinyl & Collectibles', 'Brand Story']
      : talent.vertical === 'Sports'
        ? ['Featured Drop', 'Performance Apparel', 'Gear & Drinkware', 'Brand Story']
        : ['Featured Drop', 'Best Sellers', 'Collector Editions', 'Brand Story']);

  const blueprints = getSkuBlueprintsForVertical(brandId, talent.vertical, brandLabel);
  const realPhotos = REAL_SKU_IMAGE_BY_BRAND[brandId] ?? [];

  const products: AmazonStoreProductCard[] = blueprints.map((bp, idx) => {
    const mockupUrl = buildProductMockupUrl(theme, bp.silhouette, bp.subtitle);
    const chosenImg = realPhotos[idx] ?? mockupUrl;
    const categoryPage = navPages[Math.min(bp.categorySlot, navPages.length - 1)] || navPages[0];
    return {
      id: `prod-${brandId}-${idx + 1}`,
      asin:
        talent.ownedAsins[idx] ||
        `B0${agencyShortCode.slice(0, 3).toUpperCase()}${brandId.slice(-3).toUpperCase()}${idx + 1}`,
      title: bp.titleBuilder(brandLabel, cleanTalent),
      priceGbp: bp.priceGbp,
      rating: bp.rating,
      reviewCount: bp.reviewCount,
      primeEligible: true,
      imageUrl: chosenImg,
      badgeText: bp.badgeText,
      material: bp.material,
      dispatchHub: 'Amazon UK Prime · WePrep Ipswich / BHX4',
      categoryPage,
    };
  });

  const brandLogoUrl = BRAND_LOGO_BY_ID[brandId];
  const signatureImageUrl = brandId === 'brd-speed-store' ? '/images/talent/speed-signature.svg' : undefined;
  const heroImg = products[0]?.imageUrl ?? DEFAULT_GENERATED_HERO;

  const aPlusModules: AmazonAPlusModuleBlock[] = [
    {
      id: `ap-${brandId}-header`,
      type: 'HeaderText',
      heading: `${brandLabel} — Authenticated by ${agencyShortCode} · Powered by Mercenta`,
      subhead: 'Amazon.co.uk Brand Registry Verified · Direct 1P Fulfilment',
      bodyCopy:
        talent.ukOpportunitySummary ||
        `Official UK Storefront curated with ${agencyName} under verified Brand Registry protection and local UK replenishment.`,
      imageUrl: brandLogoUrl || products[1]?.imageUrl || heroImg,
    },
    {
      id: `ap-${brandId}-3up`,
      type: 'StandardThreeUp',
      heading: `${cleanTalent} Signature Collection Architecture`,
      subhead: `Custom branded hero SKUs featuring ${theme.wordmark} crest & talent autograph authentication`,
      bodyCopy: '',
      imageUrl: heroImg,
      features: products.slice(0, 3).map((p, idx) => ({
        title: p.title,
        spec: `${p.asin} · £${p.priceGbp.toFixed(2)}`,
        detail: `${p.material}. Ships Prime Next-Day via ${p.dispatchHub}. SKU #0${idx + 1} in the official ${agencyShortCode} launch assortment.`,
      })),
    },
    {
      id: `ap-${brandId}-hotspot`,
      type: 'InteractiveHotspots',
      heading: `Anatomy of the ${theme.wordmark} Flagship Release`,
      subhead: `Autograph authentication, crest craftsmanship & UK specification highlights`,
      bodyCopy: '',
      imageUrl: products[0]?.imageUrl || heroImg,
      hotspots: [
        {
          id: `hs-${brandId}-1`,
          xPct: 50,
          yPct: 36,
          label: `${theme.wordmark} Raised Crest & Monogram`,
          detail: `Precision woven/embossed ${theme.monogram} brand emblem calibrated strictly to ${agencyName} brand guidelines.`,
        },
        {
          id: `hs-${brandId}-2`,
          xPct: 50,
          yPct: 56,
          label: `Authorized ${cleanTalent} Autograph Lockup`,
          detail: `Verified reproduction of ${cleanTalent}'s official signature & Brand Registry serialized authenticity mark.`,
        },
        {
          id: `hs-${brandId}-3`,
          xPct: 35,
          yPct: 72,
          label: 'Amazon UK Prime Material & QC Standard',
          detail: `${products[0]?.material || 'Premium UK Retail Specification'} — pre-cleared for Vendor Central 1P UK dispatch.`,
        },
      ],
    },
  ];

  return {
    brandId,
    agencyId,
    talentId: talent.id,
    talentName: talent.name,
    storeName: overrideMeta?.storeName ?? `${brandLabel} · Official Amazon UK Storefront`,
    amazonUkSlug: overrideMeta?.amazonUkSlug ?? `${brandId.replace(/^brd-/, '')}-uk`,
    heroTitle: overrideMeta?.heroTitle ?? `${cleanTalent} — ${brandLabel} Official UK Drop`,
    heroSubtitle: overrideMeta?.heroSubtitle ?? talent.ukOpportunitySummary,
    heroImageUrl: heroImg,
    talentPortraitUrl: talent.portraitUrl,
    brandLogoUrl,
    brandPrimaryHex: theme.primaryHex,
    brandAccentHex: theme.accentHex,
    brandMonogram: theme.monogram,
    brandWordmark: theme.wordmark,
    talentSignatureText: theme.signatureText,
    signatureImageUrl,
    brandStoryBgUrl: brandLogoUrl || products[1]?.imageUrl || heroImg,
    brandStoryQuote:
      overrideMeta?.brandStoryQuote ??
      `Official Amazon.co.uk storefront curated by ${agencyName} (${agencyShortCode}) · Powered by Mercenta.`,
    navPages,
    followersCount: overrideMeta?.followersCount ?? 48500,
    approvalStatus: overrideMeta?.approvalStatus ?? 'Live on Amazon UK',
    products,
    aPlusModules,
  };
}

export function createInitialAmazonStores(): AmazonUkStoreConfig[] {
  const FLAGSHIP_OVERRIDES: Record<string, Partial<AmazonUkStoreConfig>> = {
    'brd-speed-store': {
      storeName: 'speed.store Official Amazon UK Storefront',
      amazonUkSlug: 'speed-store-uk',
      heroTitle: 'IShowSpeed — speed.store UK Champions Streetwear',
      heroSubtitle: 'Direct-to-consumer 440gsm heavyweight cotton, crest tees, and autographed UK tour capsules.',
      brandStoryQuote: 'Live from London — exclusive UK tour drops and authenticated Prime apparel.',
      navPages: ['Featured Drop', 'Hoodies & Tees', 'Accessories', 'Brand Story'],
      followersCount: 142000,
    },
    'brd-the-outset': {
      storeName: 'The Outset Official Amazon UK Luxury Beauty Storefront',
      amazonUkSlug: 'the-outset-uk',
      heroTitle: 'Scarlett Johansson — The Outset Clean Minimalist Skincare',
      heroSubtitle: 'Clinically tested Hyaluroset Complex formulations engineered for UK Premium Beauty Prime.',
      brandStoryQuote: 'Clean, gentle, effective daily essentials created by Scarlett Johansson & Kate Foster.',
      navPages: ['Featured Drop', 'Daily Ritual', 'Gift Sets', 'Brand Story'],
      followersCount: 96400,
    },
    'brd-draper-james': {
      storeName: 'Draper James Official UK Lifestyle & Giftware Store',
      amazonUkSlug: 'draper-james-uk',
      heroTitle: 'Reese Witherspoon — Draper James & Book Club UK',
      heroSubtitle: 'Botanical tote bags, curated denim, stationery, and weekend lifestyle gifting via WePrep Ipswich.',
      brandStoryQuote: 'Timeless Southern grace meets British weekend lifestyle gifting.',
      navPages: ['Featured Drop', 'Apparel & Totes', 'Book Club Edits', 'Brand Story'],
      followersCount: 74200,
    },
    'brd-bt21-hybe': {
      storeName: 'BTS Official Amazon UK Storefront',
      amazonUkSlug: 'bts-official-uk',
      heroTitle: 'BTS — Special Edition Collector Merch & SMCU Editions',
      heroSubtitle: 'Official HYBE Co. licensed tour hoodies, collector 180g vinyl pressings, and photobooks for UK ARMY.',
      brandStoryQuote: 'Official collectibles shipped directly from UK fulfilment hubs with Brand Registry protection.',
      navPages: ['Featured Drop', 'Tour Apparel', 'Vinyl & Collectibles', 'Brand Story'],
      followersCount: 385000,
    },
    'brd-rema-mavin': {
      storeName: 'Rema · Rave & Roses Amazon UK Storefront',
      amazonUkSlug: 'rema-mavin-uk',
      heroTitle: 'Rema — Rave & Roses O2 Arena Limited Vinyl & Tour Merch',
      heroSubtitle: 'Mavin Records authentic heavyweight tour streetwear and gatefold 180g vinyl drops on Amazon UK.',
      brandStoryQuote: 'Sound of Africa meets UK Prime commerce.',
      navPages: ['Featured Drop', 'Tour Apparel', 'Vinyl & Collectibles', 'Brand Story'],
      followersCount: 89000,
    },
  };

  const stores: AmazonUkStoreConfig[] = [];
  const seenBrands = new Set<string>();
  for (const ag of createInitialAgencies()) {
    for (const tal of ag.talents) {
      if (tal.portalAccessStatus !== 'active') continue;
      const brandId = tal.primaryBrandId || `brd-${tal.id.replace(/^tal-/, '')}`;
      if (seenBrands.has(brandId)) continue;
      seenBrands.add(brandId);

      stores.push(
        buildTailoredStoreRecord({
          brandId,
          agencyId: ag.id,
          agencyName: ag.name,
          agencyShortCode: ag.shortCode,
          agencyAccentHex: ag.accentHex,
          talent: tal,
          overrideMeta: FLAGSHIP_OVERRIDES[brandId],
        })
      );
    }
  }

  return stores;
}

export function createInitialAPlusDocs(): APlusDocumentRecord[] {
  return [
    {
      id: 'apdoc-1',
      brandId: 'brd-speed-store',
      brandName: 'speed.store Official Merch',
      vertical: 'talent_commerce',
      title: 'speed.store Official Amazon UK Storefront A+ Module',
      targetAsins: ['B0SPEEDHD1'],
      headline: 'Official Roster-Verified UK Creator Streetwear',
      bodySections: [
        'Crafted under direct Creative Artists Agency (CAA) brand protection and UK Brand Registry authorization.',
        '100% Organic Cotton 440gsm heavyweight fleece manufactured specifically for UK Prime dispatch.',
      ],
      containsSyntheticPeopleAi: false,
      submissionPath: 'sp_api_direct',
      status: 'submitted_sp_api',
      tosPassed: true,
      tosViolations: [],
      tosWarnings: [],
      updatedAt: '2026-11-28',
    },
  ];
}

export function createInitialVineNominations(): VineNominationRecord[] {
  return [
    {
      id: 'vine-1',
      brandId: 'brd-speed-store',
      brandName: 'speed.store Official Merch',
      vertical: 'talent_commerce',
      asin: 'B0SPEEDHD1',
      productTitle: 'Speed UK Champions Heavyweight Hoodie 440gsm',
      reviewCount: 4,
      inStockUnits: 250,
      browseNode: 'Amazon.co.uk Verified Node',
      tierRequested: 'top_30_units',
      eligible: true,
      blockingReasons: [],
      status: 'enrolled_in_vendor_central',
      vendorCentralRefId: 'VC-VINE-UK-88421',
      updatedAt: '2026-11-27',
    },
  ];
}

export function createInitialMarketingPackages(): MarketingPackageRecord[] {
  return [
    {
      id: 'vssm-1',
      brandId: 'brd-speed-store',
      brandName: 'speed.store Official Merch',
      vertical: 'talent_commerce',
      packageType: 'storefront_spotlight',
      title: 'Amazon.co.uk Q4 Creator Spotlight Banner & Lightning Deal',
      fundingModel: 'Vendor-Funded (VSS-M)',
      coOpCapGbp: 5000,
      proposedBudgetGbp: 3500,
      status: 'active',
      vssMTermsAccepted: true,
      impressions: 142000,
      clicks: 8900,
      attributedSalesGbp: 34100,
      updatedAt: '2026-11-28',
    },
  ];
}

export function createInitialCommercialSettings(): Record<string, BrandCommercialSettings> {
  return {
    'brd-speed-store': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-the-outset': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-draper-james': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-service95': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-aviation-wrexham': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-florence': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-tru-kolors': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-gn-wines': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-feastables': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-cecred': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-bt21-hybe': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-prime': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-rema-mavin': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-tiwa-temple': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-burna-space': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
    'brd-asake-plug': {
      serviceMode: 'managed',
      brandRegistryStatus: 'verified',
      modules: { vineEnabled: true, aPlusEnabled: true, marketingPackagesEnabled: true },
    },
  };
}
