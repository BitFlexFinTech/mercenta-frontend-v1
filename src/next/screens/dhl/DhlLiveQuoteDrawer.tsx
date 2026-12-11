import React from 'react';
import { CheckCircle2, Clock, FileCheck, MapPin } from 'lucide-react';
/** §P7 (2026-12-11) — the VAT rate is READ from its owner, never retyped in a label. */
import { UK_STANDARD_VAT_RATE_PCT } from '@/config/vat';

export interface DhlQuoteData {
  serviceName: string;
  totalGbp: number;
  deliveryDateStr: string;
  deliveryTimeStr: string;
  originSummary: string;
  destinationSummary: string;
  chargeableWeightKg: number;
  cartonCount: number;
  volumetricCbm: number;
  breakdown: {
    baseFreightGbp: number;
    fuelSurchargeGbp: number;
    insuranceGbp: number;
    estimatedDutyGbp: number;
    estimatedVatGbp: number;
    internalCarrierBaseGbp?: number;
    internalCommissionGbp?: number;
  };
  paperlessTradeActive: boolean;
  activeStep: number;
  /* §P7 (2026-12-11) — THE DUTY'S PROVENANCE. A duty figure is only meaningful
     with the classification state, the basis and the source that produced it, so
     the drawer can say "looked up from the UK Global Tariff" or "not calculated —
     commodity code not classified" instead of showing a bare number. */
  dutyState?: 'classified' | 'unclassified' | 'not_applicable';
  dutyBasis?: string;
  dutySource?: string;
  dutyRequiresReview?: boolean;
}

export interface DhlLiveQuoteDrawerProps {
  quote: DhlQuoteData;
  onStepSelect?: (step: number) => void;
  showInternalCommission?: boolean;
}

const STEP_LABELS = [
  '1. Collection Origin',
  '2. Verified Destination',
  '3. Packaging & Dimensions',
  '4. Customs & Invoice',
  '5. Service & Dispatch',
  '6. Waybill & ASN',
];

export const DhlLiveQuoteDrawer: React.FC<DhlLiveQuoteDrawerProps> = ({
  quote,
  onStepSelect,
  showInternalCommission = false,
}) => {
  return (
    <aside className="w-full lg:w-[350px] shrink-0 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 flex flex-col justify-between space-y-5">
      <div className="space-y-5">
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
              REAL-TIME SHIPMENT SUMMARY
            </div>
            <h3 className="font-display text-sm font-bold text-black dark:text-white mt-0.5">
              Shipping &amp; Landed Estimate
            </h3>
          </div>
          <span className="text-[11px] font-sans px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
            Mercenta Express Network
          </span>
        </div>

        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wide">
              Estimated Total
            </span>
            <span className="font-sans text-2xl font-bold text-[#FF6A00] tracking-tight tabular-nums">
              &pound;{quote.totalGbp.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-black dark:text-white font-medium pt-1 border-t border-zinc-200 dark:border-zinc-800">
            <Clock className="w-3.5 h-3.5 text-[#FF6A00] shrink-0" />
            <span>
              Delivery by {quote.deliveryDateStr} {quote.deliveryTimeStr}
            </span>
          </div>
          <div className="text-[11px] text-zinc-500 font-sans">{quote.serviceName}</div>
        </div>

        <div className="space-y-3 text-xs border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[10px] font-sans uppercase text-zinc-500">Collection Origin</div>
              <div className="font-semibold text-black dark:text-white truncate">
                {quote.originSummary || 'Verified Brand Collection Address'}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[10px] font-sans uppercase text-zinc-500">Destination</div>
              <div className="font-semibold text-black dark:text-white truncate">
                {quote.destinationSummary || 'Amazon UK FC / WePrep Storage Hub'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40">
            <div className="text-[10px] font-sans text-zinc-500">CHARGEABLE WT</div>
            <div className="font-sans font-bold text-black dark:text-white text-sm mt-0.5 tabular-nums">
              {quote.chargeableWeightKg} kg
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40">
            <div className="text-[10px] font-sans text-zinc-500">PIECES / VOLUME</div>
            <div className="font-sans font-bold text-black dark:text-white text-sm mt-0.5 tabular-nums">
              {quote.cartonCount} pkgs ({quote.volumetricCbm} m&sup3;)
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="text-[11px] font-sans uppercase text-zinc-500 mb-1">
            Cost &amp; Customs Breakdown
          </div>
          <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400">
            <span>Shipping &amp; Handling</span>
            <span className="font-sans text-black dark:text-white tabular-nums">
              &pound;{quote.breakdown.baseFreightGbp.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400">
            <span>Fuel Surcharge</span>
            <span className="font-sans text-black dark:text-white tabular-nums">
              &pound;{quote.breakdown.fuelSurchargeGbp.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400">
            <span>Transit Protection</span>
            <span className="font-sans text-black dark:text-white tabular-nums">
              &pound;{quote.breakdown.insuranceGbp.toFixed(2)}
            </span>
          </div>
          {/* §P7 (2026-12-11) — THE DUTY ROW NEVER SILENTLY VANISHES. It used to
              render only when the figure was above zero, so an UNCLASSIFIED import
              showed no duty line at all — the omission this phase exists to remove.
              A classified figure is always shown (including £0.00, with its basis);
              an unclassified one is shown as requiring classification; a domestic
              consignment genuinely has no import duty, so no line is due. */}
          {quote.dutyState === 'unclassified' ? (
            <div className="py-1 border-b border-zinc-100 dark:border-zinc-900">
              <div className="flex justify-between text-amber-600 dark:text-amber-500">
                <span>Import duty — not calculated</span>
                <span className="font-sans">Review required</span>
              </div>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 pb-1">
                {quote.dutyBasis ?? 'The goods’ commodity code is not classified, so no duty rate is stated.'}
              </p>
            </div>
          ) : quote.dutyState === 'classified' ? (
            <div className="py-1 border-b border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400">
              <div className="flex justify-between">
                <span>Import duty (UK Global Tariff)</span>
                <span className="font-sans text-black dark:text-white tabular-nums">
                  &pound;{quote.breakdown.estimatedDutyGbp.toFixed(2)}
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 pb-1">{quote.dutyBasis}</p>
            </div>
          ) : quote.breakdown.estimatedDutyGbp > 0 ? (
            <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400">
              <span>Est. Import Duty</span>
              <span className="font-sans text-black dark:text-white tabular-nums">
                &pound;{quote.breakdown.estimatedDutyGbp.toFixed(2)}
              </span>
            </div>
          ) : null}
          {quote.breakdown.estimatedVatGbp > 0 && (
            <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400">
              {/* §P7 — the rate is READ from the VAT owner, never retyped in a label. */}
              <span>Est. Import VAT ({UK_STANDARD_VAT_RATE_PCT}%)</span>
              <span className="font-sans text-black dark:text-white tabular-nums">
                &pound;{quote.breakdown.estimatedVatGbp.toFixed(2)}
              </span>
            </div>
          )}

          {showInternalCommission && quote.breakdown.internalCommissionGbp !== undefined && (
            <div className="mt-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1 text-[11px]">
              <div className="flex justify-between text-zinc-500">
                <span>Carrier Net Freight (Internal)</span>
                <span className="font-sans tabular-nums">
                  &pound;{(quote.breakdown.internalCarrierBaseGbp ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-[#FF6A00] font-semibold">
                <span>Mercenta Shipment Commission</span>
                <span className="font-sans tabular-nums">
                  +&pound;{quote.breakdown.internalCommissionGbp.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>

        {quote.paperlessTradeActive && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs">
            <FileCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="font-medium">
              Paperless Trade (PLT) Active — Digital Customs Clearance
            </span>
          </div>
        )}
      </div>

      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2">
        <div className="text-[10px] font-sans uppercase text-zinc-500">Shipment Progress</div>
        <div className="space-y-1">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum < quote.activeStep;
            const isCurrent = stepNum === quote.activeStep;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onStepSelect?.(stepNum)}
                className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer border ${
                  isCurrent
                    ? 'font-bold text-[#FF6A00] bg-orange-50/70 dark:bg-zinc-900 border-[#FF6A00]/40'
                    : isCompleted
                      ? 'text-zinc-800 dark:text-zinc-200 border-transparent hover:text-black dark:hover:text-white'
                      : 'text-zinc-400 dark:text-zinc-600 border-transparent'
                }`}
              >
                <span>{label}</span>
                {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
