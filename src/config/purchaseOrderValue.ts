/**
 * §P11(a) (2026-12-12) — THE ONE OWNER OF A PURCHASE ORDER'S VALUE IN GBP.
 *
 * WHY THIS MODULE EXISTS. "A purchase order's value in GBP" was declared under
 * THREE field names and DERIVED inline in TWO seed blocks, so one money figure had
 * four homes and could be stated differently in each:
 *
 *   · `PurchaseOrder.poValue`                 (src/types.ts) — the brand PO, "net GBP";
 *   · `Commission.poValue`                    (src/types.ts) — a COPY of the PO value;
 *   · `PaymentReconciliation.fact.poValueGbp`  (src/types.ts) — a COPY again;
 *   · `UnifiedPoItem.partnerPayoutValueGbp`    (server/platformState.ts) — a DIFFERENT,
 *     hand-typed store behind the admin/partner read-models.
 *
 * and the two seeded PO blocks each computed the total with their OWN
 * `items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)` — so a change to how a
 * total is computed had to be made twice, and the server's copy was not derived at
 * all.
 *
 * WHY IT IMPORTS NOTHING FROM THE `@/` ALIAS. The plain-node Express server
 * (`tsx server.ts`) cannot resolve `@/`, so — following the §P0 precedent
 * (`src/config/shippingCommercial.ts`) — the ONE owner of the PO total lives in a
 * dependency-free module BOTH runtimes can import. The field NAME is declared here
 * once, and the DERIVATION lives here once.
 *
 * OWNER INSTRUCTION (2026-12-12, P11 step 4): "PO totals — two stores and three
 * field names, to ONE store and ONE field name, with a no-data-loss migration.
 * Adapter first, then readers a group at a time."
 *
 * THIS MODULE IS THE ADAPTER. It declares the canonical field name, records the
 * retired aliases, and provides the ONE derivation and the ONE reader. Readers are
 * migrated onto it a group at a time; nothing is deleted until every reader is, and
 * `scripts/validate-po-total-ssot.mjs` (auto-discovered by `validate:all`) proves
 * the derivation reproduces every seeded total.
 */

/** THE canonical field name for a purchase order's value in GBP. Declared ONCE. */
export const PO_VALUE_FIELD_NAME = 'poValue';

/**
 * The field-name ALIASES being retired (recorded, not hidden). `poValueGbp` is the
 * payment-reconciliation fact's copy of the same money; `partnerPayoutValueGbp` is
 * the server read-model's copy. A reader migrated onto this module stops reading
 * them; the gate proves they are gone once the migration is complete.
 */
export const RETIRED_PO_VALUE_FIELD_NAMES = ['poValueGbp', 'partnerPayoutValueGbp'];

/** The smallest shape a PO total can be derived from — a line with a quantity and a price. */
export interface PoValueLine {
  quantity: number;
  unitPrice: number;
}

/** Round to 2 decimal places — the platform's money resolution. */
export function roundGbp2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * THE ONE derivation of a purchase order's value in GBP: the sum of its lines
 * (`quantity × unitPrice`), to 2 decimal places. Every total comes from here —
 * never re-typed inline.
 */
export function purchaseOrderValueGbp(lines: readonly PoValueLine[]): number {
  return roundGbp2(lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0));
}

/** The smallest shape the ONE reader can read a value from (tolerant during migration). */
export interface PoValueCarrier {
  /** The canonical field name. */
  poValue?: number;
  /** A retired alias — read only when the canonical name is absent. */
  poValueGbp?: number;
  /** A retired alias — read only when the canonical name is absent. */
  partnerPayoutValueGbp?: number;
}

/**
 * THE ONE reader of a purchase order's value in GBP. The canonical name WINS; a
 * retired alias is read only when the canonical name is absent, so a record can
 * never state two values at once without the canonical one deciding. Returns
 * `undefined` when the record carries no value — a caller must handle that and must
 * never default it to 0 (a missing total is not a zero total).
 */
export function readPurchaseOrderValueGbp(po: PoValueCarrier): number | undefined {
  if (typeof po.poValue === 'number') return po.poValue;
  if (typeof po.poValueGbp === 'number') return po.poValueGbp;
  if (typeof po.partnerPayoutValueGbp === 'number') return po.partnerPayoutValueGbp;
  return undefined;
}
