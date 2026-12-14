/**
 * §R55 — THE BRAND'S OWN AMAZON (VENDOR 1P) PURCHASE ORDERS — the VIEW.
 *
 * WHAT THIS IS FOR. The owner's stated priority: *a brand must see its own purchase orders.* The
 * rows come from the four `vendor_*` tables (migration 049), read through the ONE persistence port
 * and scoped to the signed-in brand (see `fetchVendorOrdersForBrand`) — NEVER the legacy demo
 * `purchase_orders` table, and NEVER another brand's rows.
 *
 * THE ENGINE IS OPEN SOURCE. The table engine is `@tanstack/react-table` (MIT, v9) — imported, not
 * hand-rolled. We own only the PRESENTATION: the markup, the semantics and the brand tokens
 * (Obsidian Black `#000000`, Signal Orange `#FF6A00`, white and derived greys). The colour gate
 * `scripts/validate-vendor-orders-view.mjs` fails the build on any other literal colour here or in
 * the screen, and on a library-default palette class.
 *
 * THE THREE HONEST STATES THIS MUST SHOW (there is no fourth):
 *   1. DEMO — if ANY row is `simulated` (i.e. it could not have come from a live channel call) the
 *      whole table is demo data, and a DEMO banner says so. Demo and live rows are NEVER presented
 *      as one. If a mix ever appeared, it is called out rather than silently shown as live.
 *   2. EMPTY (live) — "No purchase orders yet.", with one plain sentence saying when they appear.
 *      No spinner left running, no blank panel, no invented row.
 *   3. UNAVAILABLE — the shipment read is not enabled yet, so the shipments section says
 *      "Unavailable, awaiting Amazon permission" instead of showing nothing or a placeholder.
 */
import { useMemo } from 'react';
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import {
  EmptyStateBlock,
  ErrorStateBlock,
  InlineStatus,
  LoadingRows,
  PageHeader,
} from '@/next/components/ConsolePrimitives';
import type { VendorPoLine, VendorPurchaseOrder, VendorShipment } from '@/lib/vendor/vendorTypes';

/**
 * The feature set: CORE ONLY. `tableFeatures({})` gives the row model and header groups the engine
 * needs; no optional feature (sorting, filtering, …) is registered, so nothing is imported that the
 * screen does not use. Kept at MODULE scope so the value is stable across renders.
 */
const FEATURES = tableFeatures({});
const helper = createColumnHelper<typeof FEATURES, VendorPurchaseOrder>();

/** One money figure, from the row's own currency — never a guessed symbol. */
function formatMoney(amount: number | undefined, currency: string | undefined): string {
  if (amount == null) return '—';
  const code = currency || 'GBP';
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency: code }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

/** One date/window range, or an em dash when the channel supplied neither end. */
function windowLabel(start?: string, end?: string): string {
  if (start && end) return `${start} → ${end}`;
  return start ?? end ?? '—';
}

const columns = helper.columns([
  helper.accessor('poNumber', {
    header: 'PO number',
    cell: (info) => <span className="font-medium text-zinc-950">{info.getValue()}</span>,
  }),
  helper.accessor('status', {
    header: 'Status',
    cell: (info) => <InlineStatus label={String(info.getValue() ?? '—')} dataStatus="state" />,
  }),
  helper.accessor('orderDate', { header: 'Order date', cell: (info) => info.getValue() ?? '—' }),
  helper.accessor('shipWindowStart', {
    header: 'Ship window',
    cell: (info) => windowLabel(info.row.original.shipWindowStart, info.row.original.shipWindowEnd),
  }),
  helper.accessor('deliveryWindowStart', {
    header: 'Delivery window',
    cell: (info) =>
      windowLabel(info.row.original.deliveryWindowStart, info.row.original.deliveryWindowEnd),
  }),
  helper.accessor('orderedAmount', {
    header: 'Ordered value',
    cell: (info) => (
      <span className="tabular-nums">
        {formatMoney(info.row.original.orderedAmount, info.row.original.currency)}
      </span>
    ),
  }),
]);

export interface BrandVendorOrdersViewProps {
  purchaseOrders: VendorPurchaseOrder[];
  lines: VendorPoLine[];
  shipments: VendorShipment[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  /** The brand this view is showing, for the header and the audit trail of what was read. */
  brandLabel: string;
  tenantId: string | null;
}

export function BrandVendorOrdersView({
  purchaseOrders,
  lines,
  shipments,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  brandLabel,
  tenantId,
}: BrandVendorOrdersViewProps) {
  /* The engine instance is created UNCONDITIONALLY (a hook must never sit behind a condition).
     `columns` is module scope and `data` is the caller's memo, so the row model is not rebuilt. */
  const table = useTable({ features: FEATURES, columns, data: purchaseOrders });

  /* How many lines each PO holds — derived here, never stored, so it cannot drift from the rows. */
  const lineCountByPoId = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of lines) map.set(line.poId, (map.get(line.poId) ?? 0) + 1);
    return map;
  }, [lines]);

  const simulatedCount = purchaseOrders.filter((po) => po.simulated).length;
  const liveCount = purchaseOrders.length - simulatedCount;
  const isDemo = simulatedCount > 0;
  const isMixed = simulatedCount > 0 && liveCount > 0;

  if (isError) {
    return (
      <div data-testid="brand-vendor-orders">
        <PageHeader
          title="Purchase Orders"
          description={`Purchase orders addressed to ${brandLabel} through Mercenta's channel relationship.`}
        />
        <ErrorStateBlock
          title="Unable to load purchase orders"
          message={errorMessage || 'The purchase orders could not be read just now.'}
          onRetry={onRetry}
        />
      </div>
    );
  }

  return (
    <div data-testid="brand-vendor-orders">
      <PageHeader
        title="Purchase Orders"
        description={`Purchase orders addressed to ${brandLabel} through Mercenta's channel relationship. Mercenta pulls them from the channel and routes each one to the right brand.`}
        meta={
          <>
            <span>Channel: Amazon Vendor Central</span>
            {tenantId && <span>· {tenantId}</span>}
          </>
        }
      />

      {/* ── THE DEMO BANNER — shown for ANY simulated row, so demo is never read as live ── */}
      {isDemo && (
        <div
          role="note"
          data-testid="vendor-orders-demo-banner"
          className="mb-4 rounded-xl border border-[#FF6A00] bg-[#FF6A00]/5 px-4 py-3"
        >
          <p className="text-[13px] font-semibold text-zinc-950">DEMO DATA</p>
          <p className="mt-0.5 text-[13px] text-zinc-700">
            {isMixed
              ? 'This list contains BOTH demo and live rows, which must never be shown as one — treat it as demo until this is resolved.'
              : `The ${simulatedCount} row(s) below are DEMO data, shown so the screen can be reviewed before a real order arrives. They are not real Amazon orders and no money moved.`}
          </p>
        </div>
      )}

      {isLoading ? (
        <LoadingRows rows={4} label="Loading purchase orders…" />
      ) : purchaseOrders.length === 0 ? (
        /* ── THE HONEST EMPTY STATE (live) — no invented row, no permanent spinner ── */
        <div data-testid="vendor-orders-empty">
          <EmptyStateBlock
            title="No purchase orders yet"
            description="Once Amazon sends your first order, it will appear here automatically — Mercenta pulls your orders each morning and routes them to you."
          />
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead className="bg-zinc-50">
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id} className="border-b border-zinc-200">
                    {group.headers.map((header) => (
                      <th
                        key={header.id}
                        scope="col"
                        className="px-4 py-2.5 text-left font-medium text-zinc-600 whitespace-nowrap"
                      >
                        {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                      </th>
                    ))}
                    <th
                      scope="col"
                      className="px-4 py-2.5 text-right font-medium text-zinc-600 whitespace-nowrap"
                    >
                      Lines
                    </th>
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-50/70">
                    {row.getAllCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={`px-4 py-2.5 align-top ${
                          cell.column.id === 'orderedAmount' ? 'text-right' : 'text-zinc-700'
                        }`}
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right tabular-nums text-zinc-500">
                      {lineCountByPoId.get(row.original.id) ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-2 border-t border-zinc-100 text-[12px] text-zinc-500">
            {purchaseOrders.length} purchase order(s) · read from the brand's own rows only
            {isDemo ? ' · DEMO' : ''}
          </p>
        </div>
      )}

      {/* ── SHIPMENTS — the honest NOT-YET-AVAILABLE state ─────────────────────────────── */}
      <section className="mt-8" data-testid="vendor-shipments">
        <h2 className="text-[15px] font-semibold text-zinc-950">Shipments</h2>
        <p className="mt-1 text-[13px] text-zinc-600">
          The confirmation Mercenta sends into the fulfilment centre for each purchase order.
        </p>
        {shipments.length > 0 ? (
          <ul className="mt-3 rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-100">
            {shipments.map((s) => (
              <li key={s.id} className="px-4 py-3 flex items-center justify-between gap-4 text-[13px]">
                <span className="font-medium text-zinc-950">{s.shipmentConfirmationId ?? s.id}</span>
                <span className="text-zinc-600">{s.status ?? '—'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p
            data-testid="vendor-shipments-unavailable"
            className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-[13px] text-zinc-600"
          >
            Unavailable, awaiting Amazon permission — the shipment read is not enabled yet, so nothing
            is shown rather than a placeholder.
          </p>
        )}
      </section>
    </div>
  );
}
