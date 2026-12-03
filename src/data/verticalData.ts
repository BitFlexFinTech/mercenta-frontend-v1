/**
 * SINGLE VERTICAL DATA RESOLVER — ENFORCES WORKSPACE ISOLATION
 *
 * Each vertical has its own data resolver and directory boundary:
 *   - `getBwsData()`    → BWS Intelligence workspace ONLY (`@/data/bws/*`)
 *   - `getTalentData()` → Talent Commerce workspace ONLY (`@/data/talent/*`)
 *   - `getCoreData()`   → Mercenta Core workspace ONLY (existing core data)
 *
 * Isolation rule:
 *   - Core components ONLY call `getCoreData()` (or core `@/data/*` stores).
 *   - BWS components ONLY call `getBwsData()` (or `@/data/bws/*`).
 *   - Talent components ONLY call `getTalentData()` (or `@/data/talent/*`).
 */

import * as bwsCore from'./bws/bwsData';
import {
  EXTRA_BRANDS,
  EXTRA_COUNTRIES,
  EXTRA_DISTILLERS,
  EXTRA_SKUS,
  PARTNER_AMAZON_DASHBOARDS,
} from'./bws/globalCatalogExpansion';
import {
  buildFullAmazonUkExpansion,
  buildFullOpportunityExpansion,
  buildFullUkDistributionExpansion,
} from'./bws/fullResearchExpansion';
import {
  SA_WINE_BRANDS,
  SA_WINE_DISTILLERS,
  SA_WINE_FEATURED_PRODUCERS,
  SA_WINE_OUTREACH_LOGS,
  SA_WINE_SKUS,
} from'./bws/southAfricaWineExpansion';

import * as talentSeed from'./talent/seedData';
import * as talentIntelligence from'./talent/intelligenceSeedData';
import * as talentMedia from'./talent/brandProductMedia';
import * as talentCatalog from'./talent/catalogData';
import { VERIFIED_LOCAL_PORTRAITS } from'./talent/talentPortraits';

import {
  ALL_DEMO_BRANDS,
  DEMO_COMPLIANCE_DOCS,
  DEMO_CONTRACTS,
  DEMO_MESSAGES,
  DEMO_PRODUCTS,
  DEMO_PURCHASE_ORDERS,
  DEMO_SHIPMENTS,
} from'./demoData';
import {
  demoAuditLog,
  demoBrands,
  demoComplianceDocs,
  demoContracts,
  demoMessages,
  demoProducts,
  demoPurchaseOrders,
  demoShipments,
} from'./demoStore';

export type OperatingVertical ='core' |'bws' |'talent_commerce';

/**
 * Only call from BWS workspace components.
 */
export function getBwsData() {
  return {
    ...bwsCore,
    expansions: {
      EXTRA_COUNTRIES,
      EXTRA_BRANDS,
      EXTRA_DISTILLERS,
      EXTRA_SKUS,
      PARTNER_AMAZON_DASHBOARDS,
      SA_WINE_FEATURED_PRODUCERS,
      SA_WINE_BRANDS,
      SA_WINE_SKUS,
      SA_WINE_DISTILLERS,
      SA_WINE_OUTREACH_LOGS,
      buildFullUkDistributionExpansion,
      buildFullAmazonUkExpansion,
      buildFullOpportunityExpansion,
    },
  };
}

/**
 * Only call from Talent Commerce workspace components.
 */
export function getTalentData() {
  return {
    seed: talentSeed,
    intelligence: talentIntelligence,
    media: {
      ...talentMedia,
      VERIFIED_LOCAL_PORTRAITS,
    },
    catalog: talentCatalog,
  };
}

/**
 * Only call from Mercenta Core workspace components.
 */
export function getCoreData() {
  return {
    seedBrands: ALL_DEMO_BRANDS,
    seedProducts: DEMO_PRODUCTS,
    seedPurchaseOrders: DEMO_PURCHASE_ORDERS,
    seedShipments: DEMO_SHIPMENTS,
    seedContracts: DEMO_CONTRACTS,
    seedComplianceDocs: DEMO_COMPLIANCE_DOCS,
    seedMessages: DEMO_MESSAGES,
    brands: demoBrands,
    products: demoProducts,
    purchaseOrders: demoPurchaseOrders,
    shipments: demoShipments,
    contracts: demoContracts,
    complianceDocs: demoComplianceDocs,
    messages: demoMessages,
    auditLog: demoAuditLog,
  };
}

export function resolveVerticalData(vertical: OperatingVertical) {
  switch (vertical) {
    case'bws':
      return { vertical:'bws' as const, data: getBwsData() };
    case'talent_commerce':
      return { vertical:'talent_commerce' as const, data: getTalentData() };
    case'core':
    default:
      return { vertical:'core' as const, data: getCoreData() };
  }
}
