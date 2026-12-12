import { useState } from 'react';
import { Check, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  InlineStatus,
  PageHeader,
} from '@/next/components/ConsolePrimitives';
import { NoticeBanner, SectionCard } from '@/next/components/ConsoleCharts';
import {
  COMMERCIAL_MODELS,
  COMMERCIAL_MODEL_ORDER,
  checkCommercialModelSelection,
} from '@/config/commercialModel';
import { fulfillmentTrackLabel, FULFILLMENT_TRACK_HINTS } from '@/config/fulfillmentTrack';
import { MERCENTA_EORI, MERCENTA_VAT } from '@/config/customs';
import { APPROVED_CATEGORIES, type BrandProfile, type BrandRegion } from '@/types';
import { InfoPopover } from '@/components/shared/InfoPopover';
import { validateEan13 } from '@/lib/onboarding/ean13';
import { resolveHsCode } from '@/lib/onboarding/hsClassifier';
import { resolveOrigin } from '@/lib/onboarding/originEngine';
import { BUY_RESELL_EXPLAINER, BUY_RESELL_VS_COMMISSION } from '@/lib/onboarding/buyResellExplainer';
import { buildAmazonUkLoa } from '@/lib/onboarding/loa';
import {
  buildVaaSAgreementHtml,
  buildVaaSAgreementText,
  MONTHLY_AD_TIERS,
  type MonthlyAdBudgetTier,
} from '@/lib/onboarding/vaasAgreement';

export interface BankDirectoryOption {
  name: string;
  swift: string;
  accountFormat: string;
  routingLabel?: string;
  routingExample?: string;
}

export interface BrandOnboardingViewProps {
  profile: BrandProfile;
  banksForNation: BankDirectoryOption[];
  logisticsSlaAccepted: boolean;
  chargebackIndemnityAccepted: boolean;
  allGateDocsApproved: boolean;
  /**
   * §R8-M1 — the REAL save state of the onboarding answers, reported by the ONE
   * persistence owner (`saveBrandOnboardingDraft`). The surface must never claim a
   * save that did not happen.
   */
  draftStatus?: 'idle' | 'saving' | 'saved' | 'not-stored';
  onUpdateProfile: (patch: Partial<BrandProfile>) => void;
  onCompleteOnboarding: (opts: {
    poRulesAcknowledged: boolean;
    logisticsSla: boolean;
    chargebackIndemnity: boolean;
  }) => void;
  onNavigateSettings?: () => void;
}

const REGIONS: { value: BrandRegion; label: string }[] = [
  { value: 'north_america', label: 'North America (US / Canada)' },
  { value: 'europe', label: 'Europe (EU / Non-EU)' },
  { value: 'africa', label: 'Africa' },
];

const NATIONS_BY_REGION: Record<BrandRegion, string[]> = {
  north_america: ['United States', 'Canada'],
  europe: ['Germany', 'France', 'Italy', 'Netherlands', 'Spain', 'United Kingdom'],
  africa: ['Zimbabwe', 'South Africa', 'Kenya', 'Nigeria', 'Ghana', 'Ethiopia', 'Tanzania', 'Rwanda'],
};

const STEPS = [
  { id: 1, label: 'Brand Identity & Trademark' },
  { id: 2, label: 'Hero SKUs & Tariff' },
  { id: 3, label: 'Packaging & Palletisation' },
  { id: 4, label: 'Origin & Duty' },
  { id: 5, label: 'Certificates' },
  { id: 6, label: 'Model, Banking & Fulfilment' },
  { id: 7, label: 'Agreements & LOA' },
  { id: 8, label: 'Operational Rules & Launch' },
];

export function BrandOnboardingView({
  profile,
  banksForNation,
  logisticsSlaAccepted,
  chargebackIndemnityAccepted,
  allGateDocsApproved,
  draftStatus = 'idle',
  onUpdateProfile,
  onCompleteOnboarding,
  onNavigateSettings,
}: BrandOnboardingViewProps) {
  const [step, setStep] = useState(1);
  const [checks, setChecks] = useState({ exclusive: false, compliance: false, payment: false });
  const [legal, setLegal] = useState({
    logisticsSla: logisticsSlaAccepted,
    chargebackIndemnity: chargebackIndemnityAccepted,
  });
  const [guidanceAck, setGuidanceAck] = useState(false);
  // §MILESTONE A — Step 2 draft hero-SKU row (edited before committing to profile).
  const [skuDraft, setSkuDraft] = useState({ sku: '', productName: '', gtinEan13: '', hsCode: '' });
  const [skuError, setSkuError] = useState<string | null>(null);
  // §MILESTONE A — Step 7 LOA signature state.
  const [loaSignature, setLoaSignature] = useState('');
  const [loaSignedAt, setLoaSignedAt] = useState<string | null>(null);
  const [loaError, setLoaError] = useState<string | null>(null);
  // §W5 — Step 7 monthly Amazon Ads budget + trademark route (single signature).
  const [monthlyAdBudgetTier, setMonthlyAdBudgetTier] = useState<MonthlyAdBudgetTier>(
    (profile.monthlyAdBudgetTier as MonthlyAdBudgetTier) ?? 'launch_1000'
  );
  const [trademarkRoute, setTrademarkRoute] = useState<'have' | 'needs'>('needs');
  const [trademarkNumber, setTrademarkNumber] = useState('');
  const [trademarkJurisdiction, setTrademarkJurisdiction] = useState<'UKIPO' | 'USPTO' | 'EUIPO'>('UKIPO');
  const [vaaSdocPreview, setVaaSdocPreview] = useState<string | null>(null);

  if (profile.onboarded) {
    const gateCleared = allGateDocsApproved && logisticsSlaAccepted && chargebackIndemnityAccepted;
    return (
      <div className="space-y-6">
        <PageHeader
          title="Onboarding & Legal Summary"
          description={`${profile.businessName || 'Your brand'} onboarding submission is locked on record.`}
          actions={
            onNavigateSettings ? (
              <button
                type="button"
                onClick={onNavigateSettings}
                className="px-3.5 py-2 border border-zinc-300 bg-white text-[12px] font-medium text-zinc-900 hover:bg-zinc-50"
              >
                Request Profile / Bank Change in Settings
              </button>
            ) : undefined
          }
        />

        <NoticeBanner
          tone={gateCleared ? 'success' : 'warning'}
          title={gateCleared ? 'Compliance Gate Cleared' : 'Compliance Gate In Progress'}
          message={
            gateCleared
              ? 'All compliance documents approved, agreements signed, and distribution contract active.'
              : 'Onboarding is submitted; remaining compliance documents are under review.'
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SectionCard title="Brand Profile">
            <dl className="divide-y divide-zinc-200 text-[12px]">
              {[
                ['Business Name', profile.businessName],
                ['Category', profile.category],
                ['Region', profile.region?.replace(/_/g, ' ')],
                ['Nation', profile.nation],
                ['Tax ID', profile.taxId],
                ['Contact Email', profile.email],
                ['Phone', profile.phone],
              ].map(([k, v]) => (
                <div key={String(k)} className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="font-medium text-zinc-950 text-right">{v || '—'}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>

          <SectionCard title="Legal & Commercial Model">
            <dl className="divide-y divide-zinc-200 text-[12px]">
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Authorized Signatory</dt>
                <dd className="font-medium text-zinc-950">{profile.signatory || '—'}</dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Commercial Model</dt>
                <dd className="font-medium text-zinc-950">
                  {profile.commercialModel === 'commission_agent'
                    ? COMMERCIAL_MODELS.commission_agent.label
                    : profile.commercialModel === 'buy_resell'
                      ? COMMERCIAL_MODELS.buy_resell.label
                      : 'Not selected'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Logistics SLA (§4.1)</dt>
                <dd>
                  <InlineStatus
                    label={logisticsSlaAccepted ? 'Accepted' : 'Pending'}
                    tone={logisticsSlaAccepted ? 'success' : 'warning'}
                  />
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Chargeback Indemnity (§4.2)</dt>
                <dd>
                  <InlineStatus
                    label={chargebackIndemnityAccepted ? 'Accepted' : 'Pending'}
                    tone={chargebackIndemnityAccepted ? 'success' : 'warning'}
                  />
                </dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard title="Banking & Payouts">
            <dl className="divide-y divide-zinc-200 text-[12px]">
              {[
                ['SWIFT / BIC', profile.bic],
                ['IBAN / Account', profile.iban],
                ['Payout Currency', profile.payoutCurrency],
                ['Working Capital', profile.workingCapitalAnswer],
              ].map(([k, v]) => (
                <div key={String(k)} className="py-2 flex items-center justify-between gap-4">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="font-mono text-zinc-950">{v || '—'}</dd>
                </div>
              ))}
            </dl>
          </SectionCard>

          <SectionCard title="Fulfillment Track">
            <dl className="divide-y divide-zinc-200 text-[12px]">
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Assigned Track</dt>
                <dd className="font-medium text-zinc-950">
                  {fulfillmentTrackLabel(profile.fulfillmentTrack)}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">Compliance Gate</dt>
                <dd className="font-medium text-zinc-950 capitalize">
                  {profile.complianceGateStatus.replace(/_/g, ' ')}
                </dd>
              </div>
            </dl>
          </SectionCard>
        </div>
      </div>
    );
  }

  const recommendedTrack =
    profile.workingCapitalAnswer === 'yes' ? 'direct_fulfillment' : 'financed';
  const banks = banksForNation;

  const canNext =
    (step === 1 &&
      Boolean(
        profile.businessName &&
          profile.region &&
          profile.nation &&
          profile.taxId &&
          profile.email &&
          profile.category
      )) ||
    (step === 2 && Boolean(profile.heroSkus && profile.heroSkus.length > 0)) ||
    (step === 3 && Boolean(profile.packaging && profile.packaging.moqUnits)) ||
    (step === 4 && Boolean(profile.origin && profile.origin.country)) ||
    (step === 5 && true) || // certificates are conditional — never block to save
    (step === 6 &&
      Boolean(
        profile.signatory &&
          checks.exclusive &&
          checks.compliance &&
          checks.payment &&
          checkCommercialModelSelection(profile.commercialModel).ok &&
          profile.bic &&
          profile.iban &&
          profile.workingCapitalAnswer &&
          profile.fulfillmentTrack !== 'unassigned'
      )) ||
    (step === 7 && legal.logisticsSla && legal.chargebackIndemnity && Boolean(loaSignedAt)) ||
    (step === 8 && guidanceAck);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Brand Onboarding & Legal"
        description="Complete all eight onboarding steps to establish your distribution agreement, commercial model, banking details, and fulfillment track."
      />

      <div className="grid grid-cols-2 sm:grid-cols-8 gap-2">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              if (s.id <= step) setStep(s.id);
            }}
            className={`px-3 py-2 border text-left text-[12px] ${
              step === s.id
                ? 'border-zinc-950 bg-zinc-950 text-white font-medium'
                : step > s.id
                  ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                  : 'border-zinc-200 bg-white text-zinc-500'
            }`}
          >
            <div className="font-mono text-[11px] flex items-center justify-between">
              <span>Step {s.id}</span>
              {step > s.id && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
            </div>
            <div className="truncate mt-0.5">{s.label}</div>
          </button>
        ))}
      </div>

      <SectionCard title={`Step ${step}: ${STEPS[step - 1].label}`}>
        <div className="space-y-4 text-[12px] max-w-2xl">
          {step === 1 && (
            <>
              <label className="block space-y-1">
                <span className="text-zinc-600">Business Name</span>
                <input
                  value={profile.businessName}
                  onChange={(e) => onUpdateProfile({ businessName: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 bg-white text-zinc-950"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-zinc-600 font-medium">Trademark Ownership</span>
                  <InfoPopover
                    heading="Why we ask"
                    text="A UKIPO Registered or Pending trademark unlocks Amazon Brand Registry, which unlocks your Amazon Brand Storefront and A+ Content. Brands without a trademark can still supply Vendor Central 1P wholesale listings using GS1 EAN-13 barcodes until the mark is filed."
                    footnote="Optional — never blocks onboarding"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['registered', 'Registered'],
                      ['pending', 'Pending UKIPO'],
                      ['not_registered', 'Not yet registered'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onUpdateProfile({ trademark: { ...profile.trademark, status: value } })}
                      className={`px-2.5 py-1.5 border text-left ${
                        profile.trademark?.status === value
                          ? 'border-[#FF6A00] bg-orange-50 text-zinc-950 font-medium'
                          : 'border-zinc-200 bg-white text-zinc-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {profile.trademark?.status === 'registered' || profile.trademark?.status === 'pending' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-zinc-600">Trademark Registration Number</span>
                      <input
                        value={profile.trademark?.regNumber ?? ''}
                        onChange={(e) =>
                          onUpdateProfile({
                            trademark: { ...profile.trademark!, regNumber: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950 font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-zinc-600">Registering Office</span>
                      <select
                        value={profile.trademark?.office ?? 'UKIPO'}
                        onChange={(e) =>
                          onUpdateProfile({
                            trademark: {
                              ...profile.trademark!,
                              office: e.target.value as 'UKIPO' | 'EUIPO' | 'USPTO' | 'WIPO' | 'other',
                            },
                          })
                        }
                        className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                      >
                        <option value="UKIPO">UKIPO</option>
                        <option value="EUIPO">EUIPO</option>
                        <option value="USPTO">USPTO</option>
                        <option value="WIPO">WIPO</option>
                        <option value="other">Other</option>
                      </select>
                    </label>
                  </div>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <span className="text-zinc-600 block">Approved Category</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {APPROVED_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => onUpdateProfile({ category: cat })}
                      className={`px-2.5 py-1.5 border text-left ${
                        profile.category === cat
                          ? 'border-[#FF6A00] bg-orange-50 text-zinc-950 font-medium'
                          : 'border-zinc-200 bg-white text-zinc-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-zinc-500">
                  <span className="text-[11px]">One of the ten Amazon UK Vendor Central categories Mercenta operates in.</span>
                  <InfoPopover
                    heading="Why the category matters"
                    text="Mercenta may only onboard brands in the ten approved Amazon UK Vendor Central categories. The category selects the default HS tariff code and the compliance documents your products need."
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-zinc-600">Region</span>
                  <select
                    value={profile.region}
                    onChange={(e) =>
                      onUpdateProfile({ region: e.target.value as BrandRegion, nation: '' })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  >
                    {REGIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Country / Nation</span>
                  <select
                    value={profile.nation}
                    onChange={(e) => onUpdateProfile({ nation: e.target.value })}
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  >
                    <option value="">Select nation…</option>
                    {(NATIONS_BY_REGION[profile.region] ?? []).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Tax ID / VAT / EIN</span>
                  <input
                    value={profile.taxId}
                    onChange={(e) => onUpdateProfile({ taxId: e.target.value })}
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Contact Email</span>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => onUpdateProfile({ email: e.target.value })}
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-600 font-medium">Hero SKUs — GS1 EAN-13 &amp; HS Code</span>
                <InfoPopover
                  heading="GS1 EAN-13 + HS code"
                  text="Each hero SKU needs a valid GS1 EAN-13 barcode (13 digits with a matching check digit). The 10-digit UK Trade Tariff HS code is auto-resolved from the product description and category — you can override it."
                  footnote="HS codes feed your customs invoices and Amazon ASNs"
                />
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    value={skuDraft.sku}
                    onChange={(e) => setSkuDraft({ ...skuDraft, sku: e.target.value })}
                    placeholder="SKU code"
                    className="px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                  <input
                    value={skuDraft.productName}
                    onChange={(e) => setSkuDraft({ ...skuDraft, productName: e.target.value })}
                    placeholder="Product name"
                    className="px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                  <input
                    value={skuDraft.gtinEan13}
                    onChange={(e) => {
                      const gtin = e.target.value;
                      setSkuDraft({ ...skuDraft, gtinEan13: gtin });
                      const check = validateEan13(gtin);
                      if (check.ok) {
                        setSkuError(null);
                        const hs = resolveHsCode(skuDraft.productName || gtin, profile.category);
                        if (hs.ok && !skuDraft.hsCode) {
                          setSkuDraft((d) => ({ ...d, hsCode: hs.code }));
                        }
                      } else if (gtin) {
                        setSkuError(check.error ?? null);
                      } else {
                        setSkuError(null);
                      }
                    }}
                    placeholder="GS1 EAN-13 (13 digits)"
                    className="px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950 font-mono"
                  />
                  <input
                    value={skuDraft.hsCode}
                    onChange={(e) => setSkuDraft({ ...skuDraft, hsCode: e.target.value })}
                    placeholder="10-digit HS code (auto)"
                    className="px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950 font-mono"
                  />
                </div>
                {skuError && <div className="text-[11px] text-red-600">{skuError}</div>}
                <button
                  type="button"
                  disabled={!skuDraft.sku || !validateEan13(skuDraft.gtinEan13).ok}
                  onClick={() => {
                    const hs = resolveHsCode(skuDraft.productName || skuDraft.sku, profile.category);
                    const next = [...(profile.heroSkus ?? [])];
                    next.push({
                      sku: skuDraft.sku.trim(),
                      productName: skuDraft.productName.trim(),
                      gtinEan13: skuDraft.gtinEan13.trim(),
                      hsCode: skuDraft.hsCode.trim() || (hs.ok ? hs.code : ''),
                    });
                    onUpdateProfile({ heroSkus: next });
                    setSkuDraft({ sku: '', productName: '', gtinEan13: '', hsCode: '' });
                    setSkuError(null);
                  }}
                  className="px-3.5 py-1.5 border border-zinc-300 bg-white text-zinc-700 disabled:opacity-40"
                >
                  Add hero SKU
                </button>
              </div>

              {(profile.heroSkus ?? []).length > 0 && (
                <div className="border border-zinc-200 divide-y divide-zinc-200">
                  {(profile.heroSkus ?? []).map((s, i) => (
                    <div key={`${s.sku}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-zinc-950 truncate">{s.productName || s.sku}</div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          EAN-13 {s.gtinEan13} · HS {s.hsCode || 'pending'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProfile({
                            heroSkus: (profile.heroSkus ?? []).filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-[11px] text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}


          {step === 3 && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-600 font-medium">MOQ, Case Pack &amp; UK Palletisation</span>
                <InfoPopover
                  heading="Why we ask"
                  text="Amazon UK Vendor Central orders are built from case packs. MOQ, carton dimensions/weight and the Ti × Hi pallet pattern (on a standard 120 × 100 cm UK pallet) let Mercenta quote Mercenta freight and build your ASN carton labels correctly."
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-zinc-600">MOQ (units)</span>
                  <input
                    type="number"
                    value={profile.packaging?.moqUnits ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: { ...profile.packaging, moqUnits: Number(e.target.value) || undefined },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Case pack qty</span>
                  <input
                    type="number"
                    value={profile.packaging?.casePackQty ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: { ...profile.packaging, casePackQty: Number(e.target.value) || undefined },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Carton weight (kg)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={profile.packaging?.cartonWeightKg ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: { ...profile.packaging, cartonWeightKg: Number(e.target.value) || undefined },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Lead time (weeks)</span>
                  <input
                    type="number"
                    value={profile.packaging?.leadTimeWeeks ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: { ...profile.packaging, leadTimeWeeks: Number(e.target.value) || undefined },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
              </div>

              <div className="border border-zinc-200 bg-zinc-50 p-3 text-zinc-600">
                Pallet pattern (Ti × Hi) on a standard 120 × 100 cm UK pallet — cartons per layer × layers.
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-zinc-600">Ti (cartons per layer)</span>
                  <input
                    type="number"
                    value={profile.packaging?.palletTi ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: { ...profile.packaging, palletTi: Number(e.target.value) || undefined },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Hi (layers)</span>
                  <input
                    type="number"
                    value={profile.packaging?.palletHi ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: { ...profile.packaging, palletHi: Number(e.target.value) || undefined },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Carton L (cm)</span>
                  <input
                    type="number"
                    value={profile.packaging?.cartonDimsCm?.length ?? ''}
                    onChange={(e) =>
                      onUpdateProfile({
                        packaging: {
                          ...profile.packaging,
                          cartonDimsCm: { ...profile.packaging?.cartonDimsCm, length: Number(e.target.value) || 0 },
                        },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-600">Carton W × H (cm)</span>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      value={profile.packaging?.cartonDimsCm?.width ?? ''}
                      onChange={(e) =>
                        onUpdateProfile({
                          packaging: {
                            ...profile.packaging,
                            cartonDimsCm: { ...profile.packaging?.cartonDimsCm, width: Number(e.target.value) || 0 },
                          },
                        })
                      }
                      className="w-full px-2 py-2 border border-zinc-300 bg-white text-zinc-950"
                    />
                    <input
                      type="number"
                      value={profile.packaging?.cartonDimsCm?.height ?? ''}
                      onChange={(e) =>
                        onUpdateProfile({
                          packaging: {
                            ...profile.packaging,
                            cartonDimsCm: { ...profile.packaging?.cartonDimsCm, height: Number(e.target.value) || 0 },
                          },
                        })
                      }
                      className="w-full px-2 py-2 border border-zinc-300 bg-white text-zinc-950"
                    />
                  </div>
                </label>
              </div>
            </>
          )}


          {step === 4 && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-600 font-medium">Worldwide Country of Origin &amp; UK Preferential Duty</span>
                <InfoPopover
                  heading="Why we ask"
                  text="The origin country decides which UK trade agreement applies (UK–EU TCA, CPTPP, EFTA, UK EPAs, UK DCTS, or MFN). The correct origin statement goes on your customs invoices and Amazon ASNs."
                />
              </div>
              <label className="space-y-1">
                <span className="text-zinc-600">Country of Origin</span>
                <select
                  value={profile.origin?.country ?? ''}
                  onChange={(e) => {
                    const country = e.target.value;
                    const resolved = resolveOrigin(country);
                    onUpdateProfile({ origin: { ...resolved } });
                  }}
                  className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                >
                  <option value="">Select origin country…</option>
                  {[...new Set([...(NATIONS_BY_REGION[profile.region] ?? []), 'United States', 'Canada', 'Germany', 'France', 'Italy', 'Netherlands', 'Spain', 'Zimbabwe', 'South Africa', 'Kenya', 'Ghana', 'China', 'Japan', 'Australia', 'India', 'Brazil', 'Turkey', 'Switzerland', 'Mexico', 'Vietnam', 'Morocco', 'Egypt'])].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              {profile.origin?.country ? (
                <div className="border border-zinc-200 bg-zinc-50 p-3">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Resolved regime</div>
                  <div className="font-medium text-zinc-950 mt-0.5">{profile.origin.statement}</div>
                  <div className={`mt-1 text-[12px] ${profile.origin.preferential ? 'text-emerald-700' : 'text-zinc-500'}`}>
                    {profile.origin.preferential ? 'Preferential rate applies' : 'Non-preferential (MFN — UK Global Tariff)'}
                  </div>
                </div>
              ) : null}
              <div className="border border-zinc-200 bg-zinc-50 p-3 text-zinc-600">
                Mercenta clears UK customs (HMRC CDS) and accounts for postponed import VAT under EORI {MERCENTA_EORI} · VAT {MERCENTA_VAT}.
              </div>
            </>
          )}


          {step === 5 && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-600 font-medium">Product Certificates (producer responsibility)</span>
                <InfoPopover
                  heading="Conditional, never a blocker"
                  text="Certificates are requested per category (e.g. HACCP/BRCGS for Grocery, UKCA/CE DoC, SDS, RoHS/UN38.3, EN71, distillery GI/ABV). Mercenta holds the UK AWRS umbrella. You can save a draft anytime — live POs are gated until required documents are verified."
                  footnote="Saving never blocks — only live POs are gated"
                />
              </div>
              <div className="space-y-2">
                {[
                  'product_liability',
                  'ukca_ce_doc',
                  'sds_16_section',
                  'haccp_brcgs',
                  'cpsr_pif',
                  'rohs_un38_3',
                  'en71',
                  'distillery_gi_abv',
                ].map((id) => {
                  const selected = (profile.certificates ?? []).includes(id);
                  return (
                    <label key={id} className="flex items-center gap-2 text-zinc-800">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => {
                          const next = new Set(profile.certificates ?? []);
                          if (e.target.checked) next.add(id);
                          else next.delete(id);
                          onUpdateProfile({ certificates: [...next] });
                        }}
                      />
                      <span className="capitalize">{id.replace(/_/g, ' ')}</span>
                    </label>
                  );
                })}
              </div>
              <div className="border border-zinc-200 bg-zinc-50 p-3 text-zinc-600">
                {/* §R8-M1 (2026-12-12) — THIS MESSAGE MUST MATCH REALITY. It used to read
                    "Draft saved" while NOTHING saved the answers (only the signed agreements
                    were recorded). It now reports the REAL state returned by the ONE
                    persistence owner (`src/data/api.ts → saveBrandOnboardingDraft`): the
                    answers are written onto the brand's canonical onboarding record. */}
                {draftStatus === 'saved' ? (
                  <>
                    Your answers are <strong>saved</strong> to your onboarding record, so they
                    survive a reload. Your signed agreements are recorded too.
                  </>
                ) : draftStatus === 'saving' ? (
                  <>Saving your answers…</>
                ) : (
                  <>
                    Draft held for this session — the onboarding answers are{' '}
                    <strong>not stored</strong> yet, so they will not survive a reload. Your
                    signed agreements <strong>are</strong> recorded.
                  </>
                )}{' '}
                Live POs are gated until the required documents are verified.
              </div>
            </>
          )}


          {step === 6 && (
            <>
              <label className="block space-y-1">
                <span className="text-zinc-600">Authorized Signatory Name</span>
                <input
                  value={profile.signatory}
                  onChange={(e) => onUpdateProfile({ signatory: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 bg-white text-zinc-950"
                />
              </label>
              <div className="space-y-2">
                {(
                  [
                    ['exclusive', 'I confirm Mercenta acts as Exclusive UK Importer of Record'],
                    ['compliance', 'I agree to comply with UK HMRC customs and UKCA requirements'],
                    ['payment', 'I accept the negotiated Ex-Works wholesale payout terms'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-zinc-800">
                    <input
                      type="checkbox"
                      checked={checks[key]}
                      onChange={(e) => setChecks({ ...checks, [key]: e.target.checked })}
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="pt-2 border-t border-zinc-200 space-y-2">
                <div className="font-semibold text-zinc-950">Commercial Relationship with Mercenta</div>
                {COMMERCIAL_MODEL_ORDER.map((id) => {
                  const def = COMMERCIAL_MODELS[id];
                  const selected = profile.commercialModel === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateProfile({ commercialModel: id })}
                      className={`w-full text-left p-3 border ${
                        selected
                          ? 'border-[#FF6A00] bg-orange-50'
                          : 'border-zinc-200 bg-white hover:bg-zinc-50'
                      }`}
                    >
                      <div className="font-medium text-zinc-950">{def.label}</div>
                      <div className="text-zinc-600 mt-0.5">{def.summary}</div>
                    </button>
                  );
                })}
              </div>
              <div className="pt-3 border-t border-zinc-200">
                <div className="font-semibold text-zinc-950">{BUY_RESELL_EXPLAINER.headline}</div>
                <p className="text-zinc-600 mt-1">{BUY_RESELL_EXPLAINER.intro}</p>
                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {BUY_RESELL_VS_COMMISSION.map((card) => (
                    <div key={card.id} className="border border-zinc-200 p-3">
                      <div className={`font-medium ${card.accent}`}>{card.title}</div>
                      <ul className="mt-1.5 space-y-1">
                        {card.bullets.map((b) => (
                          <li key={b} className="text-[12px] text-zinc-600 flex gap-1.5">
                            <span className="text-[#FF6A00]">·</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-zinc-500 mt-2">{BUY_RESELL_EXPLAINER.note}</p>
              </div>

            </>
          )}

          {step === 6 && (
            <>
              <label className="block space-y-1">
                <span className="text-zinc-600">Select Bank</span>
                <select
                  value={profile.bic}
                  onChange={(e) => onUpdateProfile({ bic: e.target.value })}
                  className="w-full px-2.5 py-2 border border-zinc-300 bg-white text-zinc-950"
                >
                  <option value="">Select bank…</option>
                  {banks.map((b) => (
                    <option key={b.swift} value={b.swift}>
                      {b.name} ({b.swift})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-zinc-600">IBAN / Account Number</span>
                <input
                  value={profile.iban}
                  onChange={(e) => onUpdateProfile({ iban: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 bg-white font-mono text-zinc-950"
                />
              </label>
              <div className="space-y-1">
                <span className="text-zinc-600 block">
                  Can your business fund 30–90 days of stock before Mercenta payment lands?
                </span>
                <div className="flex gap-2">
                  {(['yes', 'partially', 'no'] as const).map((ans) => (
                    <button
                      key={ans}
                      type="button"
                      onClick={() => onUpdateProfile({ workingCapitalAnswer: ans })}
                      className={`px-3 py-1.5 border capitalize ${
                        profile.workingCapitalAnswer === ans
                          ? 'border-[#FF6A00] bg-orange-50 font-medium text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-700'
                      }`}
                    >
                      {ans}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 6 && (
            <div className="space-y-3">
              <NoticeBanner
                tone="info"
                message={`Recommended model based on your profile: ${fulfillmentTrackLabel(recommendedTrack)}`}
              />
              {(['direct_fulfillment', 'financed'] as const).map((track) => (
                <button
                  key={track}
                  type="button"
                  onClick={() => onUpdateProfile({ fulfillmentTrack: track })}
                  className={`w-full text-left p-4 border cursor-pointer transition-colors ${
                    profile.fulfillmentTrack === track
                      ? 'border-[#FF6A00] bg-orange-50'
                      : 'border-zinc-200 bg-white hover:bg-zinc-50'
                  }`}
                >
                  <div className="font-semibold text-zinc-950">{fulfillmentTrackLabel(track)}</div>
                  <div className="text-zinc-600 mt-1">{FULFILLMENT_TRACK_HINTS[track]}</div>
                  <div className="text-[11px] font-mono text-zinc-500 mt-2">
                    {track === 'direct_fulfillment'
                      ? 'PO Decisions: Managed by Brand · Shipping: Mercenta Express Network direct to Amazon UK FC'
                      : 'PO Decisions: Managed by Mercenta · Inbound Shipping: Brand sends stock to WePrep Ipswich Hub'}
                  </div>
                </button>
              ))}
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <div className="space-y-3">
                <label className="flex items-start gap-2 text-zinc-800">
                  <input
                    type="checkbox"
                    checked={legal.logisticsSla}
                    onChange={(e) => setLegal({ ...legal, logisticsSla: e.target.checked })}
                  />
                  <span>Accept Schedule 4.1 Logistics SLAs</span>
                </label>
                <label className="flex items-start gap-2 text-zinc-800">
                  <input
                    type="checkbox"
                    checked={legal.chargebackIndemnity}
                    onChange={(e) =>
                      setLegal({ ...legal, chargebackIndemnity: e.target.checked })
                    }
                  />
                  <span>Accept Schedule 4.2 Chargeback &amp; Shortage Indemnity</span>
                </label>
              </div>

              <div className="pt-3 border-t border-zinc-200">
                <div className="font-semibold text-zinc-950">Frictionless Brand Protection &amp; Trademark Routing</div>
                <p className="text-zinc-600 mt-1 text-sm">
                  Amazon UK Storefront, A+ Content and 1P Retail Channel operations are core launch
                  infrastructure. UK trademark filing is seamlessly included when needed.
                </p>
                <div className="mt-2 space-y-2 text-sm">
                  <label className="flex items-start gap-2">
                    <input type="radio" checked={trademarkRoute === 'have'} onChange={() => setTrademarkRoute('have')} />
                    <span>Option A: We already have a registered or pending UK, US, or EU trademark</span>
                  </label>
                  <label className="flex items-start gap-2">
                    <input type="radio" checked={trademarkRoute === 'needs'} onChange={() => setTrademarkRoute('needs')} />
                    <span>Option B: We don&rsquo;t have one yet &mdash; Mercenta Partners will file our UK trademark (included at no extra cost)</span>
                  </label>
                  {trademarkRoute === 'have' && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <label className="block space-y-1">
                        <span className="text-zinc-600 text-xs">Trademark number</span>
                        <input value={trademarkNumber} onChange={(e) => setTrademarkNumber(e.target.value)} placeholder="e.g. UK00003612345" className="w-full px-2 py-1.5 border border-zinc-300 bg-white text-zinc-950 font-mono text-sm" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-zinc-600 text-xs">Jurisdiction</span>
                        <select value={trademarkJurisdiction} onChange={(e) => setTrademarkJurisdiction(e.target.value as 'UKIPO' | 'USPTO' | 'EUIPO')} className="w-full px-2 py-1.5 border border-zinc-300 bg-white text-zinc-950 text-sm">
                          <option value="UKIPO">UKIPO</option>
                          <option value="USPTO">USPTO</option>
                          <option value="EUIPO">EUIPO</option>
                        </select>
                      </label>
                    </div>
                  )}
                  {trademarkRoute === 'needs' && (
                    <p className="text-xs text-zinc-500 pt-1">
                      We will auto-pull your brand word mark, uploaded logo and mapped Nice Class into the UKIPO filing sheet.
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-200">
                <div className="font-semibold text-zinc-950">Dedicated Monthly Amazon Ads Media Budget</div>
                <p className="text-zinc-600 mt-1 text-sm">
                  Mercenta deploys and optimises this ad spend via our Amazon Ads API / Ads Manager to drive
                  ranking and repeat 1P Purchase Orders.
                </p>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(Object.entries(MONTHLY_AD_TIERS) as Array<[MonthlyAdBudgetTier, { label: string; amountLabel: string }]>).map(([tier, info]) => (
                    <label key={tier} className={`border p-3 cursor-pointer text-sm ${monthlyAdBudgetTier === tier ? 'border-[#FF6A00] bg-orange-50' : 'border-zinc-200'}`}>
                      <input type="radio" className="sr-only" checked={monthlyAdBudgetTier === tier} onChange={() => setMonthlyAdBudgetTier(tier)} />
                      <div className="font-semibold text-zinc-950">{info.amountLabel}</div>
                      <div className="text-zinc-500 text-xs">{info.label}</div>
                    </label>
                  ))}
                </div>
              </div>

              {vaaSdocPreview && (
                <div className="pt-3 border-t border-zinc-200">
                  <div className="font-semibold text-zinc-950">Mercenta Partners VaaS &amp; Onboarding Agreement</div>
                  <div className="mt-2 border border-zinc-200 bg-zinc-50 p-4 text-xs leading-relaxed whitespace-pre-wrap text-zinc-700">{vaaSdocPreview}</div>
                  <p className="text-[11px] text-zinc-500 mt-1">Signed in the same step as the Amazon LOA (single signature).</p>
                </div>
              )}

              <div className="pt-3 border-t border-zinc-200">
                <div className="font-semibold text-zinc-950">Amazon UK Letter of Authorisation (LOA)</div>
                <p className="text-zinc-600 mt-1">
                  Type your name to e-sign the formal A4 Amazon UK LOA addressed to Amazon EU S.à r.l. with
                  Mercenta as UK Vendor of Record &amp; Importer of Record. A SHA-256 digest stamps the signed letter.
                </p>
                <div className="mt-3 space-y-3">
                  <label className="block space-y-1">
                    <span className="text-zinc-600">Signatory signature (typed name)</span>
                    <input
                      value={loaSignature}
                      onChange={(e) => setLoaSignature(e.target.value)}
                      placeholder="Full name as it appears on the agreement"
                      className="w-full px-3 py-2 border border-zinc-300 bg-white text-zinc-950 font-mono"
                    />
                  </label>
                  {loaError && <div className="text-[11px] text-red-600">{loaError}</div>}
                  {loaSignedAt ? (
                    <div className="border border-emerald-200 bg-emerald-50 p-3">
                      <div className="font-medium text-emerald-900">LOA executed {loaSignedAt}</div>
                      <div className="font-mono text-[11px] text-emerald-700 mt-1">
                        SHA-256: {profile.loaDigest ?? '—'}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!loaSignature.trim() || !profile.heroSkus?.length}
                      onClick={async () => {
                        setLoaError(null);
                        const name = loaSignature.trim();
                        if (!name) {
                          setLoaError('Enter your name to sign the LOA.');
                          return;
                        }
                        const skus = (profile.heroSkus ?? []).map((s) => ({
                          name: s.productName || s.sku,
                          ean13: s.gtinEan13,
                        }));
                        try {
                          const doc = await buildAmazonUkLoa({
                            brandName: profile.businessName,
                            brandLegalEntity: profile.businessName,
                            brandAddress: `${profile.nation}`,
                            brandCountry: profile.nation,
                            brandCompanyNumber: profile.taxId || undefined,
                            brandEmail: profile.email || undefined,
                            trademarkWordMark: profile.businessName,
                            trademarkNumber: trademarkRoute === 'have' ? trademarkNumber.trim() || undefined : undefined,
                            trademarkJurisdiction: trademarkRoute === 'have' ? trademarkJurisdiction : undefined,
                            trademarkPending: trademarkRoute === 'needs',
                            signatoryName: name,
                            dateIso: new Date().toISOString().slice(0, 10),
                            skus,
                          });
                          onUpdateProfile({ loaDigest: doc.sha256, monthlyAdBudgetTier });
                          setVaaSdocPreview(
                            buildVaaSAgreementText({
                              brandLegalEntity: profile.businessName,
                              brandName: profile.businessName,
                              brandAddress: `${profile.nation}`,
                              signatoryName: name,
                              dateIso: new Date().toISOString().slice(0, 10),
                              monthlyAdBudgetTier,
                              enrolledCategories: profile.category ? [profile.category] : [],
                            })
                          );
                          setLoaSignedAt(new Date().toISOString());
                        } catch {
                          setLoaError('Could not generate the LOA digest — try again.');
                        }
                      }}
                      className="px-4 py-1.5 bg-[#FF6A00] text-white font-medium hover:bg-[#E55F00] disabled:opacity-40"
                    >
                      Sign Amazon UK LOA
                    </button>
                  )}
                  {!profile.heroSkus?.length && (
                    <div className="text-[11px] text-zinc-500">
                      Add at least one hero SKU in Step 2 before signing the LOA.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-3">
              <div className="border border-zinc-200 bg-zinc-50 p-3 text-zinc-700">
                Purchase orders must be acknowledged within 24 hours on Mercenta. Unconfirmed POs
                risk automated channel deductions.
              </div>
              <label className="flex items-center gap-2 font-medium text-zinc-950">
                <input
                  type="checkbox"
                  checked={guidanceAck}
                  onChange={(e) => setGuidanceAck(e.target.checked)}
                />
                <ShieldCheck className="w-4 h-4 text-[#FF6A00]" aria-hidden="true" />
                I acknowledge MOQ, packaging, and PO acknowledgement rules
              </label>

              <div className="pt-3 border-t border-zinc-200">
                <div className="font-semibold text-zinc-950">Printable Launch Pack</div>
                <div className="mt-2 border border-zinc-200 divide-y divide-zinc-200 print:border-zinc-300">
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-zinc-700">24h PO acknowledgement SLA</span>
                    <span className="font-mono text-[11px] text-zinc-500">Confirmed</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-zinc-700">GS1 EAN-13 barcodes ({profile.heroSkus?.length ?? 0})</span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {(profile.heroSkus ?? []).map((s) => s.gtinEan13).join(', ') || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-zinc-700">HS tariff codes</span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {(profile.heroSkus ?? []).map((s) => s.hsCode).join(', ') || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-zinc-700">Origin statement</span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {profile.origin?.statement ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-zinc-700">Mercenta EORI / VAT</span>
                    <span className="font-mono text-[11px] text-zinc-500">{MERCENTA_EORI} / {MERCENTA_VAT}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-zinc-700">LOA digest</span>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {profile.loaDigest ? `${profile.loaDigest.slice(0, 16)}…` : 'Not signed'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="mt-3 px-4 py-1.5 border border-zinc-300 bg-white text-zinc-700 hover:border-[#FF6A00]"
                >
                  Print / PDF launch pack
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-zinc-200 flex items-center justify-between">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="px-3.5 py-1.5 border border-zinc-300 bg-white text-zinc-700 disabled:opacity-40"
            >
              Previous
            </button>
            {step < 8 ? (
              <button
                type="button"
                disabled={!canNext}
                onClick={() => setStep((s) => Math.min(8, s + 1))}
                className="px-4 py-1.5 bg-[#FF6A00] text-white font-medium hover:bg-[#E55F00] disabled:opacity-40"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={!canNext}
                onClick={() =>
                  onCompleteOnboarding({
                    poRulesAcknowledged: guidanceAck,
                    logisticsSla: legal.logisticsSla,
                    chargebackIndemnity: legal.chargebackIndemnity,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#FF6A00] text-white font-medium hover:bg-[#E55F00] disabled:opacity-40"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Complete Onboarding
              </button>
            )}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
