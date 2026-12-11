import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Lock,
  Megaphone,
  MessageSquare,
  Package,
  PoundSterling,
  RefreshCw,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { getBwsData } from '@/data/verticalData';
import { BRAND_LEGAL_NAME } from '@/config/brand';
import {
  ackPartnerPo,
  approvePartnerCampaign,
  createPartnerCase,
  fetchPartnerSummary,
  replyPartnerCase,
  sendPartnerMessage,
  type PartnerSummaryResponse,
} from '@/lib/api/platformClient';
import { AmazonGrowthHub } from '@/components/shared/AmazonGrowthHub';
import { CountryFlag } from '@/components/shared/CountryFlag';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';
import { DhlMyDhlPortal } from '../dhl/DhlMyDhlPortal';
import { PoDhlFulfillmentModal } from '../dhl/PoDhlFulfillmentModal';

const BWS_SEED = getBwsData();

export const BwsPartnerPortal: React.FC<{
  pinnedBrandId: string;
  activeSection: string;
  onSelectSection: (sectionId: string) => void;
}> = ({ pinnedBrandId, activeSection, onSelectSection }) => {
  const [summary, setSummary] = useState<PartnerSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Partner case compose state
  const [caseSubject, setCaseSubject] = useState('');
  const [caseBody, setCaseBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [chatBody, setChatBody] = useState('');
  const [selectedPathway, setSelectedPathway] = useState('weprep_duty_paid');
  const [fulfillingPo, setFulfillingPo] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPartnerSummary();
      setSummary(res);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to load partner portal data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, pinnedBrandId]);

  const brandSeed = useMemo(
    () => BWS_SEED.BRANDS.find((b) => b.id === pinnedBrandId) ?? null,
    [pinnedBrandId]
  );

  const brandSkus = useMemo(
    () => BWS_SEED.PRODUCTS.filter((p) => p.brandId === pinnedBrandId),
    [pinnedBrandId]
  );

  const partnerAmazon = BWS_SEED.PARTNER_AMAZON_DASHBOARDS[pinnedBrandId];
  const complianceRows = useMemo(() => {
    const brandNameLower = (summary?.tenant.name || brandSeed?.name || '').toLowerCase();
    return BWS_SEED.COMPLIANCE_RECORDS.filter((r) =>
      r.brandName.toLowerCase().includes(brandNameLower.split(' ')[0] || '---')
    );
  }, [summary?.tenant.name, brandSeed?.name]);

  const handleAckPo = async (poId: string, poNumber: string) => {
    await ackPartnerPo(poId);
    setNotice(`Acknowledged non-PII PO ${poNumber} for UK FC dispatch.`);
    await load();
  };

  const handleApproveCampaign = async (campaignId: string, name: string) => {
    await approvePartnerCampaign(campaignId);
    setNotice(`Approved campaign "${name}" for Amazon.co.uk 18+ delivery.`);
    await load();
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseSubject.trim() || !caseBody.trim()) return;
    await createPartnerCase({
      subject: caseSubject.trim(),
      description: caseBody.trim(),
      category: 'bws_ops',
    });
    setCaseSubject('');
    setCaseBody('');
    setNotice('Support ticket submitted to Mercenta BWS Operations desk.');
    await load();
  };

  const handleReplyCase = async (caseId: string) => {
    const body = (replyDrafts[caseId] || '').trim();
    if (!body) return;
    await replyPartnerCase(caseId, body);
    setReplyDrafts((prev) => ({ ...prev, [caseId]: '' }));
    await load();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatBody.trim()) return;
    await sendPartnerMessage(chatBody.trim());
    setChatBody('');
    await load();
  };

  const tenantName = summary?.tenant.name ?? brandSeed?.name ?? pinnedBrandId;

  return (
    <div className="space-y-6">
      {/* Pinned Partner Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <UnifiedBrandLogo
            brandId={pinnedBrandId}
            brandName={tenantName}
            size="lg"
            className="mt-0.5 shrink-0"
          />
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold mb-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>BWS PARTNER PORTAL · ISOLATED TO {tenantName.toUpperCase()}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-black dark:text-white">
                {tenantName} — Amazon UK (1P) Brand Portal
              </h1>
              {brandSeed?.countryName ? (
                <CountryFlag country={brandSeed.countryName} size="md" showLabel />
              ) : null}
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Non-PII ASIN performance, Vendor Central UK purchase orders, WePrep / wet-bond logistics, and net partner payouts. Buyer PII and internal margins are excluded by Amazon SP-API DPP policy.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-xs font-medium text-black dark:text-white cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Portal</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#FF6A00] bg-white dark:bg-[#0B0B0D] px-4 py-2.5 text-xs text-black dark:text-white flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FF6A00]" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-sans text-[11px] text-zinc-500 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── DASHBOARD / OVERVIEW ── */}
      {(activeSection === 'overview' || activeSection === 'partner-portal') && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-sans uppercase tracking-wider text-zinc-500">Monthly 1P POs</div>
              <div className="font-sans text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
                £{(summary?.tenant.monthlyWholesaleGbp ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">
                Vendor Code: {summary?.tenant.vendorCode ?? 'AP4KM'}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-sans uppercase tracking-wider text-zinc-500">Net Payouts YTD</div>
              <div className="font-sans text-2xl font-bold text-[#FF6A00] mt-1 tabular-nums">
                £{(summary?.tenant.payoutYtdGbp ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Direct settlement to partner</div>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-sans uppercase tracking-wider text-zinc-500">Owned ASINs</div>
              <div className="font-sans text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
                {summary?.tenant.ownedAsins.length ?? brandSkus.length}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">
                {summary?.tenant.ownedAsins.join(', ') || 'UK 1P Registry'}
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-sans uppercase tracking-wider text-zinc-500">Buy Box Share</div>
              <div className="font-sans text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
                {partnerAmazon ? `${partnerAmazon.buyBoxWinPct}%` : '94.8%'}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">Sold &amp; Fulfilled by Amazon UK</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onSelectSection('purchase-orders')}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-5 text-left cursor-pointer transition-colors"
            >
              <ClipboardList className="w-5 h-5 text-[#FF6A00] mb-2" />
              <div className="font-semibold text-sm text-black dark:text-white">
                Purchase Orders ({summary?.purchaseOrders.length ?? 0})
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Confirm 1P ASIN replenishment POs &amp; review FC delivery windows.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('payouts')}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-5 text-left cursor-pointer transition-colors"
            >
              <PoundSterling className="w-5 h-5 text-[#FF6A00] mb-2" />
              <div className="font-semibold text-sm text-black dark:text-white">
                Payout Statements ({summary?.payouts.length ?? 0})
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Transparent GBP settlement statements without non-partner fee leakage.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('cases')}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-5 text-left cursor-pointer transition-colors"
            >
              <HelpCircle className="w-5 h-5 text-[#FF6A00] mb-2" />
              <div className="font-semibold text-sm text-black dark:text-white">
                Support &amp; Live Chat ({summary?.cases.length ?? 0} cases)
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Raise HMRC duty, ASN, or listing requests directly with Mercenta Ops.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* ── PURCHASE ORDERS ── */}
      {activeSection === 'purchase-orders' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-sans uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-3">Owned ASIN / Product</th>
                <th className="py-3 px-3">Amazon UK FC</th>
                <th className="py-3 px-3 text-right">Units</th>
                <th className="py-3 px-3 text-right">Net Partner Value</th>
                <th className="py-3 px-3">Window End</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(summary?.purchaseOrders ?? []).map((po) => (
                <tr key={po.id}>
                  <td className="py-3 px-4 font-sans tabular-nums font-semibold text-black dark:text-white">
                    {po.poNumber}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-black dark:text-white">{po.productTitle}</div>
                    <div className="font-sans tabular-nums text-[11px] text-zinc-500">
                      ASIN {po.asin} · SKU {po.sku}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400">{po.amazonFcCode}</td>
                  <td className="py-3 px-3 text-right font-sans tabular-nums">{po.unitsRequested}</td>
                  <td className="py-3 px-3 text-right font-sans font-semibold tabular-nums text-black dark:text-white">
                    £{po.partnerPayoutValueGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 font-sans tabular-nums text-zinc-500">{po.deliveryWindowEnd}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFulfillingPo({
                            poNumber: po.poNumber,
                            brandName: po.brandName,
                            unitsRequested: po.unitsRequested,
                            partnerPayoutValueGbp: po.partnerPayoutValueGbp,
                            amazonFcCode: po.amazonFcCode,
                            sku: po.sku,
                            productTitle: po.productTitle,
                            deliveryWindowEnd: po.deliveryWindowEnd,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white text-[11px] font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                        title="1-Click Fulfill with official Mercenta Express Network REST API"
                      >
                        <Truck className="w-3.5 h-3.5 text-[#FF6A00]" />
                        <span>Fulfill with Mercenta</span>
                      </button>
                      {po.status === 'awaiting_confirmation' ? (
                        <button
                          type="button"
                          onClick={() => void handleAckPo(po.id, po.poNumber)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FF6A00] hover:bg-[#E55F00] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Ack PO
                        </button>
                      ) : (
                        <span className="font-sans text-[11px] text-emerald-700 dark:text-emerald-400 uppercase font-semibold">
                          {po.status.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Mercenta EXPRESS MYMercenta+ PORTAL ── */}
      {activeSection === 'dhl-hub' && (
        <DhlMyDhlPortal isSuperAdmin={false} />
      )}

      {/* ── LOGISTICS & BOND ── */}
      {activeSection === 'logistics-bond' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
              <Truck className="w-4 h-4 text-[#FF6A00]" />
              <span>Active UK Route: {summary?.tenant.fulfilmentPathway ?? 'WePrep UK Duty-Paid (Ipswich)'}</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('dhl-hub')}
              className="px-3.5 py-1.5 rounded-lg bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Open Mercenta Express Tool</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {[
              { id: 'weprep_duty_paid', title: 'WePrep UK (Ipswich)', desc: 'Duty-paid Amazon 1P carton prep, SSCC pallets & FC booking.' },
              { id: 'direct_ship_dhl', title: 'Direct-Ship Mercenta Express Network', desc: 'Mercenta Account #Mercenta billing reference with GB EORI customs clearance.' },
              { id: 'third_party_wet_bond', title: '3P Wet-Bond Reserve', desc: 'EHD London No. 1 / Seabrook excise-suspended bonded storage.' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedPathway(opt.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer ${
                  selectedPathway === opt.id
                    ? 'border-[#FF6A00] bg-zinc-50 dark:bg-zinc-900'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="font-semibold text-black dark:text-white">{opt.title}</div>
                <p className="text-zinc-500 mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── CATALOGUE & ASINS ── */}
      {activeSection === 'catalogue' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {brandSkus.map((sku) => (
            <div
              key={sku.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <Package className="w-4 h-4 text-[#FF6A00] shrink-0" />
                <span className="font-sans tabular-nums text-[11px] text-zinc-500">{sku.abv} · {sku.bottleSize}</span>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-black dark:text-white">{sku.name}</h3>
                <p className="text-xs text-zinc-500 mt-0.5">{sku.productType} · {sku.packFormat}</p>
              </div>
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-sans tabular-nums">
                <span className="text-zinc-500">UK RRP: £{sku.illustrativeRrpGbp}</span>
                <span className="text-[#FF6A00] font-semibold">{sku.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── EXCISE & COMPLIANCE ── */}
      {activeSection === 'compliance' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
            <ShieldCheck className="w-4 h-4 text-[#FF6A00]" />
            <span>UK BWS Excise, AWRS &amp; 18+ Challenge 25 Verification</span>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {complianceRows.length > 0 ? (
              complianceRows.map((c) => (
                <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-black dark:text-white">{c.productName}</div>
                    <div className="text-zinc-500">
                      AWRS: {c.awrsCheck} · Labels: {c.labellingCheck}
                    </div>
                  </div>
                  <span className="font-sans text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    {c.regulatoryReviewStatus}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-3 text-zinc-600 dark:text-zinc-400">
                HMRC AWRS URN verified under {BRAND_LEGAL_NAME} umbrella; UK 18+ ABV &amp; Allergen strip labels active.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── ADVERTISING & AMAZON UK GROWTH ── */}
      {activeSection === 'advertising' && (
        <div className="space-y-6">
          <AmazonGrowthHub brandId={pinnedBrandId} isMercentaAdmin={false} />

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
                <Megaphone className="w-4 h-4 text-[#FF6A00]" />
                <span>CAP / ASA 18+ Campaigns for {tenantName}</span>
              </div>
              <span className="font-sans text-[11px] text-zinc-500">Owned ASINs Only</span>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {(summary?.campaigns ?? []).length > 0 ? (
                summary!.campaigns.map((camp) => (
                  <div key={camp.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-black dark:text-white">{camp.name}</div>
                      <div className="text-[11px] text-zinc-500">
                        {camp.adFormat} · {camp.policyGateLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-sans tabular-nums text-black dark:text-white">
                        Sales £{camp.attributedSalesGbp.toLocaleString()} ({camp.acosPct}% ACOS)
                      </span>
                      {camp.status === 'awaiting_approval' ? (
                        <button
                          type="button"
                          onClick={() => void handleApproveCampaign(camp.id, camp.name)}
                          className="px-3 py-1 rounded-lg bg-[#FF6A00] text-white font-semibold cursor-pointer"
                        >
                          Approve Creative
                        </button>
                      ) : (
                        <span className="font-sans uppercase text-[11px] text-emerald-700 dark:text-emerald-400">
                          {camp.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-4 text-zinc-500">No active campaigns queued for this ASIN scope yet.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── PAYOUTS (NON-PII, ZERO INTERNAL MARGIN) ── */}
      {activeSection === 'payouts' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-sans uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">Statement Ref</th>
                <th className="py-3 px-3">Period</th>
                <th className="py-3 px-3 text-right">Gross PO Sales</th>
                <th className="py-3 px-3 text-right">Agreed Fee</th>
                <th className="py-3 px-3 text-right">Net Partner Payout</th>
                <th className="py-3 px-3">Payout Date</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(summary?.payouts ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-sans tabular-nums font-semibold text-black dark:text-white">
                    {p.statementRef}
                  </td>
                  <td className="py-3 px-3 text-zinc-500">{p.period}</td>
                  <td className="py-3 px-3 text-right font-sans tabular-nums">
                    £{p.grossPoSalesGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-sans tabular-nums text-zinc-500">
                    -£{p.deductionsOrFeeGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-sans font-semibold tabular-nums text-[#FF6A00]">
                    £{p.netPartnerPayoutGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 font-sans tabular-nums text-zinc-500">{p.payoutDate}</td>
                  <td className="py-3 px-4 text-right font-sans uppercase text-[11px] text-emerald-700 dark:text-emerald-400">
                    {p.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── SUPPORT & CASES ── */}
      {activeSection === 'cases' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={(e) => void handleCreateCase(e)}
            className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-bold text-black dark:text-white">
              Open BWS Operations Case
            </h2>
            <input
              type="text"
              value={caseSubject}
              onChange={(e) => setCaseSubject(e.target.value)}
              placeholder="Subject (e.g. WePrep pallet slot / AWRS paperwork)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
            />
            <textarea
              rows={4}
              value={caseBody}
              onChange={(e) => setCaseBody(e.target.value)}
              placeholder="Describe the PO, SKU, or customs question…"
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Case
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {(summary?.cases ?? []).map((c) => (
              <div key={c.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-sans tabular-nums font-semibold text-[#FF6A00]">{c.caseRef}</span>
                  <span className="font-sans uppercase text-[11px] text-zinc-500">
                    {c.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="font-semibold text-sm text-black dark:text-white">{c.subject}</div>
                <div className="space-y-2 border-t border-zinc-100 dark:border-zinc-800 pt-2">
                  {c.messages.map((m) => (
                    <div key={m.id} className="text-xs">
                      <span className="font-semibold text-black dark:text-white">{m.senderName}: </span>
                      <span className="text-zinc-600 dark:text-zinc-300">{m.body}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDrafts[c.id] ?? ''}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    placeholder="Reply on case…"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReplyCase(c.id)}
                    className="px-3 py-1.5 rounded-lg bg-black dark:bg-white text-white dark:text-black text-xs font-semibold cursor-pointer"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── LIVE TEAM CHAT ── */}
      {activeSection === 'messages' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
            <MessageSquare className="w-4 h-4 text-[#FF6A00]" />
            <span>Direct Channel: {tenantName} &harr; Mercenta Account Manager ({summary?.tenant.accountManager})</span>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/40 dark:bg-zinc-950/40">
            {(summary?.liveMessages ?? []).map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-lg border text-xs ${
                  msg.senderType === 'partner'
                    ? 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] ml-8'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 mr-8'
                }`}
              >
                <div className="font-sans tabular-nums text-[11px] text-zinc-500 mb-0.5">
                  <strong className="text-black dark:text-white">{msg.senderName}</strong> · {msg.createdAt.slice(0, 16).replace('T', ' ')}
                </div>
                <p className="text-zinc-800 dark:text-zinc-200">{msg.body}</p>
              </div>
            ))}
          </div>
          <form onSubmit={(e) => void handleSendChat(e)} className="flex gap-2">
            <input
              type="text"
              value={chatBody}
              onChange={(e) => setChatBody(e.target.value)}
              placeholder={`Message ${summary?.tenant.accountManager ?? 'Mercenta Ops'}…`}
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* ── SETTINGS ── */}
      {activeSection === 'settings' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3 text-xs">
          <h2 className="font-display text-sm font-bold text-black dark:text-white">
            Isolated BWS Partner Account Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-sans text-[11px]">Portal Contact</div>
              <div className="font-semibold text-black dark:text-white mt-0.5">{summary?.tenant.portalEmail}</div>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-sans text-[11px]">Mercenta Account Lead</div>
              <div className="font-semibold text-black dark:text-white mt-0.5">{summary?.tenant.accountManager}</div>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-sans text-[11px]">Amazon Vendor Code</div>
              <div className="font-sans tabular-nums font-semibold text-black dark:text-white mt-0.5">{summary?.tenant.vendorCode}</div>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-sans text-[11px]">SP-API Privacy Boundary</div>
              <div className="font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                Tenant Pinned · Zero Buyer PII
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 1-CLICK Mercenta PO FULFILLMENT MODAL ── */}
      {fulfillingPo && (
        <PoDhlFulfillmentModal
          po={fulfillingPo}
          onClose={() => setFulfillingPo(null)}
          onSuccess={(booking) => {
            setFulfillingPo(null);
            setNotice(
              `Shipment booked via Mercenta Express Network! Waybill: ${booking.waybillNumber} · ASN: ${booking.asnRef}`
            );
            void load();
          }}
        />
      )}
    </div>
  );
};
