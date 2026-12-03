export interface APlusToSAuditResult {
  passed: boolean;
  violations: string[];
  warnings: string[];
}

export interface VineEligibilityInput {
  asin: string;
  productTitle: string;
  isBrandRegistered: boolean;
  hasActiveRetailOffer: boolean;
  inStockUnits: number;
  reviewCount: number;
  browseNode: string;
  hasProductImage: boolean;
  hasDescription: boolean;
  isAdultProduct?: boolean;
  isDigitalProduct?: boolean;
  isBulkyFurniture?: boolean;
  requiresMultiBundleDelivery?: boolean;
  requiresSeparateProductOrder?: boolean;
  correspondsToExactPdp?: boolean;
  vertical?: 'core' | 'bws' | 'talent_commerce';
  bwsAbvAndComplianceReady?: boolean;
}

export interface VineEligibilityResult {
  eligible: boolean;
  checks: Array<{ id: string; label: string; passed: boolean; detail: string }>;
  blockingReasons: string[];
}

const BANNED_APLUS_PHRASES: Array<{ pattern: RegExp; rule: string }> = [
  {
    pattern: /\b(buy now|add to cart|shop with us|get yours today|order now|click here|purchase now)\b/i,
    rule: 'Direct purchase call-to-action prohibited under Amazon UK A+ Content Guidelines.',
  },
  {
    pattern: /\b(cheap|affordable|on sale|special offer|discount|bonus|free delivery|free shipping|best price|lowest price|money back)\b/i,
    rule: 'Pricing, sale, shipping, or promotional discount claims are prohibited in A+ Content.',
  },
  {
    pattern: /(£|\$|€)\s*\d+/i,
    rule: 'Specific monetary amounts and pricing figures cannot appear in A+ Content copy.',
  },
  {
    pattern: /\b(christmas special|black friday|cyber monday|summer sale|new arrival|latest release|buy today)\b/i,
    rule: 'Time-sensitive or seasonal promotional hooks are prohibited under Amazon A+ Content rules.',
  },
  {
    pattern: /\b(number one|#1|the best|top rated|most popular|unbeatable|ultimate|world'?s best)\b/i,
    rule: 'Unsubstantiated superlatives (#1, Best, Ultimate) require documented UK substantiation.',
  },
  {
    pattern: /\b(5 stars?|five stars?|verified purchase|customer review)\b/i,
    rule: 'Customer review excerpts and star rating snippets are prohibited inside A+ modules.',
  },
  {
    pattern: /(https?:\/\/|www\.|@|\.co\.uk\/|\.com\/)/i,
    rule: 'External website URLs, email addresses, and off-Amazon contact links are prohibited.',
  },
];

const SUBSTANTIATION_CLAIM_RE = /\b(certified|clinically proven|tested|recommended by|award[- ]winning|validated)\b/i;
const YEAR_OR_SOURCE_RE = /\b(202[3-6]|iso|ukca|ce mark|dermatologist|brcgs|soil association|fsc|organic)\b/i;
const BWS_PROHIBITED_RE = /\b(get drunk|binge|irresponsible|youth|teen|underage|cure|health benefit|therapeutic|hangover cure)\b/i;
const HEALTH_PROHIBITED_RE = /\b(cures|treats disease|prevents cancer|guaranteed weight loss|permanent results)\b/i;

export function validateAPlusUkContent(input: {
  title: string;
  headline: string;
  bodySections: string[];
  vertical: 'core' | 'bws' | 'talent_commerce';
  containsSyntheticPeopleAi?: boolean;
  publicationQuoteCount?: number;
}): APlusToSAuditResult {
  const combined = [input.title, input.headline, ...input.bodySections].join('\n');
  const violations: string[] = [];
  const warnings: string[] = [];

  for (const check of BANNED_APLUS_PHRASES) {
    if (check.pattern.test(combined)) {
      violations.push(check.rule);
    }
  }

  if (SUBSTANTIATION_CLAIM_RE.test(combined) && !YEAR_OR_SOURCE_RE.test(combined)) {
    violations.push(
      'Performance/certification terms (Certified, Tested, Award-winning) require explicit certifying body & year (2024–2026) directly in copy.'
    );
  }

  if (HEALTH_PROHIBITED_RE.test(combined)) {
    violations.push('Unauthorised medical, disease-treatment, or weight-loss claims violate UK ASA/MHRA and Amazon UK policy.');
  }

  if (input.vertical === 'bws' && BWS_PROHIBITED_RE.test(combined)) {
    violations.push('Copy violates UK CAP Section 18 alcohol advertising standards for BWS brands.');
  }

  if ((input.publicationQuoteCount ?? 0) > 4) {
    violations.push('Amazon A+ Content caps attributed publication/press quotes at a maximum of 4.');
  }

  if (input.containsSyntheticPeopleAi) {
    warnings.push(
      'AI-generated people metadata flag enabled (`contains-synthetic-performer`) — required disclosure will attach automatically on SP-API upload.'
    );
  }

  if (!combined.trim()) {
    violations.push('A+ Content modules require descriptive UK consumer copy before submission.');
  }

  return {
    passed: violations.length === 0,
    violations,
    warnings,
  };
}

export function validateAmazonVineEligibility(input: VineEligibilityInput): VineEligibilityResult {
  const checks = [
    {
      id: 'brand_registry',
      label: 'Amazon Brand Registry Enrolled',
      passed: input.isBrandRegistered,
      detail: input.isBrandRegistered
        ? 'Verified Brand Registry ownership active.'
        : 'Brand must be enrolled in Amazon Brand Registry before Vine submission.',
    },
    {
      id: 'active_inventory',
      label: 'Active Retail Offer & Available Inventory',
      passed: input.hasActiveRetailOffer && input.inStockUnits > 0,
      detail:
        input.hasActiveRetailOffer && input.inStockUnits > 0
          ? `${input.inStockUnits} sellable units available in UK FC.`
          : 'Requires active retail offer with positive FBA/1P stock.',
    },
    {
      id: 'under_30_reviews',
      label: 'Fewer Than 30 Published Reviews',
      passed: input.reviewCount < 30,
      detail: `${input.reviewCount} published reviews (limit: < 30).`,
    },
    {
      id: 'browse_node_media',
      label: 'Browse Node, Image & Description Complete',
      passed: Boolean(input.browseNode.trim()) && input.hasProductImage && input.hasDescription,
      detail: input.browseNode.trim()
        ? `Classified under ${input.browseNode}`
        : 'Missing valid Amazon UK browse node or listing media/copy.',
    },
    {
      id: 'exclusions_policy',
      label: 'Program Exclusions (No Adult, Digital, Bulky, Bundles, Dependent Parts)',
      passed:
        !input.isAdultProduct &&
        !input.isDigitalProduct &&
        !input.isBulkyFurniture &&
        !input.requiresMultiBundleDelivery &&
        !input.requiresSeparateProductOrder &&
        input.correspondsToExactPdp !== false,
      detail:
        input.isAdultProduct || input.isDigitalProduct || input.isBulkyFurniture
          ? 'Excluded category (adult, digital, or heavy/bulky furniture).'
          : input.requiresMultiBundleDelivery || input.requiresSeparateProductOrder
            ? 'Excluded condition (multi-bundle delivery or requires separate parent product).'
            : input.correspondsToExactPdp === false
              ? 'Product must correspond 1:1 with the exact retail PDP.'
              : 'All Vine category and bundle exclusions cleared.',
    },
  ];

  if (input.vertical === 'bws') {
    checks.push({
      id: 'bws_compliance',
      label: 'UK BWS ABV, Warning Label & Challenge-25 Gating',
      passed: input.bwsAbvAndComplianceReady !== false,
      detail:
        input.bwsAbvAndComplianceReady !== false
          ? 'UK alcohol category approval & ABV metadata verified.'
          : 'BWS ASINs require complete UK ABV & Challenge-25 metadata prior to Vine entry.',
    });
  }

  const blockingReasons = checks.filter((c) => !c.passed).map((c) => `${c.label}: ${c.detail}`);
  return {
    eligible: blockingReasons.length === 0,
    checks,
    blockingReasons,
  };
}
