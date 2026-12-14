/**
 * §R55 — THE BRAND'S OWN AMAZON (VENDOR 1P) ORDERS — the SCREEN (the wiring).
 *
 * It does exactly three things, so the view stays a pure presentation of facts:
 *   1. takes the SIGNED-IN brand from the session (never a route parameter, never a query string —
 *      a brand must not be able to ask for another brand by editing a URL);
 *   2. reads through the ONE hook (`useVendorOrders`), which is DISABLED until a brand id exists, so
 *      an unscoped read is impossible;
 *   3. passes the three states straight to the view — no client-side filtering, no re-ordering, no
 *      tidying away of a row that does not fit the story.
 */
import { useMemo } from 'react';
import { useApp } from '@/context/GlobalStateContext';
import { useVendorOrders } from '@/data/queries';
import { BrandVendorOrdersView } from './BrandVendorOrdersView';

export function BrandVendorOrdersScreen() {
  const { session } = useApp();
  const tenantId = session?.tier === 'brand' ? session.tenantId ?? null : null;
  const ordersQ = useVendorOrders(tenantId);

  /* Stable array references: a fresh `[]` on every render would rebuild the table's row model. */
  const data = ordersQ.data;
  const purchaseOrders = useMemo(() => data?.purchaseOrders ?? [], [data]);
  const lines = useMemo(() => data?.lines ?? [], [data]);
  const shipments = useMemo(() => data?.shipments ?? [], [data]);

  return (
    <BrandVendorOrdersView
      purchaseOrders={purchaseOrders}
      lines={lines}
      shipments={shipments}
      isLoading={ordersQ.isPending}
      isError={ordersQ.isError}
      errorMessage={String(ordersQ.error ?? '') || undefined}
      onRetry={() => {
        void ordersQ.refetch();
      }}
      brandLabel={tenantId ?? 'this brand'}
      tenantId={tenantId}
    />
  );
}

export default BrandVendorOrdersScreen;
