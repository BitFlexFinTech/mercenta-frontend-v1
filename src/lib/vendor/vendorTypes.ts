/**
 * §R51b — THE AMAZON VENDOR (1P) FEED — the record shapes.
 *
 * ONE owner for the vendor rows the sync WRITES and the portal views will READ.
 * Kept in its own module that imports NOTHING, so both the persistence port
 * (`src/data/domainRepository.ts`) and the sync owner (`./vendorSync.ts`) can share
 * it without an import cycle. These mirror the columns of the `vendor_*` tables
 * (migration 049 in the homepage repo).
 *
 * `simulated` is REQUIRED on every row: a record that could not have come from a
 * live Amazon call is stamped as such, so it can never later be read as a real
 * channel outcome (mock-first preserved). `id` is the CANONICAL id, so a replay of
 * the same read is an idempotent upsert rather than a duplicate.
 */

/** The state of one scheduled pull. */
export type VendorSyncStatus = 'running' | 'ok' | 'partial' | 'failed';

/** ONE pull of the vendor feed (the run log). */
export interface VendorSyncRun {
  id: string;
  /** The channel this pull read. Declared once (`CHANNEL_PO_SOURCE`). */
  source: string;
  status: VendorSyncStatus;
  simulated: boolean;
  startedAt: string;
  finishedAt?: string;
  /** How many rows the pull produced — never a guess; the real counts. */
  counts?: Record<string, number>;
  /** Present only when the pull FAILED — never hidden. */
  error?: string;
}

/** A purchase order as the retail channel issued it, holding the rows for one brand. */
export interface VendorPurchaseOrder {
  id: string;
  brandId: string;
  poNumber: string;
  vendorCode?: string;
  status: string;
  currency?: string;
  /** Derived from the channel's own lines (quantity × unit price). */
  orderedAmount?: number;
  orderDate?: string;
  shipWindowStart?: string;
  shipWindowEnd?: string;
  deliveryWindowStart?: string;
  deliveryWindowEnd?: string;
  simulated: boolean;
}

/** One ordered line of a vendor purchase order. */
export interface VendorPoLine {
  id: string;
  brandId: string;
  poId: string;
  asin?: string;
  ean?: string;
  vendorSku?: string;
  orderedQty?: number;
  acceptedQty?: number;
  unitCost?: number;
  currency?: string;
  status?: string;
  simulated: boolean;
}

/** The ASN a brand / Mercenta sends into an Amazon fulfilment centre. */
export interface VendorShipment {
  id: string;
  brandId: string;
  poId?: string;
  shipmentConfirmationId?: string;
  shipToFc?: string;
  carrier?: string;
  tracking?: string;
  units?: number;
  status?: string;
  simulated: boolean;
}
