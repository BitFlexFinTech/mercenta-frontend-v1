/**
 * §R51b — THE ONE OWNER OF THE AMAZON VENDOR (1P) FEED SYNC (mock-first).
 *
 * WHAT IT DOES. One pull of the retail channel's vendor feed, on a schedule:
 *   1. READ through the existing seam (`src/lib/spapi` — the MockAmazon client until
 *      real credentials exist, then the real client; the CALLER selects, so this
 *      owner makes NO live call of its own and ZERO calls without credentials);
 *   2. ROUTE each order to its brand from the order's OWN lines, REUSING the
 *      canonical router (`routeChannelPurchaseOrder`) — a PO whose lines match no
 *      product, or that crosses two brands, is REFUSED, never filed against a guess;
 *   3. WRITE the order and its lines into the `vendor_*` tables through the EXISTING
 *      persistence port, idempotently on the canonical text id, and record ONE
 *      `vendor_sync_runs` row for the pull;
 *   4. FAIL CLOSED. A refused order is counted, not hidden; if ANY write fails the
 *      pull is reported `partial`/`failed`, never "complete". A simulated row is
 *      stamped `simulated` so it can never be read as a live channel outcome.
 *
 * The business model this serves (`.clinerules/mercenta-business-model.md`): the
 * retail channel issues the PO to MERCENTA; Mercenta identifies the brand from the
 * order and routes it into that brand's workspace. Mercenta is the single 1P vendor;
 * the BRAND is the tenant, and that tenant is DERIVED here, never supplied.
 */
import { getDomainRepository, MERCENTA_OPS_TENANT } from '@/data/domainRepository';
import {
  CHANNEL_PO_SOURCE,
  routeChannelPurchaseOrder,
  type ChannelCatalogueEntry,
  type ChannelPoReader,
} from '@/lib/commerce/channelPurchaseOrderIngestion';
import type { ChannelPurchaseOrder } from '@/lib/spapi/client';
import type {
  VendorPoLine,
  VendorPurchaseOrder,
  VendorShipment,
  VendorSyncRun,
} from './vendorTypes';

/** How far back a pull reads when the caller does not state a window. */
const DEFAULT_LOOKBACK_MS = 30 * 24 * 60 * 60 * 1000;

export interface VendorSyncInput {
  /** The seam the CALLER selected (mock or real). This owner never picks it. */
  reader: ChannelPoReader;
  /** The routing catalogue — the products Mercenta may sell on the channel. */
  catalogue: ChannelCatalogueEntry[];
  /** Which seam produced the reader, stated by the caller — never inferred here. */
  mode: 'mock' | 'real';
  /** The read window start (ISO). Defaults to 30 days before `now`. */
  sinceIso?: string;
  now?: Date;
  /** Deterministic run id (used by the gate). Defaults to a time-based id. */
  runId?: string;
}

export interface VendorSyncResult {
  ok: boolean;
  mode: 'mock' | 'real';
  /** The ONE run-log row written for this pull. */
  run: VendorSyncRun;
  /** How many orders the channel returned. */
  polled: number;
  /** How many orders were routed and written (their lines too). */
  written: number;
  /** How many orders were REFUSED (unroutable / crossing tenants). */
  refused: number;
  /** Present whenever the pull did not complete — never hidden. */
  error?: string;
}

/** The canonical ids — deterministic, so a replay upserts instead of duplicating. */
export function vendorPoId(channelPoNumber: string): string {
  return `vpo-${channelPoNumber}`;
}
export function vendorPoLineId(channelPoNumber: string, index: number): string {
  return `vpol-${channelPoNumber}-${index}`;
}

/** Build the canonical vendor rows from one channel order (pure — the gate runs it). */
export function buildVendorRows(
  cp: ChannelPurchaseOrder,
  brandId: string,
  currency = 'GBP'
): { po: VendorPurchaseOrder; lines: VendorPoLine[] } {
  const poId = vendorPoId(cp.purchaseOrderId);
  const orderedAmount =
    Math.round((cp.lines ?? []).reduce((s, l) => s + (l.quantity ?? 0) * (l.unitPrice ?? 0), 0) * 100) / 100;
  const po: VendorPurchaseOrder = {
    id: poId,
    brandId,
    poNumber: cp.purchaseOrderId,
    status: cp.channelStatus === 'cancelled' ? 'cancelled' : 'new',
    currency,
    orderedAmount,
    orderDate: cp.orderDate,
    shipWindowStart: cp.shipWindowStart,
    shipWindowEnd: cp.shipWindowEnd,
    deliveryWindowStart: cp.deliveryWindowStart,
    deliveryWindowEnd: cp.deliveryWindowEnd,
    simulated: cp.simulated,
  };
  const lines: VendorPoLine[] = (cp.lines ?? []).map((l, i) => ({
    id: vendorPoLineId(cp.purchaseOrderId, i),
    brandId,
    poId,
    asin: l.asin,
    vendorSku: l.vendorSku,
    orderedQty: l.quantity,
    unitCost: l.unitPrice,
    currency,
    status: 'pending',
    simulated: cp.simulated,
  }));
  return { po, lines };
}

/** Apply a terminal state + counts to the run row. */
const finish = (
  run: VendorSyncRun,
  status: VendorSyncRun['status'],
  counts: Record<string, number>,
  finishedAt: string,
  error?: string
): VendorSyncRun => ({ ...run, status, counts, finishedAt, ...(error ? { error } : {}) });

export async function runVendorSync(input: VendorSyncInput): Promise<VendorSyncResult> {
  const now = input.now ?? new Date();
  const finishedAt = now.toISOString();
  const repo = getDomainRepository();
  const runId = input.runId ?? `vsync-${input.mode}-${finishedAt}`;
  const base: VendorSyncRun = {
    id: runId,
    source: CHANNEL_PO_SOURCE,
    status: 'running',
    simulated: input.mode === 'mock',
    startedAt: input.sinceIso ?? new Date(now.getTime() - DEFAULT_LOOKBACK_MS).toISOString(),
  };
  // The run log belongs to Mercenta operations, not to any one brand.
  await repo.persistVendorSyncRun(base, MERCENTA_OPS_TENANT);

  let polled = 0;
  let written = 0;
  let refused = 0;

  const fail = async (error: string): Promise<VendorSyncResult> => {
    const run = finish(base, 'failed', { polled, written, refused }, finishedAt, error);
    await repo.persistVendorSyncRun(run, MERCENTA_OPS_TENANT);
    return { ok: false, mode: input.mode, run, polled, written, refused, error };
  };

  let read: { ok: boolean; purchaseOrders?: ChannelPurchaseOrder[]; error?: string };
  try {
    read = await input.reader.fetchPurchaseOrders(base.startedAt);
  } catch (err) {
    return fail(`VENDOR_SYNC_READ_FAILED: ${String(err)}`);
  }
  if (!read.ok) return fail(`VENDOR_SYNC_READ_REFUSED: ${read.error ?? 'unknown'}`);

  const orders = read.purchaseOrders ?? [];
  polled = orders.length;

  for (const cp of orders) {
    // Defensive: a mock pull must never carry a row that claims to be live.
    if (input.mode === 'mock' && cp.simulated === false) {
      return fail(`VENDOR_SYNC_PROVENANCE_MISMATCH: ${cp.purchaseOrderId}`);
    }
    const verdict = routeChannelPurchaseOrder(cp, input.catalogue);
    if (!verdict.ok) {
      refused += 1;
      continue; // fail closed — an unroutable order is never filed against a guess
    }
    const { po, lines } = buildVendorRows(cp, verdict.brandId);
    const poWrite = await repo.persistVendorPurchaseOrder(po, verdict.brandId);
    if (!poWrite.ok) return fail(`VENDOR_SYNC_WRITE_FAILED: ${poWrite.error}`);
    for (const line of lines) {
      const w = await repo.persistVendorPoLine(line, verdict.brandId);
      if (!w.ok) return fail(`VENDOR_SYNC_WRITE_FAILED: ${w.error}`);
    }
    written += 1;
  }

  // A pull that refused anything is `partial` — honest, never called complete.
  const run = finish(base, refused > 0 ? 'partial' : 'ok', { polled, written, refused }, finishedAt);
  await repo.persistVendorSyncRun(run, MERCENTA_OPS_TENANT);
  return { ok: true, mode: input.mode, run, polled, written, refused };
}

/** The vendor shipment (ASN) row builder — used by the view / a later write path. */
export function buildVendorShipment(input: {
  shipmentConfirmationId: string;
  brandId: string;
  poNumber?: string;
  shipToFc?: string;
  carrier?: string;
  tracking?: string;
  units?: number;
  status?: string;
  simulated: boolean;
}): VendorShipment {
  return {
    id: `vshp-${input.shipmentConfirmationId}`,
    brandId: input.brandId,
    poId: input.poNumber ? vendorPoId(input.poNumber) : undefined,
    shipmentConfirmationId: input.shipmentConfirmationId,
    shipToFc: input.shipToFc,
    carrier: input.carrier,
    tracking: input.tracking,
    units: input.units,
    status: input.status,
    simulated: input.simulated,
  };
}
