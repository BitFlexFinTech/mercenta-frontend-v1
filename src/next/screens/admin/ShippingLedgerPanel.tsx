/**
 * §P8 (2026-12-11) — THE SUPER ADMIN SHIPPING LEDGER.
 *
 * WHAT ITS NAME IMPLIES, AND WHAT IT THEREFORE DOES, INLINE. A "Shipping Ledger" is
 * the accounting view of shipping: what Mercenta OWES the carrier, what the BRAND owes
 * Mercenta, and what Mercenta KEEPS — reconciled. This panel shows all three, per
 * consignment, each with the account or reference it settles against, its basis and
 * its source, and a reconciliation state. It does no arithmetic of its own: every
 * figure comes from the ONE bridge (`src/lib/finance/shippingAccountingBridge.ts`)
 * through `fetchShippingLedger()`.
 *
 * SUPER-ADMIN ONLY. The endpoint refuses a non-super-admin caller at both ends, and
 * the carrier's billing account is shown HERE and nowhere else — a brand never sees a
 * carrier, its account or its cost (the bridge returns a separate `brandView` for that).
 *
 * STATES: loading, error with retry, empty (stated honestly — an empty ledger is not a
 * zero-value ledger), and the populated table with a reconciliation summary.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Scale } from 'lucide-react';
import { fetchShippingLedger, type ShippingLedgerRowDto } from '@/lib/api/platformClient';

type LoadState = 'loading' | 'ready' | 'error';

const money = (n: number) => `£${n.toFixed(2)}`;

export function ShippingLedgerPanel() {
  const [rows, setRows] = useState<ShippingLedgerRowDto[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const res = await fetchShippingLedger();
      setRows(Array.isArray(res?.ledger) ? res.ledger : []);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const sum = (pick: (r: ShippingLedgerRowDto) => number) =>
      rows.reduce((acc, r) => acc + (Number.isFinite(pick(r)) ? pick(r) : 0), 0);
    const outOfBalance = rows.filter((r) => r.bridge && !r.bridge.reconciliation?.balanced).length;
    return {
      carrierPayable: sum((r) => r.carrierCostGbp),
      brandReceivable: sum((r) => r.brandBilledGbp),
      margin: sum((r) => r.mercentaMarginGbp),
      outOfBalance,
    };
  }, [rows]);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-black dark:text-white">Shipping Ledger</h2>
          <p className="text-[12px] text-zinc-500 max-w-3xl">
            The accounting view of every consignment: what Mercenta owes the carrier, what the brand owes
            Mercenta at the Freight Rate under a Mercenta reference, and the margin posted to revenue —
            each with the account it settles against, its basis and its source.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {state === 'loading' && <div className="text-[12px] text-zinc-500 py-6">Reading the shipping ledger…</div>}

      {state === 'error' && (
        <div className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-[12px] font-medium">
            <AlertTriangle className="w-4 h-4" />
            The shipping ledger could not be read
          </div>
          <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1">{error}</p>
          <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1">
            Nothing is shown rather than a partial ledger, because a partial ledger would understate what is owed.
          </p>
        </div>
      )}

      {state === 'ready' && rows.length === 0 && (
        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 p-4 text-[12px] text-zinc-500">
          No consignment has been booked, so there is nothing to account for. This is an empty ledger — not a ledger
          of zero-value entries.
        </div>
      )}

      {state === 'ready' && rows.length > 0 && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Carrier payable', value: money(totals.carrierPayable), note: 'Owed to the carrier' },
              { label: 'Brand receivable', value: money(totals.brandReceivable), note: 'Owed by brands at the Freight Rate' },
              { label: 'Shipping margin', value: money(totals.margin), note: 'Posted to Mercenta revenue' },
              {
                label: 'Reconciliation',
                value: totals.outOfBalance === 0 ? 'Balanced' : `${totals.outOfBalance} out of balance`,
                note: 'Carrier payable + margin must equal the brand receivable',
              },
            ].map((c) => (
              <div key={c.label} className="rounded-md border border-zinc-200 dark:border-zinc-800 p-3">
                <div className="text-[11px] uppercase tracking-wide text-zinc-500">{c.label}</div>
                <div className="text-lg font-semibold text-black dark:text-white tabular-nums">{c.value}</div>
                <div className="text-[11px] text-zinc-500">{c.note}</div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {rows.map((r, i) => {
              const bridge = r.bridge;
              const balanced = bridge?.reconciliation?.balanced ?? false;
              const blocked = bridge?.state === 'blocked';
              return (
                <div key={`${r.waybillNumber ?? r.poNumber ?? i}`} className="rounded-md border border-zinc-200 dark:border-zinc-800 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[12px] font-medium text-black dark:text-white">
                      {r.waybillNumber ?? 'unreferenced consignment'}
                      <span className="text-zinc-500 font-normal">
                        {' · '}{r.poNumber ?? 'no PO'}{' · '}{r.brandName ?? r.brandId ?? 'unknown brand'}
                      </span>
                    </div>
                    <div className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                      blocked || !balanced ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {blocked || !balanced ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {blocked ? 'Not posted' : balanced ? 'Balanced' : 'Out of balance'}
                    </div>
                  </div>

                  <div className="text-[11px] text-zinc-500 mt-1">
                    Journal reference <span className="font-mono">{r.accountingJournalRef}</span>
                    {' · '}{r.carrierPaymentStatus}{' · '}{r.brandSettlementStatus}
                  </div>

                  {blocked && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-2">
                      {bridge?.blockedReason ?? 'The bridge refused to post this consignment.'}
                    </p>
                  )}

                  {bridge?.postings && (
                    <table className="w-full mt-2 text-[11px]">
                      <thead>
                        <tr className="text-zinc-500 text-left">
                          <th className="font-medium py-1">Posting</th>
                          <th className="font-medium py-1">Counterparty</th>
                          <th className="font-medium py-1">Settles against</th>
                          <th className="font-medium py-1 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[bridge.postings.carrierPayable, bridge.postings.brandReceivable, bridge.postings.mercentaRevenue].map((p) => (
                          <tr key={p.kind} className="border-t border-zinc-100 dark:border-zinc-900 align-top">
                            <td className="py-1 text-black dark:text-white">
                              {p.label}
                              <div className="text-zinc-500">{p.basis}</div>
                            </td>
                            <td className="py-1 text-zinc-500">{p.counterparty}</td>
                            <td className="py-1 font-mono text-zinc-600 dark:text-zinc-400">{p.settlementRef}</td>
                            <td className="py-1 text-right tabular-nums text-black dark:text-white">{money(p.amountGbp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {bridge?.reconciliation && (
                    <div className="mt-2 text-[11px] text-zinc-500">
                      <Scale className="w-3.5 h-3.5 inline mr-1" />
                      Carrier {money(bridge.reconciliation.carrierCostGbp)} + margin{' '}
                      {money(bridge.reconciliation.marginGbp)} = {money(bridge.reconciliation.carrierPlusMarginGbp)}{' '}
                      against a brand receivable of {money(bridge.reconciliation.brandChargeGbp)} — difference{' '}
                      {money(bridge.reconciliation.differenceGbp)} (tolerance {money(bridge.reconciliation.toleranceGbp)}).
                    </div>
                  )}

                  {bridge?.brandView && (
                    <div className="mt-1 text-[11px] text-zinc-500">
                      Brand-facing reference <span className="font-mono">{bridge.brandView.reference}</span> — the brand
                      sees {money(bridge.brandView.totalGbp)} including VAT and never the carrier, its account or its cost.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

