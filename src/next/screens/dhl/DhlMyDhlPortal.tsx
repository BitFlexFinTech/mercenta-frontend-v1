import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  MapPin,
  Package,
  PoundSterling,
  RefreshCw,
  Search,
  Settings,
  Truck,
} from 'lucide-react';
import { useApp } from '@/context/GlobalStateContext';
import {
  calculateDhlRates,
  fetchAdminOverview,
  fetchCollectionAddresses,
  fetchDhlCommission,
  fetchDhlDocumentHtml,
  fetchDhlShipments,
  fetchPartnerSummary,
  saveCollectionAddress,
  scheduleDhlPickup,
  trackDhlWaybill,
  updateDhlCommission,
  type CollectionAddressDto,
  type DhlBookedShipmentDto,
  type DhlCalculationDto,
  type DhlCommissionDto,
  type DhlPickupDto,
  type FulfillmentTrackDto,
  type UnifiedPoDto,
  type UnifiedTenantDto,
} from '@/lib/api/platformClient';
import { DhlShipmentWizard, type PoPresetData } from './DhlShipmentWizard';
import { DhlLiveQuoteDrawer, type DhlQuoteData } from './DhlLiveQuoteDrawer';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';
import { ACTIVE_CARRIER_IDS, carrierPolicyFor } from '@/config/carrierPolicy';
import { CountryFlag } from '@/components/shared/CountryFlag';

export interface DhlMyDhlPortalProps {
  isSuperAdmin?: boolean;
  preselectedPoNumber?: string;
}

function triggerHtmlDownload(filename: string, html: string) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const DhlMyDhlPortal: React.FC<DhlMyDhlPortalProps> = ({
  isSuperAdmin,
  preselectedPoNumber,
}) => {
  const { session } = useApp();
  const effectiveSuperAdmin = session?.tier === 'super_admin' || Boolean(isSuperAdmin);
  const isAdminView = effectiveSuperAdmin || session?.tier === 'admin_staff';

  const [activeTab, setActiveTab] = useState<'create' | 'quote' | 'pickup' | 'track' | 'manage'>('create');
  const [tenants, setTenants] = useState<UnifiedTenantDto[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [purchaseOrders, setPurchaseOrders] = useState<UnifiedPoDto[]>([]);
  const [ownedAsins, setOwnedAsins] = useState<string[]>([]);
  const [fulfillmentTrack, setFulfillmentTrack] = useState<FulfillmentTrackDto>('direct_shipment');
  const [addresses, setAddresses] = useState<CollectionAddressDto[]>([]);
  const [shipments, setShipments] = useState<DhlBookedShipmentDto[]>([]);
  const [pickups, setPickups] = useState<DhlPickupDto[]>([]);

  const [activePoNumber, setActivePoNumber] = useState<string>(preselectedPoNumber || '');
  const [loading, setLoading] = useState(true);
  const [portalNotice, setPortalNotice] = useState<string | null>(null);
  const [portalError, setPortalError] = useState<string | null>(null);

  // Super Admin Commission State
  const [commission, setCommission] = useState<DhlCommissionDto | null>(null);
  const [commSaving, setCommSaving] = useState(false);

  // Quote Tab State
  const [quotePoNumber, setQuotePoNumber] = useState('');
  const [quoteAsin, setQuoteAsin] = useState('');
  const [quoteUnits, setQuoteUnits] = useState(120);
  const [quoteCartons, setQuoteCartons] = useState(20);
  const [quoteWeightKg, setQuoteWeightKg] = useState(168);
  const [quoteOriginCountry, setQuoteOriginCountry] = useState('GB');
  const [quoteResult, setQuoteResult] = useState<DhlCalculationDto | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);

  // Pickup Tab State
  const [pickupAddressId, setPickupAddressId] = useState('');
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [pickupReady, setPickupReady] = useState('14:00');
  const [pickupClose, setPickupClose] = useState('17:30');
  const [pickupPieces, setPickupPieces] = useState(20);
  const [pickupWeightKg, setPickupWeightKg] = useState(180);
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [pickupBusy, setPickupBusy] = useState(false);

  // Track Tab State
  const [trackQuery, setTrackQuery] = useState('Mercenta-884910293');
  const [trackedShipment, setTrackedShipment] = useState<DhlBookedShipmentDto | null>(null);
  const [trackBusy, setTrackBusy] = useState(false);

  // Live Drawer State
  const [liveQuote, setLiveQuote] = useState<DhlQuoteData>({
    serviceName: 'Mercenta Express Network Worldwide',
    totalGbp: 420.0,
    deliveryDateStr: 'Next Business Day',
    deliveryTimeStr: 'by 18:00',
    originSummary: 'Saved Brand Collection Facility',
    destinationSummary: 'Amazon UK FC / WePrep Storage Hub',
    chargeableWeightKg: 168,
    cartonCount: 20,
    volumetricCbm: 0.672,
    breakdown: {
      baseFreightGbp: 365.0,
      fuelSurchargeGbp: 52.9,
      insuranceGbp: 14.0,
      estimatedDutyGbp: 0,
      estimatedVatGbp: 0,
    },
    paperlessTradeActive: true,
    activeStep: 1,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setPortalError(null);
    try {
      const [shipsRes, commRes] = await Promise.all([
        fetchDhlShipments(),
        effectiveSuperAdmin ? fetchDhlCommission().catch(() => null) : Promise.resolve(null),
      ]);
      setShipments(shipsRes.shipments);
      setPickups(shipsRes.pickups);
      if (commRes?.commission) {
        setCommission(commRes.commission);
      }
      if (shipsRes.shipments.length > 0 && !trackedShipment) {
        setTrackedShipment(shipsRes.shipments[0]);
        setTrackQuery(shipsRes.shipments[0].waybillNumber);
      }

      if (isAdminView) {
        const overview = await fetchAdminOverview('all');
        setTenants(overview.tenants);
        const targetBrand =
          selectedBrandId && overview.tenants.some((t) => t.id === selectedBrandId)
            ? overview.tenants.find((t) => t.id === selectedBrandId)!
            : overview.tenants[0];
        if (targetBrand) {
          setSelectedBrandId(targetBrand.id);
          setOwnedAsins(targetBrand.ownedAsins);
          setFulfillmentTrack(targetBrand.fulfillmentTrack);
          setAddresses(targetBrand.collectionAddresses || []);
          const brandPos = overview.purchaseOrders.filter((p) => p.brandId === targetBrand.id);
          setPurchaseOrders(brandPos);
          if (brandPos.length > 0 && !activePoNumber) {
            setActivePoNumber(brandPos[0].poNumber);
          }
        }
      } else {
        const summary = await fetchPartnerSummary();
        setSelectedBrandId(summary.tenant.id);
        setOwnedAsins(summary.tenant.ownedAsins);
        setFulfillmentTrack(summary.tenant.fulfillmentTrack);
        setAddresses(summary.tenant.collectionAddresses || []);
        setPurchaseOrders(summary.purchaseOrders as UnifiedPoDto[]);
        if (
          summary.tenant.fulfillmentTrack === 'direct_shipment' &&
          summary.purchaseOrders.length > 0 &&
          !activePoNumber
        ) {
          setActivePoNumber(summary.purchaseOrders[0].poNumber);
        }
      }
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Unable to load shipping portal data');
    } finally {
      setLoading(false);
    }
  }, [effectiveSuperAdmin, isAdminView, selectedBrandId, activePoNumber, trackedShipment]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Reload addresses & POs when admin switches tenant
  const handleSelectTenant = async (brandId: string) => {
    setSelectedBrandId(brandId);
    setActivePoNumber('');
    try {
      const [overview, addrRes] = await Promise.all([
        fetchAdminOverview('all'),
        fetchCollectionAddresses(brandId),
      ]);
      const matchedTenant = overview.tenants.find((t) => t.id === brandId);
      if (matchedTenant) {
        setOwnedAsins(matchedTenant.ownedAsins);
        setFulfillmentTrack(matchedTenant.fulfillmentTrack);
      }
      setAddresses(addrRes.addresses);
      const brandPos = overview.purchaseOrders.filter((p) => p.brandId === brandId);
      setPurchaseOrders(brandPos);
      if (brandPos.length > 0) {
        setActivePoNumber(brandPos[0].poNumber);
      }
    } catch {
      // keep state
    }
  };

  const activeTenant = useMemo(
    () => tenants.find((t) => t.id === selectedBrandId) || null,
    [tenants, selectedBrandId]
  );

  const activeTenantName = useMemo(() => {
    if (isAdminView) {
      return activeTenant?.name || 'Brand Partner';
    }
    return purchaseOrders[0]?.brandName || 'Your Brand';
  }, [isAdminView, activeTenant, purchaseOrders]);

  const selectedPo: PoPresetData | null = useMemo(() => {
    if (!activePoNumber) return null;
    const matched = purchaseOrders.find((p) => p.poNumber === activePoNumber);
    if (!matched) return null;
    return {
      poNumber: matched.poNumber,
      brandId: matched.brandId,
      brandName: matched.brandName,
      asin: matched.asin,
      unitsRequested: matched.unitsRequested,
      /* §P11(a) (2026-12-12, owner decision) — THE EQUATING IS REMOVED HERE.
         REPOINTED (the old contract, recorded): this set `partnerPayoutValueGbp:
         matched.partnerPayoutValueGbp`, feeding the brand's PAYOUT into the consignment's
         declared GOODS value. They are different quantities (payout = PO value less
         deductions). This server read-model carries no goods value, so the field is
         OMITTED — never filled with the payout — and the wizard falls back to its own
         estimate. Inventing a goods value here would be worse than estimating. */
      amazonFcCode: matched.amazonFcCode,
      sku: matched.sku,
      productTitle: matched.productTitle,
      deliveryWindowEnd: matched.deliveryWindowEnd,
    };
  }, [activePoNumber, purchaseOrders]);

  const handleSaveCommission = async () => {
    if (!commission || !effectiveSuperAdmin) return;
    setCommSaving(true);
    setPortalError(null);
    try {
      const res = await updateDhlCommission({
        enabled: commission.enabled,
        mode: commission.mode,
        ratePct: commission.ratePct,
        flatFeeGbp: commission.flatFeeGbp,
      });
      setCommission(res.commission);
      setPortalNotice('Mercenta shipment commission pricing updated across rate calculations.');
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Unable to save commission settings');
    } finally {
      setCommSaving(false);
    }
  };

  const handleRunQuote = async () => {
    setQuoteBusy(true);
    setPortalError(null);
    try {
      const res = await calculateDhlRates({
        ...(quotePoNumber
          ? { poNumber: quotePoNumber, destinationType: 'amazon_fc' }
          : {
              brandId: selectedBrandId || undefined,
              asin: quoteAsin || ownedAsins[0],
              unitsRequested: quoteUnits,
              destinationType: 'weprep_storage',
            }),
        originCountryCode: quoteOriginCountry,
        serviceCode: 'P',
        includeInsurance: true,
        packageSpec: {
          cartons: quoteCartons,
          weightPerCartonKg: Number((quoteWeightKg / Math.max(1, quoteCartons)).toFixed(2)),
          lengthCm: 40,
          widthCm: 30,
          heightCm: 28,
        },
      });
      setQuoteResult(res.calculation);
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Unable to compute verified quote');
    } finally {
      setQuoteBusy(false);
    }
  };

  const handleSchedulePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    setPickupBusy(true);
    setPortalError(null);
    try {
      const res = await scheduleDhlPickup({
        brandId: selectedBrandId || undefined,
        collectionAddressId: pickupAddressId || addresses[0]?.id,
        pickupDate,
        readyTime: pickupReady,
        closeTime: pickupClose,
        pieces: pickupPieces,
        totalWeightKg: pickupWeightKg,
        specialInstructions: pickupInstructions,
      });
      setPickups((prev) => [res.pickup, ...prev]);
      setPortalNotice(
        `Mercenta Express Network collection scheduled — Confirmation ${res.pickup.confirmationNumber} for ${res.pickup.pickupDate}.`
      );
      setPickupInstructions('');
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Unable to schedule courier collection');
    } finally {
      setPickupBusy(false);
    }
  };

  const handleTrackSearch = async (waybill?: string) => {
    const query = (waybill ?? trackQuery).trim();
    if (!query) return;
    setTrackQuery(query);
    setTrackBusy(true);
    setPortalError(null);
    try {
      const res = await trackDhlWaybill(query);
      setTrackedShipment(res.shipment);
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : `Waybill ${query} not found`);
    } finally {
      setTrackBusy(false);
    }
  };

  const handleDownloadDocument = async (waybill: string, docType: 'label' | 'invoice' | 'asn') => {
    try {
      const doc = await fetchDhlDocumentHtml(waybill, docType);
      triggerHtmlDownload(doc.filename, doc.html);
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Document download failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Mercenta Brand Bar (Zero sensitive corporate plan/account labels) */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-black dark:bg-white text-white dark:text-black font-black flex items-center justify-center font-display text-sm tracking-tighter shrink-0">
            Mercenta
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-lg text-black dark:text-white">
                Shipping Portal
              </span>
              <span className="font-sans text-[10px] px-2 py-0.5 rounded-md bg-[#FF6A00] text-white font-bold uppercase tracking-wide">
                {fulfillmentTrack === 'local_storage_weprep' ? 'WePrep Storage Track' : 'Direct Shipment Track'}
              </span>
              {/* §CORRECTION (2026-12-12) — "Shipping Portal" stays the multi-carrier
                  TITLE; the carrier actually operating the lane is named beside it. The
                  owner corrected the concealment rule: a brand SHOULD see which carrier
                  ships its goods. The label comes from the ONE policy owner. */}
              {ACTIVE_CARRIER_IDS.map((carrierId) => {
                const label = carrierPolicyFor(carrierId)?.label;
                if (!label) return null;
                return (
                  <span
                    key={carrierId}
                    className="font-sans text-[10px] px-2 py-0.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 font-semibold"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-sans mt-0.5">
              {selectedBrandId && (
                <span className="inline-flex items-center gap-1.5 text-black dark:text-white font-medium">
                  <UnifiedBrandLogo brandId={selectedBrandId} brandName={activeTenantName} size="xs" />
                  <span>{activeTenantName}</span>
                  <CountryFlag country={activeTenant?.country || addresses[0]?.countryCode || 'GB'} size="xs" />
                  <span className="text-zinc-400">·</span>
                </span>
              )}
              <span>Verified PO &amp; Brand ASIN Dispatch · Paperless Trade Active</span>
            </div>
          </div>
        </div>

        {/* Tenant & Verified PO / WePrep Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {isAdminView && tenants.length > 0 && (
            <select
              value={selectedBrandId}
              onChange={(e) => void handleSelectTenant(e.target.value)}
              aria-label="Select brand tenant"
              className="rounded-lg px-3 py-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-black dark:text-white max-w-[200px]"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.fulfillmentTrack === 'local_storage_weprep' ? 'WePrep' : 'Direct'})
                </option>
              ))}
            </select>
          )}

          <select
            value={activePoNumber}
            onChange={(e) => setActivePoNumber(e.target.value)}
            aria-label="Select PO or WePrep Storage Inbound"
            className="rounded-lg px-3 py-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-sans tabular-nums font-bold text-black dark:text-white max-w-[280px] truncate"
          >
            <option value="">WePrep Storage Inbound (Owned ASIN)</option>
            {purchaseOrders.map((po) => (
              <option key={po.id} value={po.poNumber}>
                {po.poNumber} — {po.amazonFcCode} ({po.unitsRequested} units)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-lg p-2 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-black dark:hover:text-white cursor-pointer"
            title="Refresh shipping data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Super Admin Shipment Commission Console — ONLY rendered for Super Admin */}
      {effectiveSuperAdmin && commission && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <PoundSterling className="w-4 h-4 text-[#FF6A00]" />
              <div>
                <h2 className="font-display text-sm font-bold text-black dark:text-white">
                  Super Admin · Shipment Commission &amp; Freight Revenue
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Sets Mercenta&apos;s freight commission rate applied per shipment. Stripped from all Brand Portal views.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-sans tabular-nums">
              <div>
                <span className="text-zinc-500">Commission Earned: </span>
                <strong className="text-[#FF6A00] tabular-nums">
                  &pound;{commission.totalCommissionRevenueGbp.toFixed(2)}
                </strong>
              </div>
              <div>
                <span className="text-zinc-500">Shipments: </span>
                <strong className="text-black dark:text-white tabular-nums">
                  {commission.shipmentsCommissioned}
                </strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end text-xs">
            <label className="flex items-center gap-2 font-medium text-black dark:text-white pb-2">
              <input
                type="checkbox"
                checked={commission.enabled}
                onChange={(e) => setCommission({ ...commission, enabled: e.target.checked })}
                className="accent-[#FF6A00]"
              />
              <span>Enable Commission</span>
            </label>

            <div>
              <label className="block font-sans text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Pricing Mode
              </label>
              <select
                value={commission.mode}
                onChange={(e) =>
                  setCommission({
                    ...commission,
                    mode: e.target.value as DhlCommissionDto['mode'],
                  })
                }
                className="w-full rounded-lg px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat_gbp">Flat Fee (£ GBP)</option>
                <option value="percentage_plus_flat">% + Flat Fee</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Commission Rate (%)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                step={0.5}
                value={commission.ratePct}
                onChange={(e) =>
                  setCommission({ ...commission, ratePct: Math.max(0, parseFloat(e.target.value) || 0) })
                }
                className="w-full rounded-lg px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white font-sans tabular-nums"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Flat Fee (£ GBP)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={commission.flatFeeGbp}
                onChange={(e) =>
                  setCommission({ ...commission, flatFeeGbp: Math.max(0, parseFloat(e.target.value) || 0) })
                }
                className="w-full rounded-lg px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white font-sans tabular-nums"
              />
            </div>

            <button
              type="button"
              disabled={commSaving}
              onClick={() => void handleSaveCommission()}
              className="rounded-lg px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {commSaving ? 'Saving…' : 'Save Commission'}
            </button>
          </div>
        </div>
      )}

      {portalNotice && (
        <div className="rounded-xl border border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/20 px-4 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{portalNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setPortalNotice(null)}
            className="font-sans text-[11px] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {portalError && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-900 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{portalError}</span>
          </span>
          <button
            type="button"
            onClick={() => setPortalError(null)}
            className="font-sans text-[11px] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium overflow-x-auto">
        {[
          { id: 'create', label: 'Create a Shipment', icon: Package },
          { id: 'quote', label: 'Get Rate & Time Quote', icon: Clock },
          { id: 'pickup', label: 'Schedule a Pickup', icon: Truck },
          { id: 'track', label: 'Track Shipments', icon: Search },
          { id: 'manage', label: 'Manage Shipments & Docs', icon: FileCheck2 },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-5 py-3 border-b-2 font-semibold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[#FF6A00] text-[#FF6A00] bg-orange-50/50 dark:bg-zinc-900/40'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CREATE A SHIPMENT */}
      {activeTab === 'create' && (
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <DhlShipmentWizard
            key={`${selectedBrandId}-${activePoNumber || 'weprep'}`}
            initialPo={selectedPo}
            brandId={selectedBrandId}
            brandName={activeTenantName}
            ownedAsins={ownedAsins}
            fulfillmentTrack={fulfillmentTrack}
            collectionAddresses={addresses}
            isAdminView={isAdminView}
            isSuperAdmin={effectiveSuperAdmin}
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
              setShipments((prev) => [booking, ...prev]);
              setPortalNotice(
                `Booked Mercenta waybill ${booking.waybillNumber} (${booking.asnDocumentRef}).`
              );
              if (effectiveSuperAdmin) {
                fetchDhlCommission()
                  .then((r) => setCommission(r.commission))
                  .catch(() => {});
              }
            }}
          />
          <DhlLiveQuoteDrawer
            quote={liveQuote}
            showInternalCommission={effectiveSuperAdmin}
          />
        </div>
      )}

      {/* TAB 2: GET RATE & TIME QUOTE */}
      {activeTab === 'quote' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-6 max-w-4xl space-y-5 text-xs">
          <div>
            <h2 className="font-display text-lg font-bold text-black dark:text-white">
              Verified Rate &amp; Transit Time Quote
            </h2>
            <p className="text-zinc-500 mt-1">
              Calculate landed shipping cost, customs duty, VAT, and transit commitment tied strictly to a PO or an owned ASIN inbound to WePrep Storage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-sans text-zinc-500 mb-1">PO or WePrep Storage</label>
              <select
                value={quotePoNumber}
                onChange={(e) => setQuotePoNumber(e.target.value)}
                className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
              >
                <option value="">WePrep Storage (Owned ASIN)</option>
                {purchaseOrders.map((po) => (
                  <option key={po.id} value={po.poNumber}>
                    {po.poNumber} → {po.amazonFcCode}
                  </option>
                ))}
              </select>
            </div>

            {!quotePoNumber ? (
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Owned Brand ASIN</label>
                <select
                  value={quoteAsin || ownedAsins[0] || ''}
                  onChange={(e) => setQuoteAsin(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                >
                  {ownedAsins.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Units</label>
                <input
                  type="number"
                  value={quoteUnits}
                  onChange={(e) => setQuoteUnits(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
            )}

            <div>
              <label className="block font-sans text-zinc-500 mb-1">Origin Country</label>
              <select
                value={quoteOriginCountry}
                onChange={(e) => setQuoteOriginCountry(e.target.value)}
                className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans"
              >
                <option value="GB">GB (Domestic UK)</option>
                <option value="US">US (United States)</option>
                <option value="DE">DE (Germany)</option>
                <option value="ZA">ZA (South Africa)</option>
                <option value="JP">JP (Japan)</option>
              </select>
            </div>

            <div>
              <label className="block font-sans text-zinc-500 mb-1">Cartons</label>
              <input
                type="number"
                min={1}
                value={quoteCartons}
                onChange={(e) => setQuoteCartons(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
              />
            </div>

            <div>
              <label className="block font-sans text-zinc-500 mb-1">Total Scale Weight (kg)</label>
              <input
                type="number"
                min={1}
                value={quoteWeightKg}
                onChange={(e) => setQuoteWeightKg(Math.max(1, parseFloat(e.target.value) || 1))}
                className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                disabled={quoteBusy}
                onClick={() => void handleRunQuote()}
                className="w-full rounded-lg py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {quoteBusy ? 'Calculating…' : 'Calculate Verified Rate'}
              </button>
            </div>
          </div>

          {quoteResult && (
            <div className="rounded-xl p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <div className="font-bold text-sm text-black dark:text-white">
                    {quoteResult.destinationLabel}
                  </div>
                  <div className="font-sans tabular-nums text-zinc-500">
                    Chargeable Wt: {quoteResult.chargeableWeightKg} kg · {quoteResult.pieces} cartons ·{' '}
                    {quoteResult.volumetricCbm} m³
                  </div>
                </div>
                <div className="text-right font-sans tabular-nums">
                  <div className="text-lg font-bold text-[#FF6A00] tabular-nums">
                    &pound;{quoteResult.costBreakdown.totalLandedCostGbp.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Est. Duty &pound;{quoteResult.costBreakdown.estimatedDutyGbp.toFixed(2)} · VAT &pound;
                    {quoteResult.costBreakdown.estimatedVatGbp.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {quoteResult.rates.map((rate) => (
                  <div
                    key={rate.rateId}
                    className={`rounded-lg p-3 border bg-white dark:bg-[#0B0B0D] ${
                      rate.bestRate ? 'border-[#FF6A00]' : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-sans tabular-nums text-[10px] text-zinc-500">
                        {rate.rateId} · CUTOFF {rate.cutoffTime}
                      </div>
                      {rate.bestRate && (
                        <span className="font-sans text-[10px] font-bold text-[#FF6A00] uppercase">
                          Best Rate
                        </span>
                      )}
                    </div>
                    {/* §CORRECTION (2026-12-12) — a brand DOES see which carrier and
                        which service ship its goods. The opaque rateId above is the
                        identity the brand selects; the commercial back end (raw carrier
                        cost, negotiated rate, shipping commission) is never here. */}
                    <div className="font-bold text-black dark:text-white mt-0.5">{rate.carrierName}</div>
                    <div className="text-zinc-500 mt-0.5">{rate.serviceName}</div>
                    <div className="text-zinc-500 mt-0.5">Est. {rate.estimatedDeliveryDate}</div>
                    <div className="flex items-baseline gap-1.5 mt-2">
                      <span className="font-sans text-[10px] uppercase tracking-wide text-zinc-500">Freight Rate</span>
                      <span className="font-sans font-bold text-[#FF6A00] tabular-nums">
                        &pound;{rate.totalShippingGbp.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {effectiveSuperAdmin && quoteResult._internal && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 font-sans tabular-nums text-[11px] flex flex-wrap gap-6 text-zinc-600 dark:text-zinc-400">
                  <span>Carrier Net Base: &pound;{quoteResult._internal.carrierBaseFreightGbp.toFixed(2)}</span>
                  <span className="text-[#FF6A00] font-bold">
                    Mercenta Commission: +&pound;{quoteResult._internal.mercentaCommissionGbp.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SCHEDULE A PICKUP */}
      {activeTab === 'pickup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form
            onSubmit={(e) => void handleSchedulePickup(e)}
            className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                Schedule Mercenta courier collection
              </h2>
              <p className="text-zinc-500 mt-1">
                Book a courier pickup from any saved collection address for {activeTenantName}.
              </p>
            </div>

            <div>
              <label className="block font-sans text-zinc-500 mb-1">Saved Collection Address</label>
              <select
                value={pickupAddressId || addresses[0]?.id || ''}
                onChange={(e) => setPickupAddressId(e.target.value)}
                className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
              >
                {addresses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} — {a.addressLine1}, {a.city} ({a.postcode})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Collection Date</label>
                <input
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full rounded-lg px-2.5 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Ready Time</label>
                <input
                  type="time"
                  value={pickupReady}
                  onChange={(e) => setPickupReady(e.target.value)}
                  className="w-full rounded-lg px-2.5 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Close Time</label>
                <input
                  type="time"
                  value={pickupClose}
                  onChange={(e) => setPickupClose(e.target.value)}
                  className="w-full rounded-lg px-2.5 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Pieces / Cartons</label>
                <input
                  type="number"
                  min={1}
                  value={pickupPieces}
                  onChange={(e) => setPickupPieces(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Total Weight (kg)</label>
                <input
                  type="number"
                  min={1}
                  value={pickupWeightKg}
                  onChange={(e) => setPickupWeightKg(Math.max(1, parseFloat(e.target.value) || 1))}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block font-sans text-zinc-500 mb-1">Courier Instructions</label>
              <input
                type="text"
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="e.g. Loading bay door 4, tail-lift vehicle required"
                className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={pickupBusy}
              className="w-full rounded-lg py-2.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              {pickupBusy ? 'Scheduling Collection…' : 'Book Courier Pickup'}
            </button>
          </form>

          <div className="lg:col-span-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-black dark:text-white">
              Scheduled Collections ({pickups.length})
            </h3>
            {pickups.length === 0 ? (
              <p className="text-zinc-500">No courier pickups scheduled yet.</p>
            ) : (
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {pickups.map((pk) => (
                  <div key={pk.confirmationNumber} className="py-3 space-y-1">
                    <div className="flex items-center justify-between font-sans tabular-nums">
                      <span className="font-bold text-[#FF6A00]">{pk.confirmationNumber}</span>
                      <span className="uppercase text-emerald-600 font-semibold">{pk.status}</span>
                    </div>
                    <div className="font-semibold text-black dark:text-white flex items-center gap-1.5">
                      <UnifiedBrandLogo brandName={pk.brandName} size="xs" />
                      <span>{pk.brandName} · {pk.pickupDate} ({pk.readyTime}–{pk.closeTime})</span>
                    </div>
                    <div className="text-zinc-500">
                      {pk.pieces} pieces · {pk.totalWeightKg} kg · {pk.specialInstructions}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TRACK SHIPMENTS */}
      {activeTab === 'track' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-6 max-w-3xl space-y-5 text-xs">
          <div>
            <h2 className="font-display text-lg font-bold text-black dark:text-white">
              Shipment Tracking &amp; Proof of Delivery
            </h2>
            <p className="text-zinc-500 mt-1">
              Live scan events across collection, transit, customs clearance, and Amazon FC or WePrep intake.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {shipments.map((s) => (
              <button
                key={s.waybillNumber}
                type="button"
                onClick={() => void handleTrackSearch(s.waybillNumber)}
                className={`rounded-lg px-2.5 py-1 border font-sans tabular-nums text-[11px] cursor-pointer ${
                  trackedShipment?.waybillNumber === s.waybillNumber
                    ? 'border-[#FF6A00] bg-orange-50 dark:bg-zinc-900 text-[#FF6A00] font-bold'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {s.waybillNumber} ({s.poNumber})
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter Mercenta waybill (e.g. Mercenta-884910293)"
              value={trackQuery}
              onChange={(e) => setTrackQuery(e.target.value)}
              className="flex-1 rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
            />
            <button
              type="button"
              disabled={trackBusy}
              onClick={() => void handleTrackSearch()}
              className="rounded-lg px-5 py-2 bg-black dark:bg-white text-white dark:text-black font-semibold hover:bg-[#FF6A00] cursor-pointer disabled:opacity-50"
            >
              {trackBusy ? 'Tracking…' : 'Track'}
            </button>
          </div>

          {trackedShipment && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50 dark:bg-zinc-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <div>
                  <span className="font-sans tabular-nums font-bold text-black dark:text-white">
                    Waybill: {trackedShipment.waybillNumber}
                  </span>
                  <span className="ml-2 text-zinc-500">
                    ({trackedShipment.poNumber} → {trackedShipment.destination.company})
                  </span>
                </div>
                <span className="font-sans text-emerald-600 dark:text-emerald-400 font-semibold uppercase">
                  {trackedShipment.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="space-y-3 font-sans tabular-nums text-xs">
                {trackedShipment.trackingEvents.map((ev, idx) => (
                  <div key={`${ev.code}-${idx}`} className="flex items-start gap-3">
                    <span
                      className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                        idx === 0 ? 'bg-[#FF6A00]' : 'bg-zinc-400'
                      }`}
                    />
                    <div>
                      <div className="font-bold text-black dark:text-white">{ev.description}</div>
                      <div className="text-zinc-500 text-[11px]">
                        {ev.location} · {ev.timestamp.slice(0, 16).replace('T', ' ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MANAGE SHIPMENTS & PRINTABLE DOCS */}
      {activeTab === 'manage' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-black dark:text-white">
              Booked Waybills, Commercial Invoices &amp; Vendor Central ASNs
            </h2>
            <span className="text-zinc-500 font-sans tabular-nums">{shipments.length} consignments</span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-medium text-zinc-500 bg-zinc-50 dark:bg-zinc-950">
                  <th className="py-2.5 px-3">Waybill / ASN</th>
                  <th className="py-2.5 px-3">PO / Brand</th>
                  <th className="py-2.5 px-3">Destination</th>
                  <th className="py-2.5 px-3">Weight</th>
                  <th className="py-2.5 px-3 text-right">Total Freight</th>
                  {effectiveSuperAdmin && <th className="py-2.5 px-3 text-right">Commission</th>}
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Documents</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {shipments.map((s) => (
                  <tr key={s.waybillNumber} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                    <td className="py-3 px-3 font-sans tabular-nums">
                      <div className="font-bold text-black dark:text-white">{s.waybillNumber}</div>
                      <div className="text-[11px] text-zinc-500">{s.asnDocumentRef}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-sans tabular-nums font-semibold text-black dark:text-white">{s.poNumber}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
                        <UnifiedBrandLogo brandId={s.brandId} brandName={s.brandName} size="xs" />
                        <span>{s.brandName} · {s.asin}</span>
                        {s.origin?.countryCode && <CountryFlag country={s.origin.countryCode} size="xs" />}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div>{s.destination.company}</div>
                      <div className="text-[11px] text-zinc-500">{s.destination.postcode}</div>
                    </td>
                    <td className="py-3 px-3 font-sans tabular-nums">{s.chargeableWeightKg} kg</td>
                    <td className="py-3 px-3 text-right font-sans tabular-nums font-semibold">
                      &pound;{s.totalCostGbp.toFixed(2)}
                    </td>
                    {effectiveSuperAdmin && (
                      <td className="py-3 px-3 text-right font-sans tabular-nums text-[#FF6A00] font-semibold">
                        &pound;{(s._internal?.mercentaCommissionGbp ?? 0).toFixed(2)}
                      </td>
                    )}
                    <td className="py-3 px-3 font-semibold uppercase text-[11px] text-emerald-700 dark:text-emerald-400">
                      {s.status.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDownloadDocument(s.waybillNumber, 'label')}
                          className="rounded-md inline-flex items-center gap-1 px-2 py-1 border border-zinc-300 dark:border-zinc-700 hover:border-[#FF6A00] text-[11px] font-semibold cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          Label
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadDocument(s.waybillNumber, 'invoice')}
                          className="rounded-md inline-flex items-center gap-1 px-2 py-1 border border-zinc-300 dark:border-zinc-700 hover:border-[#FF6A00] text-[11px] font-semibold cursor-pointer"
                        >
                          Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadDocument(s.waybillNumber, 'asn')}
                          className="rounded-md inline-flex items-center gap-1 px-2 py-1 border border-zinc-300 dark:border-zinc-700 hover:border-[#FF6A00] text-[11px] font-semibold cursor-pointer"
                        >
                          ASN
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
