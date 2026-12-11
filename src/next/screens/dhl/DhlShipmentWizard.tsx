import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Barcode,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileCheck,
  FileText,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Truck,
  Warehouse,
} from 'lucide-react';
import {
  bookDhlPoShipment,
  bookDhlStorageShipment,
  calculateDhlRates,
  fetchDhlDocumentHtml,
  type CollectionAddressDto,
  type DhlBookedShipmentDto,
  type DhlCalculationDto,
  type FulfillmentTrackDto,
} from '@/lib/api/platformClient';
import type { DhlQuoteData } from './DhlLiveQuoteDrawer';
import { useApp } from '@/context/GlobalStateContext';
import { resolveHsCode } from '@/lib/onboarding/hsClassifier';
/** §P5 (2026-12-11) — the PUBLIC white-label rate list (carries no carrier service code). */
import { MERCENTA_CHANNELS } from '@/config/shippingChannels';
/**
 * §P0 (2026-12-10) — the wizard READS the shipping commercial owners instead of
 * doing its own maths. It previously invented a 4.5% duty and a bare 0.2 VAT.
 */
import {
  SHIPPING_COMMERCIAL_TERMS,
  cartonsForUnits,
  DEFAULT_CARTON_DIMENSIONS_CM,
} from '@/config/shipping';
/** §P7 (2026-12-11) — the ONE owner of the duty + landed cost (looked up, never invented). */
import { computeLandedCost } from '@/lib/shipping/landedCost';
import { UK_STANDARD_VAT_RATE_PCT } from '@/config/vat';
/** §P9 (2026-12-11) — the carrier filter, read from the ONE owner of carrier policy. */
import { CARRIER_FILTER_OPTIONS, DORMANT_CARRIER_IDS, ACTIVE_CARRIER_IDS, carrierPolicyFor } from '@/config/carrierPolicy';

export interface PoPresetData {
  poNumber: string;
  brandId?: string;
  brandName: string;
  asin?: string;
  unitsRequested: number;
  /**
   * §P11(a) (2026-12-12, owner decision) — THE PO'S DECLARED GOODS VALUE (its net
   * value), under its CANONICAL name.
   *
   * REPOINTED (the old contract, recorded): this field was `partnerPayoutValueGbp` —
   * which named the consignment's declared value as a PAYOUT. Those are two DIFFERENT
   * quantities: the PO's net value is what the goods are worth; the brand's payout is
   * that value LESS deductions (freight, fees, retention). A customs declaration states
   * the GOODS value, so the field now says what it is.
   *
   * OPTIONAL ON PURPOSE: a caller that holds a payout but no goods value must OMIT it
   * (never pass the payout here) and the wizard falls back to its own estimate.
   */
  poValue?: number;
  amazonFcCode: string;
  sku: string;
  productTitle: string;
  deliveryWindowEnd: string;
}

/** A hero SKU from the onboarding catalogue (BrandProfile.heroSkus). */
export interface DhlHeroSku {
  sku: string;
  productName?: string;
  gtinEan13: string;
  hsCode: string;
  wholesaleGbp?: number;
  rrpGbp?: number;
  shelfLifeMonths?: number;
}

export interface DhlShipmentWizardProps {
  initialPo?: PoPresetData | null;
  brandId?: string;
  brandName?: string;
  /** §MILESTONE B — optional hero-SKU catalogue override (defaults to the global brandProfile). */
  heroSkus?: DhlHeroSku[];
  brandCategory?: string;
  ownedAsins?: string[];
  fulfillmentTrack?: FulfillmentTrackDto;
  collectionAddresses?: CollectionAddressDto[];
  isAdminView?: boolean;
  isSuperAdmin?: boolean;
  onSaveCollectionAddress?: (
    addr: Omit<CollectionAddressDto, 'id'>
  ) => Promise<CollectionAddressDto>;
  onQuoteUpdate?: (quote: DhlQuoteData) => void;
  onShipmentBooked?: (booking: DhlBookedShipmentDto) => void;
}

const AMAZON_FC_PRESETS: Record<
  string,
  { company: string; address: string; city: string; postcode: string; code: string }
> = {
  BHX4: {
    code: 'BHX4',
    company: 'Amazon UK Fulfilment Centre (BHX4)',
    address: 'Plot 1, Lyons Park, Sayer Drive',
    city: 'Coventry',
    postcode: 'CV3 4PW',
  },
  LTN4: {
    code: 'LTN4',
    company: 'Amazon UK Fulfilment Centre (LTN4)',
    address: 'Unit 1, Prologis Park, Boscombe Road',
    city: 'Dunstable',
    postcode: 'LU5 4RW',
  },
  MAN1: {
    code: 'MAN1',
    company: 'Amazon UK Fulfilment Centre (MAN1)',
    address: 'Sunbank Lane, Airport City',
    city: 'Manchester',
    postcode: 'M90 5AA',
  },
  EDI4: {
    code: 'EDI4',
    company: 'Amazon UK Fulfilment Centre (EDI4)',
    address: 'Amazon Way',
    city: 'Dunfermline',
    postcode: 'KY11 8ST',
  },
  BRS1: {
    code: 'BRS1',
    company: 'Amazon UK Fulfilment Centre (BRS1)',
    address: 'Severn Beach, Western Approach Distribution Park',
    city: 'Bristol',
    postcode: 'BS35 4GG',
  },
  LCY2: {
    code: 'LCY2',
    company: 'Amazon UK Fulfilment Centre (LCY2)',
    address: 'Unit 2, London Distribution Park, Windrush Road',
    city: 'Tilbury',
    postcode: 'RM18 7AN',
  },
};

const WEPREP_DEST = {
  company: 'WePrep UK Storage Hub (Mercenta Inbound)',
  address: 'Suffolk Logistics Park, Ransomes Europark',
  city: 'Ipswich',
  postcode: 'IP3 9SJ',
};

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

export const DhlShipmentWizard: React.FC<DhlShipmentWizardProps> = ({
  initialPo,
  brandId,
  brandName,
  heroSkus,
  brandCategory,
  ownedAsins = [],
  fulfillmentTrack = 'direct_shipment',
  collectionAddresses = [],
  isAdminView = false,
  isSuperAdmin = false,
  onSaveCollectionAddress,
  onQuoteUpdate,
  onShipmentBooked,
}) => {
  const effectiveBrandId = initialPo?.brandId || brandId || '';
  const effectiveBrandName = initialPo?.brandName || brandName || 'Brand Partner';

  const { brandProfile } = useApp();

  // Auto tariff-code resolution from the onboarding hero-SKU catalogue (Batch 2).
  // Prefers an exact SKU match, then any catalogue HS code, then the deterministic
  // classifier on the PO product title. The operator can always override.
  const catalogueHeroSkus: DhlHeroSku[] = heroSkus ?? brandProfile?.heroSkus ?? [];
  const categoryForHs = brandCategory ?? brandProfile?.category;

  const suggestedHsCode = useMemo(() => {
    const poSku = initialPo?.sku?.trim();
    if (poSku) {
      const hit = catalogueHeroSkus.find(
        (s) => s.hsCode && s.sku.trim().toLowerCase() === poSku.toLowerCase()
      );
      if (hit?.hsCode) return hit.hsCode;
    }
    const firstWithCode = catalogueHeroSkus.find((s) => s.hsCode);
    if (firstWithCode?.hsCode) return firstWithCode.hsCode;
    if (initialPo?.productTitle) {
      const r = resolveHsCode(initialPo.productTitle, categoryForHs);
      if (r.ok) return r.code;
    }
    return '';
  }, [catalogueHeroSkus, categoryForHs, initialPo]);
  const hsTouchedRef = useRef(false);

  const poManagedByMercenta = !isAdminView && fulfillmentTrack === 'local_storage_weprep';
  const canShipToPo = Boolean(initialPo) && !poManagedByMercenta;

  const availableAsins = useMemo(() => {
    const set = new Set<string>();
    if (initialPo?.asin) set.add(initialPo.asin);
    for (const a of ownedAsins) {
      if (a) set.add(a);
    }
    return Array.from(set);
  }, [initialPo?.asin, ownedAsins]);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [destinationType, setDestinationType] = useState<'amazon_fc' | 'weprep_storage'>(() =>
    canShipToPo ? 'amazon_fc' : 'weprep_storage'
  );

  // Step 1: Collection Origin
  const defaultAddr = useMemo(
    () => collectionAddresses.find((a) => a.isDefault) || collectionAddresses[0] || null,
    [collectionAddresses]
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id || '');
  const [shipperCompany, setShipperCompany] = useState(
    defaultAddr?.company || `${effectiveBrandName} Dispatch Facility`
  );
  const [shipperContact, setShipperContact] = useState(defaultAddr?.contactName || 'Warehouse Manager');
  const [shipperAddress, setShipperAddress] = useState(defaultAddr?.addressLine1 || '');
  const [shipperCity, setShipperCity] = useState(defaultAddr?.city || '');
  const [shipperPostcode, setShipperPostcode] = useState(defaultAddr?.postcode || '');
  const [shipperCountry, setShipperCountry] = useState(defaultAddr?.countryCode || 'GB');
  const [shipperPhone, setShipperPhone] = useState(defaultAddr?.contactPhone || '');
  const [shipperEmail, setShipperEmail] = useState(defaultAddr?.contactEmail || '');

  const [showNewAddrForm, setShowNewAddrForm] = useState(false);
  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [newAddrDefault, setNewAddrDefault] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressNotice, setAddressNotice] = useState<string | null>(null);

  // Sync when collectionAddresses load asynchronously
  useEffect(() => {
    if (collectionAddresses.length === 0) return;
    if (selectedAddressId && collectionAddresses.some((a) => a.id === selectedAddressId)) return;
    const def = collectionAddresses.find((a) => a.isDefault) || collectionAddresses[0];
    if (def) {
      setSelectedAddressId(def.id);
      setShipperCompany(def.company);
      setShipperContact(def.contactName);
      setShipperAddress(def.addressLine1);
      setShipperCity(def.city);
      setShipperPostcode(def.postcode);
      setShipperCountry(def.countryCode);
      setShipperPhone(def.contactPhone);
      setShipperEmail(def.contactEmail);
    }
  }, [collectionAddresses, selectedAddressId]);

  useEffect(() => {
    if (!canShipToPo && destinationType === 'amazon_fc') {
      setDestinationType('weprep_storage');
    }
  }, [canShipToPo, destinationType]);

  const handleSelectSavedAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    const matched = collectionAddresses.find((a) => a.id === addrId);
    if (matched) {
      setShipperCompany(matched.company);
      setShipperContact(matched.contactName);
      setShipperAddress(matched.addressLine1);
      setShipperCity(matched.city);
      setShipperPostcode(matched.postcode);
      setShipperCountry(matched.countryCode);
      setShipperPhone(matched.contactPhone);
      setShipperEmail(matched.contactEmail);
    }
  };

  // Step 2: Verified Destination & Owned ASIN guard
  const defaultFcCode = initialPo?.amazonFcCode?.slice(0, 4) || 'BHX4';
  const initialFc = AMAZON_FC_PRESETS[defaultFcCode] || AMAZON_FC_PRESETS.BHX4;
  const [selectedStorageAsin, setSelectedStorageAsin] = useState<string>(
    availableAsins[0] || initialPo?.asin || ''
  );
  const [storageUnits, setStorageUnits] = useState<number>(initialPo?.unitsRequested || 120);

  useEffect(() => {
    if (!selectedStorageAsin && availableAsins.length > 0) {
      setSelectedStorageAsin(availableAsins[0]);
    }
  }, [availableAsins, selectedStorageAsin]);

  const activeDestination = useMemo(() => {
    if (destinationType === 'amazon_fc' && initialPo) {
      return AMAZON_FC_PRESETS[initialPo.amazonFcCode?.slice(0, 4)] || initialFc;
    }
    return {
      code: 'WEPREP',
      ...WEPREP_DEST,
    };
  }, [destinationType, initialPo, initialFc]);

  // Step 3: Packaging & Dimensions
  const effectiveUnits =
    destinationType === 'amazon_fc' && initialPo ? initialPo.unitsRequested : storageUnits;
  const [packageType, setPackageType] = useState<'cartons' | 'pallet'>('cartons');
  const [cartonCount, setCartonCount] = useState<number>(() =>
    cartonsForUnits(initialPo?.unitsRequested ?? 120)
  );
  const [lengthCm, setLengthCm] = useState<number>(DEFAULT_CARTON_DIMENSIONS_CM.length);
  const [widthCm, setWidthCm] = useState<number>(DEFAULT_CARTON_DIMENSIONS_CM.width);
  const [heightCm, setHeightCm] = useState<number>(DEFAULT_CARTON_DIMENSIONS_CM.height);
  const [weightKg, setWeightKg] = useState<number>(() =>
    Math.max(1, Math.round((initialPo?.unitsRequested ?? 120) * 1.4))
  );

  // Step 4: Customs & Commercial Invoice
  const [exportReason, setExportReason] = useState(
    destinationType === 'amazon_fc'
      ? 'Commercial Wholesale Supply (Amazon UK)'
      : '3PL Inventory Replenishment (WePrep Ipswich Hub)'
  );
  const [itemDescription, setItemDescription] = useState(
    initialPo
      ? `${initialPo.productTitle} (${initialPo.unitsRequested} units)`
      : `${effectiveBrandName} Verified Wholesale Goods`
  );
  // Step 4: Customs & Commercial Invoice — HS code is NEVER hardcoded.
  // §MILESTONE A/B (2026-12-04) — the former `useState('2208.30.00')` default
  // (a whisky tariff code) shipped on every customs invoice for every product.
  // Batch 2 AUTOMATICALLY resolves it from the hero-SKU catalogue
  // (suggestedHsCode); the operator confirms/overrides the editable field.
  const [hsCode, setHsCode] = useState<string>(suggestedHsCode);

  // Backfill the editable HS code only while the operator has not touched it.
  useEffect(() => {
    if (hsTouchedRef.current) return;
    if (suggestedHsCode && hsCode !== suggestedHsCode) setHsCode(suggestedHsCode);
  }, [suggestedHsCode, hsCode]);
  const [declaredValueGbp, setDeclaredValueGbp] = useState<number>(
    initialPo?.poValue ?? Math.round(storageUnits * 28)
  );
  const [paperlessTrade, setPaperlessTrade] = useState(true);

  // Step 5: Service & Dispatch
  /* §P5 — the brand selects an OPAQUE rateId, never a carrier service code. */
  const [selectedRateId, setSelectedRateId] = useState<string>(MERCENTA_CHANNELS[0].rateId);
  const [gogreenNeutral, setGogreenNeutral] = useState(true);
  const [extendedInsurance, setExtendedInsurance] = useState(true);
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });

  // Backend quote & booking state
  const [serverCalc, setServerCalc] = useState<DhlCalculationDto | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [bookedResult, setBookedResult] = useState<DhlBookedShipmentDto | null>(null);
  const [docDownloadBusy, setDocDownloadBusy] = useState<string | null>(null);

  const volumetricCbm = Number((((lengthCm * widthCm * heightCm) / 1000000) * cartonCount).toFixed(3));
  const volumetricWeightKg = Number(((lengthCm * widthCm * heightCm * cartonCount) / 5000).toFixed(1));
  const chargeableWeightKg = Math.max(weightKg, volumetricWeightKg);

  const onQuoteUpdateRef = useRef(onQuoteUpdate);
  onQuoteUpdateRef.current = onQuoteUpdate;

  // Fetch authoritative quote & commission-adjusted shipping rates from Express backend
  useEffect(() => {
    const canQuotePo = destinationType === 'amazon_fc' && Boolean(initialPo?.poNumber);
    const canQuoteStorage =
      destinationType === 'weprep_storage' && Boolean(selectedStorageAsin) && effectiveUnits > 0;

    if (!canQuotePo && !canQuoteStorage) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCalcLoading(true);
      try {
        const res = await calculateDhlRates({
          ...(canQuotePo
            ? { poNumber: initialPo!.poNumber, destinationType: 'amazon_fc' }
            : {
                brandId: effectiveBrandId || undefined,
                asin: selectedStorageAsin,
                unitsRequested: effectiveUnits,
                declaredValueGbp,
                destinationType: 'weprep_storage',
              }),
          originCountryCode: shipperCountry,
          includeInsurance: extendedInsurance,
          packageSpec: {
            cartons: cartonCount,
            weightPerCartonKg: Number((weightKg / Math.max(1, cartonCount)).toFixed(2)),
            lengthCm,
            widthCm,
            heightCm,
          },
        });
        if (!cancelled) {
          /* §STEP B4c (2026-12-12) — A STALE OR PARTIAL SERVER ANSWER MUST NOT BLANK THE SCREEN.
             The deployed click-through found the Logistics Hub crashing with a TypeError — cannot
             read properties of undefined, reading find — at the line that does
             `serverCalc.rates.find(...)`. The DEPLOYED `platform-dhl-calculate-po` returned a
             calculation with NO `rates` array (its SOURCE has one, so the deployed function was
             STALE). A partial answer is now REFUSED here: the previous calculation is kept and the
             wizard still renders, instead of the whole screen being taken down by one absent field.
             The stale deployed function is a SEPARATE defect and must be redeployed — this guard
             makes the screen robust meanwhile, it does not excuse the missing list. */
          const calc = res?.calculation;
          if (calc && Array.isArray(calc.rates) && calc.costBreakdown) {
            setServerCalc(calc);
          }
        }
      } catch {
        // Keep last calculation or client preview fallback without crashing
      } finally {
        if (!cancelled) setCalcLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    destinationType,
    initialPo,
    effectiveBrandId,
    selectedStorageAsin,
    effectiveUnits,
    declaredValueGbp,
    shipperCountry,
    extendedInsurance,
    cartonCount,
    weightKg,
    lengthCm,
    widthCm,
    heightCm,
  ]);

  // Sync live drawer with authoritative backend numbers
  useEffect(() => {
    if (!onQuoteUpdateRef.current) return;
    if (serverCalc) {
      /* §P5 — the drawer names the selected MERCENTA rate, never a carrier product. */
      const selectedRate = serverCalc.rates.find((r) => r.rateId === selectedRateId) ?? serverCalc.rates[0];
      onQuoteUpdateRef.current({
        serviceName: selectedRate?.channelName ?? 'Mercenta Express Network',
        totalGbp: serverCalc.costBreakdown.totalLandedCostGbp,
        deliveryDateStr: selectedRate?.estimatedDeliveryDate ?? serverCalc.estimatedDeliveryDate,
        deliveryTimeStr: selectedRate?.channelCode.endsWith('-EARLY')
          ? 'by 09:00'
          : selectedRate?.channelCode.endsWith('-NOON')
            ? 'by 12:00'
            : 'by 18:00',
        originSummary: `${shipperCity || 'Origin'}, ${shipperCountry} (${shipperPostcode || 'Saved'})`,
        destinationSummary: `${activeDestination.company} (${activeDestination.postcode})`,
        chargeableWeightKg: serverCalc.chargeableWeightKg,
        cartonCount: serverCalc.pieces,
        volumetricCbm: serverCalc.volumetricCbm,
        breakdown: {
          baseFreightGbp: serverCalc.costBreakdown.shippingAndHandlingGbp,
          fuelSurchargeGbp: serverCalc.costBreakdown.fuelSurchargeGbp,
          insuranceGbp: serverCalc.costBreakdown.transitCoverGbp,
          estimatedDutyGbp: serverCalc.costBreakdown.estimatedDutyGbp,
          estimatedVatGbp: serverCalc.costBreakdown.estimatedVatGbp,
          ...(isSuperAdmin && serverCalc._internal
            ? {
                internalCarrierBaseGbp: serverCalc._internal.carrierBaseFreightGbp,
                internalCommissionGbp: serverCalc._internal.mercentaCommissionGbp,
              }
            : {}),
        },
        /* §P7 — the duty's provenance from the server travels to the drawer, so the
           brand never sees a bare duty figure without knowing whether it was
           classified and where the rate came from. */
        dutyState: serverCalc.costBreakdown.dutyState,
        dutyBasis: serverCalc.costBreakdown.dutyBasis,
        dutySource: serverCalc.costBreakdown.dutySource,
        dutyRequiresReview: serverCalc.costBreakdown.dutyRequiresReview,
        paperlessTradeActive: paperlessTrade,
        activeStep: currentStep,
      });
    } else {
      const baseEstimate = Number((38 + chargeableWeightKg * 2.05).toFixed(2));
      const fuelEstimate = Number((baseEstimate * 0.145).toFixed(2));
      const insEstimate = extendedInsurance ? Number((declaredValueGbp * 0.0035).toFixed(2)) : 0;
      const isCrossBorder = shipperCountry !== 'GB';
      /* §P7 (2026-12-11) — REPOINTED: this fallback invented a 4.5% duty and a
         bare 0.2 VAT. It now composes the landed cost through the ONE engine, so
         the drawer and the server can never disagree, the duty is LOOKED UP from
         the UK Global Tariff by the goods' commodity code, and an unclassified
         consignment is reported as unclassified rather than filled in. */
      const landed = computeLandedCost({
        goodsValueGbp: declaredValueGbp,
        freightGbp: Number((baseEstimate + fuelEstimate + insEstimate).toFixed(2)),
        hsCode: hsCode || null,
        originCountryCode: shipperCountry || null,
        vatTreatment: 'standard',
        vatRatePct: UK_STANDARD_VAT_RATE_PCT,
        vatAccounting: 'postponed',
      });
      const dutyEstimate = landed.dutyGbp ?? 0;
      const vatEstimate = landed.importVatGbp ?? 0;
      const fallbackRate = MERCENTA_CHANNELS.find((c) => c.rateId === selectedRateId) ?? MERCENTA_CHANNELS[0];
      onQuoteUpdateRef.current({
        serviceName: fallbackRate.channelName,
        totalGbp: Number((baseEstimate + fuelEstimate + insEstimate + dutyEstimate + vatEstimate).toFixed(2)),
        deliveryDateStr: initialPo?.deliveryWindowEnd || 'Next Business Day',
        deliveryTimeStr: fallbackRate.channelCode.endsWith('-EARLY')
          ? 'by 09:00'
          : fallbackRate.channelCode.endsWith('-NOON')
            ? 'by 12:00'
            : 'by 18:00',
        originSummary: `${shipperCity || 'Collection'}, ${shipperCountry} (${shipperPostcode || '—'})`,
        destinationSummary: `${activeDestination.company} (${activeDestination.postcode})`,
        chargeableWeightKg,
        cartonCount,
        volumetricCbm,
        breakdown: {
          baseFreightGbp: baseEstimate,
          fuelSurchargeGbp: fuelEstimate,
          insuranceGbp: insEstimate,
          estimatedDutyGbp: dutyEstimate,
          estimatedVatGbp: vatEstimate,
        },
        /* §P7 — the provenance travels with the figure: a surface can say whether
           the duty was classified and where the rate came from. */
        dutyState: landed.duty.state,
        dutyBasis: landed.duty.basis,
        dutySource: landed.duty.source,
        dutyRequiresReview: landed.requiresReview,
        paperlessTradeActive: paperlessTrade,
        activeStep: currentStep,
      });
    }
  }, [
    serverCalc,
    isSuperAdmin,
    shipperCity,
    shipperCountry,
    shipperPostcode,
    activeDestination,
    paperlessTrade,
    currentStep,
    chargeableWeightKg,
    cartonCount,
    volumetricCbm,
    extendedInsurance,
    declaredValueGbp,
    selectedRateId,
    initialPo,
  ]);

  const handleSaveNewOrigin = async () => {
    if (!onSaveCollectionAddress || !shipperAddress.trim() || !shipperPostcode.trim()) {
      setAddressNotice('Please complete street address and postal code before saving.');
      return;
    }
    setSavingAddress(true);
    setAddressNotice(null);
    try {
      const saved = await onSaveCollectionAddress({
        brandId: effectiveBrandId,
        label: newAddrLabel.trim() || `${shipperCity || 'Warehouse'} (${shipperPostcode})`,
        company: shipperCompany,
        contactName: shipperContact,
        contactPhone: shipperPhone,
        contactEmail: shipperEmail,
        addressLine1: shipperAddress,
        city: shipperCity,
        postcode: shipperPostcode,
        countryCode: shipperCountry,
        isDefault: newAddrDefault,
      });
      setSelectedAddressId(saved.id);
      setShowNewAddrForm(false);
      setNewAddrLabel('');
      setAddressNotice(`Saved collection address "${saved.label}" to tenant address book.`);
    } catch (err) {
      setAddressNotice(err instanceof Error ? err.message : 'Unable to save collection address');
    } finally {
      setSavingAddress(false);
    }
  };

  const canProceedDestination =
    (destinationType === 'amazon_fc' && canShipToPo) ||
    (destinationType === 'weprep_storage' && Boolean(selectedStorageAsin) && storageUnits > 0);

  const handleBookShipment = async () => {
    if (!canProceedDestination) {
      setBookingError(
        'Shipments must target an active Purchase Order or a verified Brand ASIN inbound to WePrep Storage.'
      );
      return;
    }
    setIsBooking(true);
    setBookingError(null);
    try {
      const originAddressPayload = {
        label: collectionAddresses.find((a) => a.id === selectedAddressId)?.label || 'Saved Origin',
        company: shipperCompany,
        contactName: shipperContact,
        contactPhone: shipperPhone,
        email: shipperEmail,
        line1: shipperAddress,
        city: shipperCity,
        postcode: shipperPostcode,
        countryCode: shipperCountry,
      };
      const packageSpec = {
        cartons: cartonCount,
        weightPerCartonKg: Number((weightKg / Math.max(1, cartonCount)).toFixed(2)),
        lengthCm,
        widthCm,
        heightCm,
      };

      const res =
        destinationType === 'amazon_fc' && initialPo
          ? await bookDhlPoShipment({
              poNumber: initialPo.poNumber,
              collectionAddressId: selectedAddressId || undefined,
              destinationType: 'amazon_fc',
              rateId: selectedRateId,
              includeInsurance: extendedInsurance,
              pickupDate,
              packageSpec,
              originAddress: originAddressPayload,
            })
          : await bookDhlStorageShipment({
              brandId: effectiveBrandId || undefined,
              asin: selectedStorageAsin,
              unitsRequested: storageUnits,
              declaredValueGbp,
              collectionAddressId: selectedAddressId || undefined,
              rateId: selectedRateId,
              includeInsurance: extendedInsurance,
              pickupDate,
              packageSpec,
              originAddress: originAddressPayload,
            });

      setBookedResult(res.booking);
      setCurrentStep(6);
      onShipmentBooked?.(res.booking);
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : 'Shipment booking failed validation.'
      );
    } finally {
      setIsBooking(false);
    }
  };

  const handleDownloadDoc = async (docType: 'label' | 'invoice' | 'asn') => {
    if (!bookedResult) return;
    setDocDownloadBusy(docType);
    try {
      const doc = await fetchDhlDocumentHtml(bookedResult.waybillNumber, docType);
      triggerHtmlDownload(doc.filename, doc.html);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to generate document');
    } finally {
      setDocDownloadBusy(null);
    }
  };

  /* §P5 — the rate list is built from the server's `rates` when present (already
     cheapest-first with one Best Rate); otherwise a LOCAL ESTIMATE is built from the
     PUBLIC channel list — never a carrier product code.
     §CORRECTION (2026-12-12) — a brand DOES see which carrier ships its goods, so both
     branches name the carrier. The ESTIMATE does not invent a carrier product name: it
     reuses the Mercenta channel name, which is exactly what it is. */
  const fallbackCarrierName = carrierPolicyFor(ACTIVE_CARRIER_IDS[0])?.label ?? 'Mercenta';
  const serviceOptions =
    serverCalc?.rates ??
    MERCENTA_CHANNELS.map((ch, i) => {
      const mult = i === 0 ? 1 : i === 1 ? 1.2 : 1.45;
      return {
        rateId: ch.rateId,
        channelCode: ch.channelCode,
        channelName: ch.channelName,
        carrierName: fallbackCarrierName,
        serviceName: ch.channelName,
        transitDays: shipperCountry === 'GB' ? 1 : i === 0 ? 3 : 2,
        estimatedDeliveryDate: initialPo?.deliveryWindowEnd || 'Next Business Day',
        totalShippingGbp: Number(((38 + chargeableWeightKg * 2.05) * mult * 1.145).toFixed(2)),
        cutoffTime: i === 0 ? '17:00 Local' : i === 1 ? '16:30 Local' : '15:30 Local',
      };
    })
      .sort((a, b) => a.totalShippingGbp - b.totalShippingGbp)
      .map((r, i) => ({ ...r, bestRate: i === 0 }));

  return (
    <div className="flex-1 min-w-0 space-y-6">
      {/* 6-Step Stepper Progress Bar */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-3 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[620px] gap-2 text-xs font-sans tabular-nums">
          {[
            { num: 1, label: 'Collection' },
            { num: 2, label: 'Destination' },
            { num: 3, label: 'Packaging' },
            { num: 4, label: 'Customs' },
            { num: 5, label: 'Service & Book' },
            { num: 6, label: 'Waybill & ASN' },
          ].map((st) => {
            const isDone = st.num < currentStep;
            const isCurrent = st.num === currentStep;
            return (
              <button
                key={st.num}
                type="button"
                onClick={() => st.num <= (bookedResult ? 6 : Math.max(currentStep, 5)) && setCurrentStep(st.num)}
                className={`rounded-lg flex items-center gap-2 px-3 py-1.5 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#FF6A00] text-white font-bold'
                    : isDone
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-black dark:text-white font-semibold'
                      : 'text-zinc-400 dark:text-zinc-600'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                    isCurrent
                      ? 'bg-white text-[#FF6A00] font-bold'
                      : isDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600'
                  }`}
                >
                  {isDone ? '✓' : st.num}
                </span>
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Container */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-6 space-y-6">
        {/* STEP 1: Pre-Saved Collection Origin */}
        {currentStep === 1 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                STEP 1 OF 6 · TENANT COLLECTION ADDRESS
              </div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
                Where is the carrier collecting from?
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Select a pre-saved collection facility for {effectiveBrandName} or add a new verified origin warehouse.
              </p>
            </div>

            <div className="rounded-lg p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-black dark:text-white">
                <MapPin className="w-4 h-4 text-[#FF6A00]" />
                <span>Saved Collection Address:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedAddressId}
                  onChange={(e) => handleSelectSavedAddress(e.target.value)}
                  className="rounded-lg px-3 py-1.5 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white max-w-[320px]"
                >
                  {collectionAddresses.length === 0 ? (
                    <option value="">No saved origin yet — enter details below</option>
                  ) : (
                    collectionAddresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.label} — {addr.city}, {addr.countryCode} ({addr.postcode})
                        {addr.isDefault ? ' [Default]' : ''}
                      </option>
                    ))
                  )}
                </select>
                {onSaveCollectionAddress && (
                  <button
                    type="button"
                    onClick={() => setShowNewAddrForm((v) => !v)}
                    className="rounded-lg inline-flex items-center gap-1 px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-xs font-medium text-black dark:text-white hover:border-[#FF6A00] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FF6A00]" />
                    <span>Save Origin</span>
                  </button>
                )}
              </div>
            </div>

            {addressNotice && (
              <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/20 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
                {addressNotice}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Company / Facility Name</label>
                <input
                  type="text"
                  value={shipperCompany}
                  onChange={(e) => setShipperCompany(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-medium"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Collection Contact</label>
                <input
                  type="text"
                  value={shipperContact}
                  onChange={(e) => setShipperContact(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-sans text-zinc-500 mb-1">Street Address</label>
                <input
                  type="text"
                  value={shipperAddress}
                  onChange={(e) => setShipperAddress(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">City / Town</label>
                <input
                  type="text"
                  value={shipperCity}
                  onChange={(e) => setShipperCity(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-sans text-zinc-500 mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={shipperPostcode}
                    onChange={(e) => setShipperPostcode(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums font-bold"
                  />
                </div>
                <div>
                  <label className="block font-sans text-zinc-500 mb-1">Country (ISO)</label>
                  <select
                    value={shipperCountry}
                    onChange={(e) => setShipperCountry(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans"
                  >
                    <option value="GB">GB (United Kingdom)</option>
                    <option value="US">US (United States)</option>
                    <option value="DE">DE (Germany)</option>
                    <option value="FR">FR (France)</option>
                    <option value="IE">IE (Ireland)</option>
                    <option value="ZA">ZA (South Africa)</option>
                    <option value="ZW">ZW (Zimbabwe)</option>
                    <option value="KE">KE (Kenya)</option>
                    <option value="JP">JP (Japan)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={shipperPhone}
                  onChange={(e) => setShipperPhone(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Dispatch Email</label>
                <input
                  type="email"
                  value={shipperEmail}
                  onChange={(e) => setShipperEmail(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans"
                />
              </div>
            </div>

            {showNewAddrForm && onSaveCollectionAddress && (
              <div className="rounded-xl p-4 border border-[#FF6A00]/50 bg-orange-50/40 dark:bg-zinc-900 space-y-3 text-xs">
                <div className="font-semibold text-black dark:text-white">
                  Save current origin to tenant address book
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    placeholder="Address Label (e.g. Speyside Bottling Bond)"
                    className="rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
                  />
                  <label className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={newAddrDefault}
                      onChange={(e) => setNewAddrDefault(e.target.checked)}
                      className="accent-[#FF6A00]"
                    />
                    <span>Set as default collection address</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={savingAddress}
                    onClick={() => void handleSaveNewOrigin()}
                    className="rounded-lg px-4 py-1.5 bg-[#FF6A00] text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingAddress ? 'Saving…' : 'Save to Address Book'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewAddrForm(false)}
                    className="rounded-lg px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="rounded-lg px-6 py-2.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer flex items-center gap-2"
              >
                <span>Continue to Verified Destination</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Verified Destination (PO → Amazon FC OR Owned ASIN → WePrep Storage) */}
        {currentStep === 2 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                STEP 2 OF 6 · VERIFIED DESTINATION GUARDRAIL
              </div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
                Where is this shipment going?
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Shipments are strictly restricted to active Purchase Orders bound to Amazon UK Fulfilment Centres or your brand&apos;s own ASINs inbound to WePrep Storage Hub.
              </p>
            </div>

            {poManagedByMercenta && (
              <div className="rounded-lg p-3 border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
                <div>
                  <strong>Local Storage (WePrep Track):</strong> Mercenta manages Purchase Orders and final-mile Amazon FC deliveries on your behalf. Use this portal to send inventory directly to <strong>WePrep UK Storage Hub (Ipswich IP3 9SJ)</strong> using your verified brand ASINs.
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                disabled={!canShipToPo}
                onClick={() => setDestinationType('amazon_fc')}
                className={`rounded-xl p-4 border text-left transition-colors ${
                  !canShipToPo
                    ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30 opacity-50 cursor-not-allowed'
                    : destinationType === 'amazon_fc'
                      ? 'border-[#FF6A00] bg-orange-50 dark:bg-zinc-900/60 cursor-pointer'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] cursor-pointer'
                }`}
              >
                <div className="font-bold text-black dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#FF6A00]" />
                  <span>PO Fulfilment → Amazon UK FC</span>
                </div>
                <div className="text-zinc-500 text-[11px] mt-1">
                  {initialPo
                    ? poManagedByMercenta
                      ? `Managed by Mercenta for ${initialPo.poNumber} (WePrep Track).`
                      : `Locked to ${initialPo.poNumber} → ${initialFc.code} (${initialFc.postcode}).`
                    : 'Select an active Purchase Order above to unlock direct Amazon FC dispatch.'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDestinationType('weprep_storage')}
                className={`rounded-xl p-4 border text-left cursor-pointer transition-colors ${
                  destinationType === 'weprep_storage'
                    ? 'border-[#FF6A00] bg-orange-50 dark:bg-zinc-900/60'
                    : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]'
                }`}
              >
                <div className="font-bold text-black dark:text-white flex items-center gap-2">
                  <Warehouse className="w-4 h-4 text-[#FF6A00]" />
                  <span>WePrep Storage Inbound (Ipswich IP3 9SJ)</span>
                </div>
                <div className="text-zinc-500 text-[11px] mt-1">
                  Replenish local UK bonded/fulfilment storage using only your verified brand ASINs.
                </div>
              </button>
            </div>

            {destinationType === 'weprep_storage' && (
              <div className="rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 space-y-3 text-xs">
                <div className="font-bold text-black dark:text-white">
                  Verified Brand ASIN Selection (Required)
                </div>
                {availableAsins.length === 0 ? (
                  <div className="text-red-700 dark:text-red-400 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>No verified ASINs are registered to this brand tenant. Arbitrary shipments are blocked.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-sans text-zinc-500 mb-1">Owned Brand ASIN</label>
                      <select
                        value={selectedStorageAsin}
                        onChange={(e) => setSelectedStorageAsin(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 font-sans tabular-nums font-bold text-black dark:text-white"
                      >
                        {availableAsins.map((asin) => (
                          <option key={asin} value={asin}>
                            {asin} — Verified Tenant Inventory
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-sans text-zinc-500 mb-1">Inbound Quantity (Units)</label>
                      <input
                        type="number"
                        min={1}
                        value={storageUnits}
                        onChange={(e) => setStorageUnits(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 font-sans tabular-nums font-bold text-black dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block font-sans text-zinc-500 mb-1">Verified Destination Facility</label>
                <input
                  type="text"
                  readOnly
                  value={activeDestination.company}
                  className="w-full rounded-lg px-3 py-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-medium"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-sans text-zinc-500 mb-1">Street Address</label>
                <input
                  type="text"
                  readOnly
                  value={activeDestination.address}
                  className="w-full rounded-lg px-3 py-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">City</label>
                <input
                  type="text"
                  readOnly
                  value={activeDestination.city}
                  className="w-full rounded-lg px-3 py-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Postal Code (GB)</label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={activeDestination.postcode}
                    className="w-full rounded-lg px-3 py-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums font-bold"
                  />
                  <span className="absolute right-2.5 top-2 text-[10px] font-sans text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>Verified</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="rounded-lg px-4 py-2 border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!canProceedDestination}
                onClick={() => setCurrentStep(3)}
                className="rounded-lg px-6 py-2.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer flex items-center gap-2 disabled:opacity-40"
              >
                <span>Continue to Packaging &amp; Dimensions</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Packaging & Dimensions */}
        {currentStep === 3 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                STEP 3 OF 6 · PACKAGING &amp; PIECES
              </div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
                What are you shipping?
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Dimensions and gross weights are pre-calculated from your order units and can be adjusted before booking.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setPackageType('cartons')}
                className={`rounded-xl p-4 border text-left cursor-pointer transition-colors ${
                  packageType === 'cartons'
                    ? 'border-[#FF6A00] bg-orange-50 dark:bg-zinc-900/60'
                    : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]'
                }`}
              >
                <div className="font-bold text-black dark:text-white flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#FF6A00]" />
                  <span>Cases / Cartons (Your Own Packaging)</span>
                </div>
                <div className="text-zinc-500 text-[11px] mt-1">
                  Corrugated shipper cases with barcode labels.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPackageType('pallet')}
                className={`rounded-xl p-4 border text-left cursor-pointer transition-colors ${
                  packageType === 'pallet'
                    ? 'border-[#FF6A00] bg-orange-50 dark:bg-zinc-900/60'
                    : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]'
                }`}
              >
                <div className="font-bold text-black dark:text-white flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#FF6A00]" />
                  <span>Pallet / Skid (Over 70kg Consignment)</span>
                </div>
                <div className="text-zinc-500 text-[11px] mt-1">
                  Standard UK 1200x1000mm pallet wrapped for hub intake.
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Number of Cartons</label>
                <input
                  type="number"
                  min="1"
                  value={cartonCount}
                  onChange={(e) => setCartonCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Length (cm)</label>
                <input
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Width (cm)</label>
                <input
                  type="number"
                  value={widthCm}
                  onChange={(e) => setWidthCm(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Total Scale Gross Weight (kg)</label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums font-bold"
                />
              </div>
              <div>
                <div className="font-sans text-zinc-500">Volumetric Weight (LxWxH/5000)</div>
                <div className="font-sans font-bold text-black dark:text-white text-base mt-2 tabular-nums">
                  {volumetricWeightKg} kg
                </div>
              </div>
              <div>
                <div className="font-sans text-zinc-500">Billed Chargeable Weight</div>
                <div className="font-sans font-bold text-[#FF6A00] text-base mt-2 tabular-nums">
                  {serverCalc?.chargeableWeightKg ?? chargeableWeightKg} kg
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="rounded-lg px-4 py-2 border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="rounded-lg px-6 py-2.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer flex items-center gap-2"
              >
                <span>Continue to Customs &amp; Invoice</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Customs Declaration & Commercial Invoice */}
        {currentStep === 4 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                STEP 4 OF 6 · CUSTOMS DECLARATION &amp; COMMERCIAL INVOICE
              </div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
                Customs &amp; Paperless Trade (PLT)
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                {shipperCountry === 'GB'
                  ? 'Domestic UK lane — customs duty exempt (£0.00).'
                  : 'Cross-border UK import lane — HMRC duty & import VAT calculated automatically.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Reason for Shipment</label>
                <input
                  type="text"
                  value={exportReason}
                  onChange={(e) => setExportReason(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Harmonized Tariff (HS Code)</label>
                <input
                  type="text"
                  value={hsCode}
                  onChange={(e) => {
                    hsTouchedRef.current = true;
                    setHsCode(e.target.value);
                  }}
                  placeholder="10-digit UK Trade Tariff code (e.g. 2208.30.00)"
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums font-bold"
                />
                {catalogueHeroSkus.length > 0 ? (
                  <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                    Auto-resolved from the brand's onboarding product list. Confirm or edit.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Auto-suggested from the product title when available; always confirm.
                  </p>
                )}
              </div>
              <div className="md:col-span-2">
                <label className="block font-sans text-zinc-500 mb-1">Item Description on Commercial Invoice</label>
                <input
                  type="text"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Total Declared Value (&pound; GBP)</label>
                <input
                  type="number"
                  value={declaredValueGbp}
                  onChange={(e) => setDeclaredValueGbp(parseFloat(e.target.value) || 0)}
                  className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums font-bold"
                />
              </div>
              <div>
                <label className="block font-sans text-zinc-500 mb-1">Origin Jurisdiction</label>
                <input
                  type="text"
                  readOnly
                  value={`${shipperCountry} → United Kingdom (GB)`}
                  className="w-full rounded-lg px-3 py-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 font-sans"
                />
              </div>
            </div>

            <div className="rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 flex items-start gap-3">
              <input
                type="checkbox"
                id="plt-toggle"
                checked={paperlessTrade}
                onChange={(e) => setPaperlessTrade(e.target.checked)}
                className="accent-[#FF6A00] mt-0.5"
              />
              <label htmlFor="plt-toggle" className="text-xs text-black dark:text-white cursor-pointer">
                <span className="font-bold flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>Transmit Commercial Invoice via Mercenta Paperless Trade (PLT)</span>
                </span>
                <span className="block text-zinc-500 text-[11px] mt-0.5">
                  Transmits customs paperwork electronically to Mercenta Express Network clearance hubs.
                </span>
              </label>
            </div>

            <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="rounded-lg px-4 py-2 border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(5)}
                className="rounded-lg px-6 py-2.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer flex items-center gap-2"
              >
                <span>Continue to Service &amp; Dispatch</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Service Selection & Booking */}
        {currentStep === 5 && (
          <div className="space-y-5">
            <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                STEP 5 OF 6 · SERVICE SELECTION &amp; DISPATCH
              </div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
                Select Mercenta Express Network transit option
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                Review shipping costs, pickup date, and confirm to automatically generate your Waybill &amp; Amazon ASN pack.
              </p>
            </div>

            {bookingError && (
              <div className="rounded-lg p-3 border border-red-300 bg-red-50 text-red-900 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bookingError}</span>
              </div>
            )}

            {/* §CORRECTION (2026-12-12) — THE CARRIER FILTER IS RE-ALLOWED FOR BRANDS.
                §P9 rendered this for Mercenta staff only, because the rule of that time
                said a brand must never see a carrier. The owner has corrected it: a brand
                SHOULD see which carrier ships its goods, so the filter is shown to every
                viewer, brand included. The labels and states still come from the ONE
                owner (carrierPolicy.ts) and are never retyped here. */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">
                Carrier filter
              </div>
              <div className="flex flex-wrap gap-2">
                {CARRIER_FILTER_OPTIONS.map((c) => (
                  <span
                    key={c.id}
                    aria-disabled={c.disabled}
                    title={carrierPolicyFor(c.id)?.reason ?? ''}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                      c.disabled
                        ? 'border-zinc-200 dark:border-zinc-800 text-zinc-400 cursor-not-allowed'
                        : 'border-[#FF6A00] text-black dark:text-white'
                    }`}
                  >
                    {c.label}
                    <span className="text-zinc-500 font-normal">
                      {c.state === 'active' ? 'live' : c.state === 'pending' ? 'greyed — awaiting a key' : c.state}
                    </span>
                  </span>
                ))}
              </div>
              {DORMANT_CARRIER_IDS.length > 0 && (
                <p className="text-[11px] text-zinc-500 mt-2">
                  Dormant — code and card kept, not selectable:{' '}
                  {DORMANT_CARRIER_IDS.map((id) => carrierPolicyFor(id)?.label ?? id).join(', ')}.
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-black dark:text-white">Available Mercenta Express Network Services</span>
                {calcLoading && <span className="font-sans text-zinc-500">Recalculating rates…</span>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {serviceOptions.map((rate) => (
                  <button
                    key={rate.rateId}
                    type="button"
                    onClick={() => setSelectedRateId(rate.rateId)}
                    className={`rounded-xl p-4 border text-left cursor-pointer transition-colors ${
                      selectedRateId === rate.rateId
                        ? 'border-[#FF6A00] bg-orange-50 dark:bg-zinc-900'
                        : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-sans tabular-nums text-[10px] text-zinc-500 uppercase">
                        {rate.rateId} · Cutoff {rate.cutoffTime}
                      </span>
                      {rate.bestRate ? (
                        <span className="font-sans text-[10px] font-bold text-[#FF6A00] uppercase">Best Rate</span>
                      ) : selectedRateId === rate.rateId ? (
                        <Check className="w-4 h-4 text-[#FF6A00]" />
                      ) : null}
                    </div>
                    {/* §CORRECTION (2026-12-12) — the real carrier and the real service
                        name, as the owner corrected: a brand sees WHO ships its goods. */}
                    <div className="font-bold text-black dark:text-white text-xs mt-1">{rate.carrierName}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">{rate.serviceName}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Est. {rate.estimatedDeliveryDate} ({rate.transitDays}d transit)
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-3">
                      <span className="font-sans text-[10px] uppercase tracking-wide text-zinc-500">Freight Rate</span>
                      <span className="font-sans font-bold text-[#FF6A00] text-sm tabular-nums">
                        &pound;{rate.totalShippingGbp.toFixed(2)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3 text-xs">
              <div className="font-bold text-black dark:text-white">Collection &amp; Protection Options</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-sans text-zinc-500 mb-1">Scheduled Collection Date</label>
                  <input
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full rounded-lg px-3 py-2 bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-sans tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-sans text-zinc-500 mb-1">Billing Settlement</label>
                  <input
                    type="text"
                    readOnly
                    value="Billed to Brand Logistics Wallet (DDP)"
                    className="w-full rounded-lg px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-sans"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="gogreen"
                    checked={gogreenNeutral}
                    onChange={(e) => setGogreenNeutral(e.target.checked)}
                    className="accent-[#FF6A00]"
                  />
                  <label htmlFor="gogreen" className="text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    Include <strong>Mercenta GoGreen Plus Carbon Neutral Shipping</strong>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="insurance"
                    checked={extendedInsurance}
                    onChange={(e) => setExtendedInsurance(e.target.checked)}
                    className="accent-[#FF6A00]"
                  />
                  <label htmlFor="insurance" className="text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    Full Cargo Transit Protection (&pound;{(serverCalc?.costBreakdown.transitCoverGbp ?? 0).toFixed(2)})
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="rounded-lg px-4 py-2 border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void handleBookShipment()}
                disabled={isBooking || !canProceedDestination}
                className="rounded-lg px-8 py-3 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-2 disabled:opacity-40"
              >
                {isBooking ? (
                  <span>Generating Waybill &amp; ASN…</span>
                ) : (
                  <>
                    <span>Accept &amp; Book Shipment</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Confirmation & Printable Documents */}
        {currentStep === 6 && bookedResult && (
          <div className="space-y-6">
            <div className="rounded-xl p-5 border border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Shipment Successfully Booked with Mercenta Express Network</span>
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                Your consignment has been assigned an official Air Waybill and queued with{' '}
                {bookedResult.destinationType === 'amazon_fc'
                  ? 'Amazon UK Vendor Central as a validated Advance Shipment Notice (ASN).'
                  : 'WePrep UK Storage Hub (Ipswich IP3 9SJ) for inbound receiving.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-sans tabular-nums">
              <div className="rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
                <div className="text-[10px] text-zinc-500 uppercase">Mercenta Air Waybill (AWB)</div>
                <div className="text-base font-bold text-[#FF6A00] mt-1">{bookedResult.waybillNumber}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Live tracking enabled</div>
              </div>
              <div className="rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
                <div className="text-[10px] text-zinc-500 uppercase">ASN / Inbound Ref</div>
                <div className="text-base font-bold text-black dark:text-white mt-1">{bookedResult.asnDocumentRef}</div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">{bookedResult.poNumber}</div>
              </div>
              <div className="rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
                <div className="text-[10px] text-zinc-500 uppercase">Pickup Confirmation</div>
                <div className="text-base font-bold text-black dark:text-white mt-1">
                  {bookedResult.pickupConfirmationNumber || 'Confirmed'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  Collection: {bookedResult.pickupDate || pickupDate}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 bg-white dark:bg-[#0B0B0D] space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-black dark:text-white">
                  <Barcode className="w-4 h-4 text-[#FF6A00]" />
                  <span>Printable Dispatch &amp; Compliance Documents</span>
                </div>
                <span className="text-[11px] font-sans text-zinc-500">Print-ready HTML Packs</span>
              </div>

              <div className="rounded-xl p-5 border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 flex flex-col items-center justify-center space-y-2 text-center">
                <Barcode className="w-16 h-12 text-black dark:text-white" />
                <div className="font-sans tabular-nums text-sm font-bold text-black dark:text-white">
                  {bookedResult.waybillNumber}
                </div>
                <div className="text-xs text-zinc-500 max-w-md">
                  {bookedResult.origin.company} ({bookedResult.origin.postcode}) &rarr;{' '}
                  {bookedResult.destination.company} ({bookedResult.destination.postcode})
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={docDownloadBusy !== null}
                  onClick={() => void handleDownloadDoc('label')}
                  className="rounded-lg px-5 py-2.5 bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white dark:hover:text-white cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>{docDownloadBusy === 'label' ? 'Generating…' : 'Download Shipping Label'}</span>
                </button>

                <button
                  type="button"
                  disabled={docDownloadBusy !== null}
                  onClick={() => void handleDownloadDoc('invoice')}
                  className="rounded-lg px-5 py-2.5 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-black dark:text-white hover:border-[#FF6A00] cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" />
                  <span>{docDownloadBusy === 'invoice' ? 'Generating…' : 'Download Commercial Invoice'}</span>
                </button>

                <button
                  type="button"
                  disabled={docDownloadBusy !== null}
                  onClick={() => void handleDownloadDoc('asn')}
                  className="rounded-lg px-5 py-2.5 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-black dark:text-white hover:border-[#FF6A00] cursor-pointer flex items-center gap-2 disabled:opacity-50"
                >
                  <FileCheck className="w-4 h-4" />
                  <span>{docDownloadBusy === 'asn' ? 'Generating…' : 'Download Vendor Central ASN'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
