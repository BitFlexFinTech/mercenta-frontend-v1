import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/context/GlobalStateContext';
import {
  fetchCollectionAddresses,
  saveCollectionAddress,
  type CollectionAddressDto,
} from '@/lib/api/platformClient';
import { DhlShipmentWizard, type PoPresetData } from './DhlShipmentWizard';
import { cartonsForUnits } from '@/config/shipping';
import { DhlLiveQuoteDrawer, type DhlQuoteData } from './DhlLiveQuoteDrawer';

export interface PoDhlFulfillmentModalProps {
  po: {
    poNumber: string;
    brandId?: string;
    brandName: string;
    asin?: string;
    unitsRequested: number;
    /** §P11(a) — the PO's declared GOODS value (its net value), NOT a payout. */
    poValue: number;
    amazonFcCode: string;
    sku: string;
    productTitle: string;
    deliveryWindowEnd: string;
  };
  onClose: () => void;
  onSuccess?: (booking: any) => void;
}

export const PoDhlFulfillmentModal: React.FC<PoDhlFulfillmentModalProps> = ({
  po,
  onClose,
  onSuccess,
}) => {
  const { session } = useApp();
  const isSuperAdmin = session?.tier === 'super_admin';
  const isAdminStaff = session?.tier === 'admin_staff' || isSuperAdmin;
  const [addresses, setAddresses] = useState<CollectionAddressDto[]>([]);
  const [liveQuote, setLiveQuote] = useState<DhlQuoteData>({
    serviceName: 'Mercenta Express Network Worldwide (Priority)',
    totalGbp: 420.0,
    deliveryDateStr: po.deliveryWindowEnd || '2026-12-06',
    deliveryTimeStr: 'by 18:00',
    originSummary: 'Loading verified collection address…',
    destinationSummary: `Amazon UK ${po.amazonFcCode}`,
    chargeableWeightKg: Math.round(po.unitsRequested * 1.4),
    cartonCount: cartonsForUnits(po.unitsRequested),
    volumetricCbm: 1.8,
    breakdown: {
      baseFreightGbp: 340.0,
      fuelSurchargeGbp: 49.3,
      insuranceGbp: 18.0,
      estimatedDutyGbp: 0,
      estimatedVatGbp: 0,
    },
    paperlessTradeActive: true,
    activeStep: 1,
  });

  useEffect(() => {
    fetchCollectionAddresses(po.brandId)
      .then((res) => setAddresses(res.addresses))
      .catch(() => setAddresses([]));
  }, [po.brandId]);

  const preset: PoPresetData = {
    poNumber: po.poNumber,
    brandId: po.brandId,
    brandName: po.brandName,
    asin: po.asin,
    unitsRequested: po.unitsRequested,
    poValue: po.poValue,
    amazonFcCode: po.amazonFcCode,
    sku: po.sku,
    productTitle: po.productTitle,
    deliveryWindowEnd: po.deliveryWindowEnd,
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="rounded-xl bg-[#F7F7F8] dark:bg-black border border-zinc-300 dark:border-zinc-800 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-white dark:bg-[#0B0B0D] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black font-black flex items-center justify-center font-display text-xs">
              Mercenta
            </div>
            <div>
              <div className="font-display font-bold text-sm text-black dark:text-white flex items-center gap-2">
                <span>PO-Verified Shipment &amp; ASN Creation</span>
                <span className="font-sans tabular-nums text-[10px] text-[#FF6A00] uppercase font-bold">
                  {po.poNumber}
                </span>
              </div>
              <div className="text-[11px] text-zinc-500 font-sans tabular-nums">
                {po.brandName} · {po.productTitle} ({po.unitsRequested} units &rarr; {po.amazonFcCode})
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:text-black dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <DhlShipmentWizard
              initialPo={preset}
              brandId={po.brandId}
              brandName={po.brandName}
              collectionAddresses={addresses}
              isAdminView={isAdminStaff}
              isSuperAdmin={isSuperAdmin}
              onSaveCollectionAddress={async (addr) => {
                const res = await saveCollectionAddress(addr);
                setAddresses((prev) => [
                  ...(addr.isDefault ? prev.map((p) => ({ ...p, isDefault: false })) : prev),
                  res.address,
                ]);
                return res.address;
              }}
              onQuoteUpdate={setLiveQuote}
              onShipmentBooked={(booking) => {
                onSuccess?.(booking);
              }}
            />
            <DhlLiveQuoteDrawer
              quote={liveQuote}
              showInternalCommission={isSuperAdmin}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
