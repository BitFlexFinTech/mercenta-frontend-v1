import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  createAmazonMarketingPackage,
  enrollAmazonVineManual,
  fetchAmazonGrowth,
  nominateAmazonVine,
  requestGrowthModuleActivation,
  submitAmazonAPlus,
  type AmazonGrowthResponse,
  type MarketingPackageDto,
} from '@/lib/api/platformClient';

interface AmazonGrowthHubProps {
  brandId: string;
  isMercentaAdmin?: boolean;
  readOnlyTitle?: string;
}

const BANNED_APLUS_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(buy now|add to cart|shop now|order today|limited time offer)\b/i, reason: 'Call-to-action urgency ("Buy now", "Add to cart", etc.) is prohibited.' },
  { pattern: /(£|\$|€)\s*\d+|\b(cheapest|lowest price|discount|promo code|voucher code)\b/i, reason: 'Pricing, discounts, and currency figures are prohibited in A+ Content.' },
  { pattern: /\b(brand new|latest version|just launched|summer sale|black friday)\b/i, reason: 'Time-sensitive words ("new", "latest", seasonal sales) are prohibited.' },
  { pattern: /#\s*1\b|\b(best in the world|top rated|unbeatable|number one)\b/i, reason: 'Unsubstantiated superlatives ("#1", "Best") are prohibited without market substantiation.' },
  { pattern: /\b(\d\.\d\s*stars?|verified purchase|customer says)\b/i, reason: 'Customer review quotes or star ratings are not permitted in A+ copy.' },
  { pattern: /(https?:\/\/|www\.|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i, reason: 'External URLs and email addresses are prohibited.' },
];

export const AmazonGrowthHub: React.FC<AmazonGrowthHubProps> = ({
  brandId,
  isMercentaAdmin = false,
}) => {
  const [data, setData] = useState<AmazonGrowthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'vine' | 'aplus' | 'packages'>('vine');
  const [notice, setNotice] = useState<string | null>(null);

  // Vine Nomination Form State
  const [vineAsin, setVineAsin] = useState('');
  const [vineTitle, setVineTitle] = useState('');
  const [vineReviews, setVineReviews] = useState(4);
  const [vineStock, setVineStock] = useState(35);
  const [vineNode, setVineNode] = useState('Home & Lifestyle');
  const [vineTier, setVineTier] = useState<'free_2_units' | 'mid_10_units' | 'top_30_units'>('top_30_units');
  const [vineFlags, setVineFlags] = useState({
    isAdultProduct: false,
    isDigitalOrSoftware: false,
    isBulkyFurniture: false,
    requiresBundleDelivery: false,
    requiresSeparateCompanionProduct: false,
    matchesExactPdp: true,
  });

  // A+ Content UK Builder State
  const [aplusTitle, setAplusTitle] = useState('');
  const [aplusHeadline, setAplusHeadline] = useState('');
  const [aplusBody, setAplusBody] = useState('');
  const [aplusAiDisclosure, setAplusAiDisclosure] = useState(false);

  // Marketing Packages (VSS-M) State
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgType, setPkgType] = useState<MarketingPackageDto['packageType']>('storefront_spotlight');
  const [pkgBudget, setPkgBudget] = useState(1500);
  const [pkgTermsAccepted, setPkgTermsAccepted] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAmazonGrowth(brandId);
      setData(res);
      if (res.ownedAsins.length > 0) {
        setVineAsin((prev) => prev || res.ownedAsins[0]);
      }
      // Choose first enabled tab cleanly
      if (res.commercialSettings.modules.vineEnabled) setActiveTab('vine');
      else if (res.commercialSettings.modules.aPlusEnabled) setActiveTab('aplus');
      else if (res.commercialSettings.modules.marketingPackagesEnabled) setActiveTab('packages');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Amazon UK growth workspace.');
    } finally {
      setLoading(false);
    }
  }, [brandId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Live Client-Side A+ UK ToS Linter Preview (mirrors /server/amazonToSValidator.ts)
  const liveAplusAudit = useMemo(() => {
    const combined = `${aplusTitle} ${aplusHeadline} ${aplusBody}`.trim();
    if (!combined) return { violations: [] as string[], ready: false };
    const violations: string[] = [];
    for (const rule of BANNED_APLUS_PATTERNS) {
      if (rule.pattern.test(combined)) violations.push(rule.reason);
    }
    if (data?.vertical === 'bws' && /\b(hangover|cure|strength boost|teen|youth)\b/i.test(combined)) {
      violations.push('BWS CAP Section 18 alcohol compliance term detected.');
    }
    return { violations, ready: violations.length === 0 && Boolean(aplusTitle.trim() && aplusHeadline.trim() && aplusBody.trim()) };
  }, [aplusTitle, aplusHeadline, aplusBody, data?.vertical]);

  const handleRequestModule = async (moduleName: string) => {
    setNotice(null);
    try {
      await requestGrowthModuleActivation(brandId, {
        module: moduleName,
        note: `Brand requested activation for ${moduleName} via Growth Hub.`,
      });
      setNotice(`Activation request logged for ${moduleName}. Your Mercenta account team has been notified.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to submit request.');
    }
  };

  const handleNominateVine = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await nominateAmazonVine({
        brandId,
        asin: vineAsin,
        productTitle: vineTitle || `${data?.brandName ?? 'Brand'} (${vineAsin})`,
        reviewCount: vineReviews,
        inStockUnits: vineStock,
        browseNode: vineNode,
        tierRequested: vineTier,
        ...vineFlags,
      });
      setNotice(`ASIN ${vineAsin} passed Vine eligibility & is queued for Mercenta Vendor Central VoR enrollment.`);
      setVineTitle('');
      await loadData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Vine nomination rejected.');
    }
  };

  const handleManualEnroll = async (id: string) => {
    setNotice(null);
    try {
      await enrollAmazonVineManual(id);
      setNotice('Confirmed manual Vendor Central Vine VoR enrollment reference.');
      await loadData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to confirm enrollment.');
    }
  };

  const handleSubmitAPlus = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await submitAmazonAPlus({
        brandId,
        title: aplusTitle,
        targetAsins: [vineAsin || data?.ownedAsins[0] || ''],
        headline: aplusHeadline,
        bodySections: [aplusBody],
        containsSyntheticPeopleAi: aplusAiDisclosure,
      });
      setNotice(`A+ Content "${res.doc.title}" validated & submitted (${res.doc.submissionPath}).`);
      setAplusTitle('');
      setAplusHeadline('');
      setAplusBody('');
      await loadData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'A+ UK ToS Linter blocked submission.');
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      await createAmazonMarketingPackage({
        brandId,
        packageType: pkgType,
        title: pkgTitle,
        fundingModel: 'Vendor-Funded (VSS-M)',
        proposedBudgetGbp: pkgBudget,
        vssMTermsAccepted: pkgTermsAccepted,
      });
      setNotice(`Amazon Marketing Package "${pkgTitle}" submitted under VSS-M Co-Op Cap.`);
      setPkgTitle('');
      setPkgTermsAccepted(false);
      await loadData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to create VSS-M package.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-6 text-xs font-mono text-zinc-500">
        Loading Amazon UK Growth Hub (Vine · A+ UK · VSS-M)...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white dark:bg-[#0B0B0D] border border-red-500/40 p-5 text-xs text-red-600 dark:text-red-400">
        {error ?? 'Unable to load Amazon UK growth settings.'}
      </div>
    );
  }

  const { commercialSettings } = data;
  const { modules } = commercialSettings;
  const noModulesActive = !modules.vineEnabled && !modules.aPlusEnabled && !modules.marketingPackagesEnabled;

  return (
    <div className="space-y-4">
      {/* Header Tier Banner */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
            AMAZON.CO.UK BRAND GROWTH &amp; PROMOTIONS SUITE
          </div>
          <h3 className="font-display text-lg font-bold text-black dark:text-white mt-0.5">
            {data.brandName} · Vine, A+ Content &amp; Marketing Packages
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            {commercialSettings.serviceMode === 'self_service'
              ? 'Self-Service Mode: Submit ToS-checked Vine nominations, A+ UK drafts, and VSS-M briefs directly.'
              : 'Managed Service Mode: Mercenta executes campaigns on your behalf; view attribution metrics or send requests.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Brand Registry: {commercialSettings.brandRegistryStatus.toUpperCase()}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-[#FF6A00]/40 bg-[#FF6A00]/10 text-[#FF6A00] font-semibold">
            {commercialSettings.serviceMode === 'self_service' ? 'Self-Service Tier' : 'Managed Tier'}
          </span>
        </div>
      </div>

      {/* Gentle Optional A+ Content Prompt when Disabled */}
      {!modules.aPlusEnabled && (
        <div className="bg-zinc-50 dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                Optional Recommendation: Amazon UK A+ Content Manager
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Brands are not required to enable A+ Content, though Brand Registry stores with A+ modules see +8–12% conversion lift on Amazon.co.uk.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleRequestModule('A+ Content Manager')}
            className="px-3 py-1.5 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] cursor-pointer shrink-0"
          >
            Request A+ Activation
          </button>
        </div>
      )}

      {notice && (
        <div className="px-4 py-2.5 text-xs bg-zinc-900 dark:bg-zinc-950 text-white border border-[#FF6A00]/60 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] font-mono text-[#FF6A00] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {noModulesActive ? (
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-6 text-center space-y-2">
          <Lock className="w-6 h-6 text-zinc-400 mx-auto" />
          <div className="text-sm font-semibold text-zinc-900 dark:text-white">
            Promotional Growth Modules Currently Inactive
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Mercenta Admin controls activation for Amazon Vine, A+ Content Manager, and Marketing Packages (VSS-M) per brand workspace.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800">
          {/* Sub-tab switcher — only shows enabled modules */}
          <div className="flex flex-wrap border-b border-zinc-200 dark:border-zinc-800">
            {modules.vineEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('vine')}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  activeTab === 'vine'
                    ? 'border-[#FF6A00] text-[#FF6A00] bg-zinc-50 dark:bg-zinc-900/60'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Amazon Vine ({data.vineNominations.length})</span>
              </button>
            )}
            {modules.aPlusEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('aplus')}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  activeTab === 'aplus'
                    ? 'border-[#FF6A00] text-[#FF6A00] bg-zinc-50 dark:bg-zinc-900/60'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A+ Content Manager UK ({data.aPlusDocs.length})</span>
              </button>
            )}
            {modules.marketingPackagesEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('packages')}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  activeTab === 'packages'
                    ? 'border-[#FF6A00] text-[#FF6A00] bg-zinc-50 dark:bg-zinc-900/60'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Marketing Packages VSS-M ({data.marketingPackages.length})</span>
              </button>
            )}
          </div>

          <div className="p-5 space-y-5">
            {/* TAB 1: AMAZON VINE */}
            {activeTab === 'vine' && modules.vineEnabled && (
              <div className="space-y-5">
                <div className="border border-amber-500/40 bg-amber-500/5 p-3.5 text-xs text-zinc-700 dark:text-zinc-300 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-900 dark:text-white">
                      Amazon Vine SP-API Boundary Compliance:
                    </strong>{' '}
                    Amazon provides no public Selling Partner API for Vine enrollment. Mercenta validates Brand Registry, &lt;30 review limit, active inventory, browse node, and exclusion criteria here before queuing eligible ASINs for official manual enrollment in Vendor Central (VoR).
                  </div>
                </div>

                {/* Existing Vine Nominations */}
                <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 font-mono uppercase text-[10px]">
                      <tr>
                        <th className="p-3">ASIN / Product</th>
                        <th className="p-3">Reviews</th>
                        <th className="p-3">Units / Tier</th>
                        <th className="p-3">VoR Status</th>
                        <th className="p-3">Vendor Central Ref</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.vineNominations.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-zinc-500">
                            No Vine ASIN nominations yet.
                          </td>
                        </tr>
                      ) : (
                        data.vineNominations.map((nom) => (
                          <tr key={nom.id} className="border-b border-zinc-100 dark:border-zinc-800/70">
                            <td className="p-3">
                              <div className="font-mono font-semibold text-zinc-900 dark:text-white">
                                {nom.asin}
                              </div>
                              <div className="text-zinc-500 dark:text-zinc-400">{nom.productTitle}</div>
                            </td>
                            <td className="p-3 tabular-nums">{nom.reviewCount} / 30 max</td>
                            <td className="p-3 tabular-nums">
                              {nom.inStockUnits} stock · {nom.tierRequested.replace(/_/g, ' ')}
                            </td>
                            <td className="p-3">
                              <span
                                className={`text-[10px] font-mono uppercase px-2 py-0.5 border ${
                                  nom.status === 'enrolled_in_vendor_central'
                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                                }`}
                              >
                                {nom.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="p-3 font-mono">
                              {nom.vendorCentralRefId ? (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  {nom.vendorCentralRefId}
                                </span>
                              ) : isMercentaAdmin ? (
                                <button
                                  type="button"
                                  onClick={() => void handleManualEnroll(nom.id)}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-[#FF6A00] text-black cursor-pointer"
                                >
                                  Confirm VoR Enrollment
                                </button>
                              ) : (
                                <span className="text-zinc-400">Pending Mercenta VoR</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Vine Pre-Submission Checker & Nomination Form */}
                <form
                  onSubmit={(e) => void handleNominateVine(e)}
                  className="border border-zinc-200 dark:border-zinc-800 p-4 space-y-4 bg-zinc-50/70 dark:bg-zinc-900/40"
                >
                  <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                    Pre-Submission Vine Eligibility Checker &amp; VoR Nomination
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Owned ASIN</label>
                      <select
                        value={vineAsin}
                        onChange={(e) => setVineAsin(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      >
                        {data.ownedAsins.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Product Title</label>
                      <input
                        type="text"
                        value={vineTitle}
                        onChange={(e) => setVineTitle(e.target.value)}
                        placeholder="e.g. Heavyweight Hoodie Edition"
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">
                        Published Reviews (&lt;30)
                      </label>
                      <input
                        type="number"
                        value={vineReviews}
                        onChange={(e) => setVineReviews(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Available Stock</label>
                      <input
                        type="number"
                        value={vineStock}
                        onChange={(e) => setVineStock(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Amazon Browse Node</label>
                      <input
                        type="text"
                        value={vineNode}
                        onChange={(e) => setVineNode(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 mb-1">Vine Unit Tier</label>
                      <select
                        value={vineTier}
                        onChange={(e) =>
                          setVineTier(e.target.value as 'free_2_units' | 'mid_10_units' | 'top_30_units')
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      >
                        <option value="free_2_units">1–2 Free Units Tier</option>
                        <option value="mid_10_units">3–10 Units Tier</option>
                        <option value="top_30_units">11–30 Units Full Launch</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-zinc-600 dark:text-zinc-300">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={vineFlags.isAdultProduct}
                        onChange={(e) =>
                          setVineFlags((f) => ({ ...f, isAdultProduct: e.target.checked }))
                        }
                      />
                      <span>Adult product (excluded)</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={vineFlags.isBulkyFurniture}
                        onChange={(e) =>
                          setVineFlags((f) => ({ ...f, isBulkyFurniture: e.target.checked }))
                        }
                      />
                      <span>Heavy &amp; bulky furniture (excluded)</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={vineFlags.requiresBundleDelivery}
                        onChange={(e) =>
                          setVineFlags((f) => ({ ...f, requiresBundleDelivery: e.target.checked }))
                        }
                      />
                      <span>Requires multi-bundle delivery</span>
                    </label>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] cursor-pointer"
                    >
                      Validate Eligibility &amp; Queue VoR Nomination
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: A+ CONTENT MANAGER (UK) */}
            {activeTab === 'aplus' && modules.aPlusEnabled && (
              <div className="space-y-5">
                <div className="space-y-2">
                  {data.aPlusDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="border border-zinc-200 dark:border-zinc-800 p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-900 dark:text-white">
                            {doc.title}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {doc.status}
                          </span>
                          {doc.containsSyntheticPeopleAi && (
                            <span className="text-[10px] font-mono px-2 py-0.5 border border-zinc-400 text-zinc-600 dark:text-zinc-300">
                              AI Synthetic Disclosure Set
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                          {doc.headline} · ASINs: {doc.targetAsins.join(', ')}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-zinc-400">{doc.updatedAt}</span>
                    </div>
                  ))}
                </div>

                {commercialSettings.serviceMode === 'managed' && !isMercentaAdmin ? (
                  <div className="border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between gap-4 bg-zinc-50 dark:bg-zinc-900/40">
                    <div>
                      <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                        Managed Service A+ Production
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                        Your workspace is in Managed mode. Mercenta authors and pushes your SP-API A+ Content docs after ToS validation.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRequestModule('New A+ Content Module Update')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#FF6A00] text-black cursor-pointer shrink-0"
                    >
                      Request A+ Brief Update
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void handleSubmitAPlus(e)}
                    className="border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-zinc-50/70 dark:bg-zinc-900/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                        Author Amazon UK A+ Content (SP-API v2020-11-01 + Live UK ToS Linter)
                      </span>
                      {liveAplusAudit.ready && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> UK ToS Clean
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={aplusTitle}
                        onChange={(e) => setAplusTitle(e.target.value)}
                        placeholder="Document Title (internal reference)"
                        className="px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                      <input
                        type="text"
                        required
                        value={aplusHeadline}
                        onChange={(e) => setAplusHeadline(e.target.value)}
                        placeholder="A+ Module Headline (no pricing, no #1 or Buy Now)"
                        className="px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={aplusBody}
                      onChange={(e) => setAplusBody(e.target.value)}
                      placeholder="Write factual UK specification copy (certifications must include body + year 2024–2026)..."
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                    />

                    {liveAplusAudit.violations.length > 0 && (
                      <div className="border border-red-500/40 bg-red-500/10 p-3 space-y-1 text-xs text-red-600 dark:text-red-400">
                        <div className="font-semibold">
                          Amazon UK A+ ToS Violations Detected (Submission Blocked):
                        </div>
                        {liveAplusAudit.violations.map((v, idx) => (
                          <div key={idx}>• {v}</div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                        <input
                          type="checkbox"
                          checked={aplusAiDisclosure}
                          onChange={(e) => setAplusAiDisclosure(e.target.checked)}
                        />
                        <span>
                          Declare synthetic/AI-generated people (sets{' '}
                          <code className="font-mono text-[11px]">contains-synthetic-performer</code>)
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={liveAplusAudit.violations.length > 0}
                        className="px-4 py-2 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] disabled:opacity-40 cursor-pointer"
                      >
                        Validate &amp; Submit A+ UK Doc
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 3: MARKETING PACKAGES (VSS-M) */}
            {activeTab === 'packages' && modules.marketingPackagesEnabled && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.marketingPackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="border border-zinc-200 dark:border-zinc-800 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-900 dark:text-white">
                          {pkg.title}
                        </span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          {pkg.status}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500">
                        {pkg.fundingModel} · Budget £{pkg.proposedBudgetGbp.toLocaleString()} / Co-Op Cap £
                        {pkg.coOpCapGbp.toLocaleString()}
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs tabular-nums">
                        <div>
                          <div className="text-[10px] text-zinc-500">Impressions</div>
                          <div className="font-semibold text-zinc-900 dark:text-white">
                            {pkg.impressions.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-zinc-500">Clicks</div>
                          <div className="font-semibold text-zinc-900 dark:text-white">
                            {pkg.clicks.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-zinc-500">Sales</div>
                          <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                            £{pkg.attributedSalesGbp.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {commercialSettings.serviceMode === 'self_service' || isMercentaAdmin ? (
                  <form
                    onSubmit={(e) => void handleCreatePackage(e)}
                    className="border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 bg-zinc-50/70 dark:bg-zinc-900/40"
                  >
                    <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                      Submit Amazon Marketing Package (VSS-M Vendor-Funded Co-Op)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={pkgTitle}
                        onChange={(e) => setPkgTitle(e.target.value)}
                        placeholder="Package Title"
                        className="px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                      <select
                        value={pkgType}
                        onChange={(e) =>
                          setPkgType(e.target.value as MarketingPackageDto['packageType'])
                        }
                        className="px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      >
                        <option value="storefront_spotlight">Storefront Spotlight</option>
                        <option value="best_deal">Amazon UK 7-Day Best Deal</option>
                        <option value="lightning_deal">UK Lightning Deal</option>
                        <option value="voucher_promo">UK Voucher Promotion</option>
                        <option value="avs_co_op">AVS Co-Op Package</option>
                      </select>
                      <input
                        type="number"
                        min={250}
                        value={pkgBudget}
                        onChange={(e) => setPkgBudget(Number(e.target.value))}
                        className="px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <label className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={pkgTermsAccepted}
                        onChange={(e) => setPkgTermsAccepted(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I confirm acceptance of Amazon Marketing Packages (VSS-M) Terms &amp; Conditions, Co-Op funding caps, and UK VAT co-funding schedule.
                      </span>
                    </label>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!pkgTermsAccepted}
                        className="px-4 py-2 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] disabled:opacity-40 cursor-pointer"
                      >
                        Submit VSS-M Package
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between gap-4 bg-zinc-50 dark:bg-zinc-900/40">
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      Managed Service Mode: Mercenta negotiates Co-Op accruals and schedules your VSS-M promotional slots.
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRequestModule('VSS-M Marketing Package Proposal')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#FF6A00] text-black cursor-pointer shrink-0"
                    >
                      Request Deal Proposal
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
