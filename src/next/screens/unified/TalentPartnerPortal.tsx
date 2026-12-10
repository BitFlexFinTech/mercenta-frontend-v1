import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Boxes,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Globe2,
  HelpCircle,
  Layers,
  Lock,
  Megaphone,
  MessageSquare,
  Package,
  PoundSterling,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { getTalentData } from '@/data/verticalData';
import {
  ackPartnerPo,
  approvePartnerCampaign,
  createPartnerCase,
  fetchPartnerSummary,
  replyPartnerCase,
  reviewTalentConcept,
  sendPartnerMessage,
  type MerchConceptDto,
  type PartnerSummaryResponse,
} from '@/lib/api/platformClient';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { AmazonUkStoreReplica } from '@/components/shared/AmazonUkStoreReplica';
import { AmazonGrowthHub } from '@/components/shared/AmazonGrowthHub';
import { DhlMyDhlPortal } from '../dhl/DhlMyDhlPortal';
import { PoDhlFulfillmentModal } from '../dhl/PoDhlFulfillmentModal';

const TALENT_SEED = getTalentData();

const REVISION_TARGET_AREAS = [
  'Graphic / Artwork',
  'Colorway',
  'Material & GSM Spec',
  'Pricing / RRP',
  'Packaging & Branding',
  'Storefront & A+ Copy',
];

const CONCEPT_STATUS_BADGE: Record<MerchConceptDto['status'], string> = {
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  'Pending Review': 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  'Changes Requested': 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  Rejected: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  Draft: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700',
};

export const TalentPartnerPortal: React.FC<{
  pinnedBrandId: string;
  activeSection: string;
  onSelectSection: (sectionId: string) => void;
}> = ({ pinnedBrandId, activeSection, onSelectSection }) => {
  const [summary, setSummary] = useState<PartnerSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [fulfillingPo, setFulfillingPo] = useState<any | null>(null);

  const [caseSubject, setCaseSubject] = useState('');
  const [caseBody, setCaseBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [chatBody, setChatBody] = useState('');

  // Concept inline revision state
  const [changingConceptId, setChangingConceptId] = useState<string | null>(null);
  const [changeTargetArea, setChangeTargetArea] = useState<string>(REVISION_TARGET_AREAS[0]);
  const [changeComment, setChangeComment] = useState('');
  const [conceptBusyId, setConceptBusyId] = useState<string | null>(null);
  const [conceptFilter, setConceptFilter] = useState<'All' | MerchConceptDto['status']>('All');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPartnerSummary();
      setSummary(res);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to load Talent partner summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, pinnedBrandId]);

  const brandSeed = useMemo(
    () => TALENT_SEED.intelligence.INITIAL_BRANDS.find((b) => b.id === pinnedBrandId) ?? null,
    [pinnedBrandId]
  );

  const discoveredSkus = useMemo(
    () =>
      TALENT_SEED.intelligence.INITIAL_DISCOVERED_PRODUCTS.filter(
        (p) => p.brandId === pinnedBrandId
      ),
    [pinnedBrandId]
  );

  const talent = summary?.talent;
  const agency = summary?.agency;
  const amazonStore = summary?.amazonStore;
  const concepts = summary?.concepts ?? [];
  const tenantTitle = summary?.tenant.name ?? brandSeed?.name ?? pinnedBrandId;
  const talentDisplayName = talent?.name ?? tenantTitle;
  const agencyDisplayName = agency?.name ?? 'Talent Agency';

  const pendingConcepts = concepts.filter((c) => c.status === 'Pending Review');
  const pendingCampaigns = (summary?.campaigns ?? []).filter((c) => c.status === 'awaiting_approval');

  const filteredConcepts = useMemo(() => {
    if (conceptFilter === 'All') return concepts;
    return concepts.filter((c) => c.status === conceptFilter);
  }, [concepts, conceptFilter]);

  const collectionGroups = useMemo(() => {
    const groups = new Map<string, MerchConceptDto[]>();
    for (const c of concepts) {
      const key = c.collectionName || 'Signature Line';
      const arr = groups.get(key) ?? [];
      arr.push(c);
      groups.set(key, arr);
    }
    return Array.from(groups.entries());
  }, [concepts]);

  const handleConceptDecision = async (
    conceptId: string,
    decision: 'Approved' | 'Rejected' | 'Changes Requested',
    targetArea?: string,
    commentText?: string
  ) => {
    setConceptBusyId(conceptId);
    try {
      const res = await reviewTalentConcept(conceptId, {
        decision,
        targetArea: targetArea ?? 'Design & Storefront Spec',
        comment:
          commentText?.trim() ||
          (decision === 'Approved'
            ? `Approved by ${talentDisplayName} for Amazon.co.uk production.`
            : decision === 'Rejected'
              ? `Declined by ${talentDisplayName}.`
              : 'Changes requested by talent.'),
      });
      setNotice(
        decision === 'Changes Requested'
          ? `Sent inline revision request (${res.concept.revisions[res.concept.revisions.length - 1]?.targetArea}) directly to ${agency?.shortCode ?? 'Agency'} Design Team.`
          : `Recorded "${decision}" decision for ${res.concept.title}.`
      );
      setChangingConceptId(null);
      setChangeComment('');
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save concept decision');
    } finally {
      setConceptBusyId(null);
    }
  };

  const handleAckPo = async (poId: string, poNumber: string) => {
    await ackPartnerPo(poId);
    setNotice(`Confirmed Vendor Central PO ${poNumber} for UK fulfilment.`);
    await load();
  };

  const handleApproveCampaign = async (campaignId: string, name: string) => {
    await approvePartnerCampaign(campaignId);
    setNotice(`Rights-holder sign-off recorded for "${name}".`);
    await load();
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseSubject.trim() || !caseBody.trim()) return;
    await createPartnerCase({
      subject: caseSubject.trim(),
      description: caseBody.trim(),
      category: 'talent_ops',
    });
    setCaseSubject('');
    setCaseBody('');
    setNotice(`Support ticket sent to ${agency?.shortCode ?? 'Agency'} Ops · Powered by Mercenta.`);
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

  const renderConceptCard = (concept: MerchConceptDto) => {
    const isExpandingChange = changingConceptId === concept.id;
    const isBusy = conceptBusyId === concept.id;
    const latestRevision = concept.revisions[concept.revisions.length - 1];

    return (
      <div
        key={concept.id}
        className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <img
              src={concept.imageUrl}
              alt={concept.title}
              referrerPolicy="no-referrer"
              className="w-24 h-24 object-cover border border-zinc-200 dark:border-zinc-700 bg-zinc-50 shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-zinc-500">
                  {concept.sku} · {concept.asin} · v{concept.version}
                </span>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 border font-semibold ${CONCEPT_STATUS_BADGE[concept.status]}`}
                >
                  {concept.status}
                </span>
              </div>
              <h3 className="text-base font-bold text-black dark:text-white">
                {concept.title}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {concept.collectionName} · {concept.colorway} · {concept.materialSpec}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono-tabular">
                <span className="font-bold text-black dark:text-white">
                  UK RRP: £{concept.rrpGbp.toFixed(2)}
                </span>
                <span className="text-zinc-500">Brand: {concept.brandName}</span>
              </div>
            </div>
          </div>

          {/* Decision Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isBusy || concept.status === 'Approved'}
              onClick={() => void handleConceptDecision(concept.id, 'Approved')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Approve</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                if (isExpandingChange) {
                  setChangingConceptId(null);
                } else {
                  setChangingConceptId(concept.id);
                  setChangeTargetArea(REVISION_TARGET_AREAS[0]);
                  setChangeComment('');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Modify / Request Changes</span>
            </button>
            <button
              type="button"
              disabled={isBusy || concept.status === 'Rejected'}
              onClick={() => void handleConceptDecision(concept.id, 'Rejected')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-zinc-900 dark:bg-zinc-800 hover:bg-red-700 disabled:opacity-45 text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
          </div>
        </div>

        {/* Inline Modification Form */}
        {isExpandingChange && (
          <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-black dark:text-white">
                Send Inline Modification Request to {agency?.shortCode ?? 'Agency'} Design Team
              </span>
              <select
                value={changeTargetArea}
                onChange={(e) => setChangeTargetArea(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white"
              >
                {REVISION_TARGET_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              value={changeComment}
              onChange={(e) => setChangeComment(e.target.value)}
              placeholder="Specify exact tweak (e.g. Swap metallic foil to matte tonal embroidery, adjust sleeve fit or UK RRP)..."
              className="w-full px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-black dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChangingConceptId(null)}
                className="px-3 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy || !changeComment.trim()}
                onClick={() =>
                  void handleConceptDecision(
                    concept.id,
                    'Changes Requested',
                    changeTargetArea,
                    changeComment
                  )
                }
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#FF6A00] hover:bg-[#E55F00] disabled:opacity-50 text-white cursor-pointer"
              >
                Submit Revision Note to Agency
              </button>
            </div>
          </div>
        )}

        {/* Latest Revision Note / Timeline */}
        {latestRevision && (
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5 text-xs">
            <div className="text-[11px] font-mono text-zinc-500">
              Latest Revision Thread ({concept.revisions.length} entries):
            </div>
            {concept.revisions.slice(-2).map((rev) => (
              <div
                key={rev.id}
                className="flex items-start justify-between gap-3 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 px-3 py-2"
              >
                <div>
                  <span className="font-mono text-[10px] uppercase font-semibold text-[#FF6A00]">
                    v{rev.version} · {rev.action.replace(/_/g, ' ')} · {rev.targetArea}
                  </span>
                  <p className="text-zinc-800 dark:text-zinc-200 mt-0.5">
                    <strong>{rev.authorName}:</strong> {rev.comment}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                  {rev.createdAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Co-Branded Talent Partner Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {talent?.portraitUrl && (
            <img
              src={talent.portraitUrl}
              alt={talentDisplayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-cover border border-zinc-300 dark:border-zinc-700 shrink-0"
            />
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {agency && (
                <AgencyLogo
                  variant={agency.logoVariant}
                  shortCode={agency.shortCode}
                  agencyName={agency.name}
                  customLogoUrl={agency.customLogoUrl}
                  accentHex={agency.accentHex}
                  size="sm"
                />
              )}
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                <Lock className="w-3 h-3" />
                <span>{agency?.shortCode ?? 'AGENCY'} × MERCENTA TALENT PORTAL</span>
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-black dark:text-white truncate">
              {talentDisplayName} — {tenantTitle} (Amazon UK)
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span>{talent?.roleSummary ?? 'Verified Amazon UK Brand Storefront & Licensing Portal'}</span>
              {talent?.brandNames && talent.brandNames.length > 0 && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-2 py-0.5 text-zinc-800 dark:text-zinc-200">
                  <Building2 className="w-3 h-3 text-[#FF6A00]" />
                  {talent.brandNames.join(' · ')}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-xs font-medium text-black dark:text-white cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Portal</span>
        </button>
      </div>

      {notice && (
        <div className="border border-[#FF6A00] bg-white dark:bg-[#0B0B0D] px-4 py-2.5 text-xs text-black dark:text-white flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FF6A00]" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-mono text-[11px] text-zinc-500 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── LANDING DASHBOARD: STORE + A+ REPLICA & CONCEPT APPROVALS ── */}
      {activeSection === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Associated Brands</div>
              <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
                {talent?.brandNames.length ?? 1}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1 truncate">
                {talent?.brandNames.join(', ') ?? tenantTitle}
              </div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Concepts Pending Review</div>
              <div className="font-mono text-2xl font-bold text-[#FF6A00] mt-1 tabular-nums">
                {pendingConcepts.length}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">
                {concepts.length} total capsules synced from {agency?.shortCode ?? 'Agency'}
              </div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Monthly UK Wholesale</div>
              <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
                £{(summary?.tenant.monthlyWholesaleGbp ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">
                Vendor Code: {summary?.tenant.vendorCode ?? 'SURX3'}
              </div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Royalties YTD</div>
              <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                £{(summary?.tenant.payoutYtdGbp ?? 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">
                Agreed Amazon UK talent payout
              </div>
            </div>
          </div>

          {/* Live Interactive Amazon.co.uk Storefront & A+ Content Replica */}
          {amazonStore && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-black dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF6A00]" />
                  <span>Live Amazon.co.uk Storefront &amp; A+ Content Replica</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectSection('brands')}
                  className="text-xs font-medium text-[#FF6A00] hover:underline cursor-pointer"
                >
                  Inspect Full Brand &amp; ASIN Catalogue &rarr;
                </button>
              </div>
              <AmazonUkStoreReplica
                store={amazonStore}
                agency={agency}
                canEdit={false}
              />
            </div>
          )}

          {/* Action Required: Merchandise Concept Approvals */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-black dark:text-white">
                  Merchandise Concept Sign-Off &amp; Inline Revisions ({concepts.length})
                </h2>
                <p className="text-xs text-zinc-500">
                  Designed by {agencyDisplayName}. Approve ready concepts or request inline modifications synced live back to your agency design team.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection('approvals')}
                className="text-xs font-semibold px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] cursor-pointer"
              >
                Open Full Approval Centre
              </button>
            </div>
            <div className="space-y-3">
              {concepts.map((c) => renderConceptCard(c))}
            </div>
          </div>
        </div>
      )}

      {/* ── CONCEPT APPROVALS & REVISIONS HISTORY ── */}
      {activeSection === 'approvals' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Pending Review', 'Changes Requested', 'Approved', 'Rejected'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setConceptFilter(st)}
                    className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                      conceptFilter === st
                        ? 'bg-zinc-900 dark:bg-white text-white dark:text-black border-zinc-900 dark:border-white font-semibold'
                        : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
            <span className="text-xs font-mono text-zinc-500">
              Showing {filteredConcepts.length} of {concepts.length} concepts
            </span>
          </div>

          <div className="space-y-3">
            {filteredConcepts.map((c) => renderConceptCard(c))}
          </div>

          {/* Rights-Holder Ad & Creative Sign-Offs */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
              <Megaphone className="w-4 h-4 text-[#FF6A00]" />
              <span>Amazon UK Campaign &amp; Ad Creative Sign-Offs ({pendingCampaigns.length} pending)</span>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {(summary?.campaigns ?? []).map((c) => (
                <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-black dark:text-white">{c.name}</div>
                    <div className="text-[11px] text-zinc-500">
                      {c.adFormat} · {c.channel} · ASIN {c.asin}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono tabular-nums text-black dark:text-white">
                      Budget £{c.monthlyBudgetGbp.toLocaleString()}/mo · Sales £{c.attributedSalesGbp.toLocaleString()}
                    </span>
                    {c.status === 'awaiting_approval' ? (
                      <button
                        type="button"
                        onClick={() => void handleApproveCampaign(c.id, c.name)}
                        className="px-3 py-1.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold cursor-pointer"
                      >
                        Approve Rights-Holder Sign-Off
                      </button>
                    ) : (
                      <span className="font-mono uppercase text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        {c.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── MY BRANDS & PRODUCTS ── */}
      {activeSection === 'brands' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(talent?.brandNames ?? [tenantTitle]).map((bName) => (
              <div
                key={bName}
                className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#FF6A00] font-semibold">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Associated Talent Brand</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    UK Brand Registry Active
                  </span>
                </div>
                <h2 className="text-lg font-bold text-black dark:text-white">{bName}</h2>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Represented by {agencyDisplayName} · Fulfilment Pathway: {summary?.tenant.fulfilmentPathway ?? 'Amazon UK Prime Direct'}
                </p>
                <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-mono text-zinc-500">
                  <span>Vendor Code: {summary?.tenant.vendorCode}</span>
                  <span>·</span>
                  <span>ASINs: {(summary?.tenant.ownedAsins ?? []).join(', ')}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
            <h2 className="text-sm font-bold text-black dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[#FF6A00]" />
              <span>Amazon.co.uk Flagship Product Catalogue</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(amazonStore?.products ?? []).map((prod) => (
                <div
                  key={prod.id}
                  className="border border-zinc-200 dark:border-zinc-800 p-3 flex flex-col justify-between gap-2 bg-zinc-50/40 dark:bg-zinc-950/40"
                >
                  <div>
                    <img
                      src={prod.imageUrl}
                      alt={prod.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-36 object-cover border border-zinc-200 dark:border-zinc-800 bg-white"
                    />
                    <div className="font-mono text-[10px] text-zinc-500 mt-2">
                      ASIN {prod.asin} · {prod.categoryPage}
                    </div>
                    <h3 className="text-xs font-bold text-black dark:text-white mt-0.5 line-clamp-2">
                      {prod.title}
                    </h3>
                    <p className="text-[11px] text-zinc-500 mt-1">{prod.material}</p>
                  </div>
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-black dark:text-white">
                      £{prod.priceGbp.toFixed(2)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-semibold">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      {prod.rating.toFixed(1)} ({prod.reviewCount})
                    </span>
                  </div>
                </div>
              ))}
              {(!amazonStore || amazonStore.products.length === 0) &&
                discoveredSkus.map((sku) => (
                  <div key={sku.id} className="border border-zinc-200 dark:border-zinc-800 p-3.5 text-xs">
                    <div className="font-semibold text-black dark:text-white">{sku.title}</div>
                    <div className="text-zinc-500 mt-0.5">{sku.category} · {sku.variantSummary}</div>
                    <div className="font-mono text-[11px] text-[#FF6A00] mt-2">
                      UK RRP: £{sku.ukRrpGBP ?? 38}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ── UK OPPORTUNITIES ── */}
      {activeSection === 'uk-opportunities' && (
        <div className="space-y-6">
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase text-[#FF6A00] font-semibold">
                <Globe2 className="w-4 h-4" />
                <span>Personalized UK Commercial Opportunity Assessment</span>
              </div>
              <span className="px-2.5 py-1 text-[11px] font-mono bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 font-semibold text-black dark:text-white">
                {talent?.ukOpportunityType ?? 'Type B — Amazon UK Direct Licensing'}
              </span>
            </div>

            <h2 className="text-xl font-bold text-black dark:text-white">
              United Kingdom Amazon.co.uk Whitespace for {talentDisplayName}
            </h2>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-3xl">
              {talent?.ukOpportunitySummary ??
                `High-intent UK fan demand detected across Amazon.co.uk apparel, accessories, and giftable collector bundles for ${tenantTitle}.`}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/50 dark:bg-zinc-950/50">
                <div className="text-[11px] font-mono uppercase text-zinc-500">Primary Market Focus</div>
                <div className="text-base font-bold text-black dark:text-white mt-1">
                  United Kingdom (Amazon.co.uk)
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Prime Next-Day delivery across London, Manchester, Birmingham &amp; Glasgow FCs.
                </p>
              </div>
              <div className="border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/50 dark:bg-zinc-950/50">
                <div className="text-[11px] font-mono uppercase text-zinc-500">Representation</div>
                <div className="text-base font-bold text-black dark:text-white mt-1">
                  {agencyDisplayName}
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Agency Lead: {agency?.leadContactName ?? 'Talent Commerce Desk'}
                </p>
              </div>
              <div className="border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/50 dark:bg-zinc-950/50">
                <div className="text-[11px] font-mono uppercase text-zinc-500">Active Brand Synergy</div>
                <div className="text-base font-bold text-[#FF6A00] mt-1">
                  {talent?.brandNames[0] ?? tenantTitle}
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Verified Brand Registry A+ Storytelling &amp; Amazon Vine eligible launch runway.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── COLLECTIONS ── */}
      {activeSection === 'collections' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-black dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#FF6A00]" />
              <span>UK Capsule Collections ({collectionGroups.length})</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {collectionGroups.map(([colName, items]) => {
              const approvedCount = items.filter((i) => i.status === 'Approved').length;
              const pendingCount = items.filter((i) => i.status === 'Pending Review').length;
              return (
                <div
                  key={colName}
                  className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono uppercase text-[#FF6A00] font-semibold">
                        Capsule Drop · {agency?.shortCode ?? 'Agency'} Design
                      </div>
                      <h3 className="text-lg font-bold text-black dark:text-white mt-0.5">
                        {colName}
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-zinc-500">
                      {approvedCount}/{items.length} Approved
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="border border-zinc-200 dark:border-zinc-800 p-2.5 flex items-center gap-2.5 bg-zinc-50/40 dark:bg-zinc-950/40"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-black dark:text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-500">
                            £{item.rrpGbp.toFixed(2)} · {item.status}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                    <span className="text-zinc-500">
                      {pendingCount > 0
                        ? `${pendingCount} awaiting your review`
                        : 'All collection concepts reviewed'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectSection('approvals')}
                      className="text-xs font-semibold text-[#FF6A00] hover:underline cursor-pointer"
                    >
                      Review in Approvals &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── AMAZON UK GROWTH (VINE, A+ MANAGER, MARKETING PACKAGES + CAMPAIGNS) ── */}
      {activeSection === 'campaigns' && (
        <div className="space-y-6">
          <AmazonGrowthHub brandId={pinnedBrandId} isMercentaAdmin={false} />

          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
              <Megaphone className="w-4 h-4 text-[#FF6A00]" />
              <span>Rights-Holder Ad Campaign Sign-Offs for {tenantTitle}</span>
            </div>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {(summary?.campaigns ?? []).map((c) => (
                <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-black dark:text-white">{c.name}</div>
                    <div className="text-[11px] text-zinc-500">
                      {c.adFormat} · {c.channel} · ASIN {c.asin}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono tabular-nums text-black dark:text-white">
                      Budget £{c.monthlyBudgetGbp.toLocaleString()}/mo · Sales £{c.attributedSalesGbp.toLocaleString()}
                    </span>
                    {c.status === 'awaiting_approval' ? (
                      <button
                        type="button"
                        onClick={() => void handleApproveCampaign(c.id, c.name)}
                        className="px-3 py-1.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold cursor-pointer"
                      >
                        Approve Rights-Holder Sign-Off
                      </button>
                    ) : (
                      <span className="font-mono uppercase text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        {c.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── PURCHASE ORDERS ── */}
      {activeSection === 'purchase-orders' && (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
          <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 text-sm font-bold text-black dark:text-white">
            {tenantTitle} Purchase Orders (Non-PII ASIN Scope)
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-3">Product / Owned ASIN</th>
                <th className="py-3 px-3">Amazon FC</th>
                <th className="py-3 px-3 text-right">Units</th>
                <th className="py-3 px-3 text-right">Partner Value</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(summary?.purchaseOrders ?? []).map((po) => (
                <tr key={po.id}>
                  <td className="py-3 px-4 font-mono font-semibold text-black dark:text-white">
                    {po.poNumber}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-black dark:text-white">{po.productTitle}</div>
                    <div className="font-mono text-[11px] text-zinc-500">
                      ASIN {po.asin} · SKU {po.sku}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400">{po.amazonFcCode}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{po.unitsRequested}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                    £{po.partnerPayoutValueGbp.toLocaleString()}
                  </td>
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
                        className="px-2.5 py-1.5 bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white text-[11px] font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Truck className="w-3.5 h-3.5 text-[#FF6A00]" />
                        <span>Fulfill with Mercenta</span>
                      </button>
                      {po.status === 'awaiting_confirmation' ? (
                        <button
                          type="button"
                          onClick={() => void handleAckPo(po.id, po.poNumber)}
                          className="px-2.5 py-1.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Ack PO
                        </button>
                      ) : (
                        <span className="font-mono uppercase text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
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

      {/* ── LOGISTICS & INVENTORY ── */}
      {activeSection === 'inventory' && (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
            <Boxes className="w-4 h-4 text-[#FF6A00]" />
            <span>UK Fulfilment Pathway &amp; Catalogued SKUs — {tenantTitle}</span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Active Hub: <strong className="text-black dark:text-white">{summary?.tenant.fulfilmentPathway}</strong>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {(amazonStore?.products ?? []).map((prod) => (
              <div key={prod.id} className="border border-zinc-200 dark:border-zinc-800 p-3.5">
                <div className="font-semibold text-black dark:text-white">{prod.title}</div>
                <div className="text-zinc-500 mt-0.5">{prod.material} · {prod.dispatchHub}</div>
                <div className="font-mono text-[11px] text-[#FF6A00] mt-2">
                  UK RRP: £{prod.priceGbp.toFixed(2)} · ASIN {prod.asin}
                </div>
              </div>
            ))}
            {(!amazonStore || amazonStore.products.length === 0) &&
              discoveredSkus.map((sku) => (
                <div key={sku.id} className="border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <div className="font-semibold text-black dark:text-white">{sku.title}</div>
                  <div className="text-zinc-500 mt-0.5">{sku.category} · {sku.variantSummary}</div>
                  <div className="font-mono text-[11px] text-[#FF6A00] mt-2">
                    UK RRP: £{sku.ukRrpGBP ?? 38} {sku.asinUk ? `· ASIN ${sku.asinUk}` : ''}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ── ROYALTIES & PAYOUTS ── */}
      {activeSection === 'royalties' && (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
          <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 text-sm font-bold text-black dark:text-white">
            {tenantTitle} Royalties &amp; Payout Statements
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">Statement Ref</th>
                <th className="py-3 px-3">Period</th>
                <th className="py-3 px-3 text-right">Gross PO Sales</th>
                <th className="py-3 px-3 text-right">Royalty Rate / Fee</th>
                <th className="py-3 px-3 text-right">Net Partner Payout</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(summary?.payouts ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono font-semibold text-black dark:text-white">
                    {p.statementRef}
                  </td>
                  <td className="py-3 px-3 text-zinc-500">{p.period}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    £{p.grossPoSalesGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-500">
                    -£{p.deductionsOrFeeGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#FF6A00]">
                    £{p.netPartnerPayoutGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono uppercase text-[11px] text-emerald-700 dark:text-emerald-400">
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
            className="lg:col-span-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3"
          >
            <h2 className="font-display text-sm font-bold text-black dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#FF6A00]" />
              <span>Raise Talent Commerce Case</span>
            </h2>
            <input
              type="text"
              value={caseSubject}
              onChange={(e) => setCaseSubject(e.target.value)}
              placeholder="Subject (e.g. Store Spotlight artwork / OPSS UK RP sync)"
              className="w-full px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
            />
            <textarea
              rows={4}
              value={caseBody}
              onChange={(e) => setCaseBody(e.target.value)}
              placeholder={`Describe your request for ${agency?.shortCode ?? 'Agency'} Ops · Powered by Mercenta…`}
              className="w-full px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
            >
              Open Ticket
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {(summary?.cases ?? []).map((c) => (
              <div key={c.id} className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#FF6A00]">{c.caseRef}</span>
                  <span className="font-mono uppercase text-[11px] text-zinc-500">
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
                    className="flex-1 px-3 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReplyCase(c.id)}
                    className="px-3 py-1.5 bg-black dark:bg-white text-white dark:text-black text-xs font-semibold cursor-pointer"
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
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-black dark:text-white">
            <MessageSquare className="w-4 h-4 text-[#FF6A00]" />
            <span>Direct Channel: {talentDisplayName} &harr; {summary?.tenant.accountManager}</span>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/40 dark:bg-zinc-950/40">
            {(summary?.liveMessages ?? []).map((msg) => (
              <div
                key={msg.id}
                className={`p-3 border text-xs ${
                  msg.senderType === 'partner'
                    ? 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] ml-8'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 mr-8'
                }`}
              >
                <div className="font-mono text-[11px] text-zinc-500 mb-0.5">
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
              placeholder={`Message ${summary?.tenant.accountManager ?? 'Talent Operations'}…`}
              className="flex-1 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* ── SETTINGS ── */}
      {activeSection === 'settings' && (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3 text-xs">
          <h2 className="font-display text-sm font-bold text-black dark:text-white">
            Isolated Talent Partner Account Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-mono text-[11px]">Representing Agency</div>
              <div className="font-semibold text-black dark:text-white mt-0.5">{agencyDisplayName}</div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-mono text-[11px]">Portal Contact</div>
              <div className="font-semibold text-black dark:text-white mt-0.5">{summary?.tenant.portalEmail}</div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-mono text-[11px]">Mercenta Account Lead</div>
              <div className="font-semibold text-black dark:text-white mt-0.5">{summary?.tenant.accountManager}</div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 p-3">
              <div className="text-zinc-500 font-mono text-[11px]">Amazon Vendor Code &amp; Boundary</div>
              <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {summary?.tenant.vendorCode} · Tenant Pinned · Zero Buyer PII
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
