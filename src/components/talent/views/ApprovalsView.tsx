import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useCommerce } from '@/context/TalentContext';
import {
  fetchTalentConcepts,
  resubmitTalentConcept,
  reviewTalentConcept,
  type MerchConceptDto,
  type TalentAgencyDto,
} from '@/lib/api/platformClient';
import { ApprovalItem, ApprovalType } from '@/types/talent';
import { StatusTag } from '@/components/talent/common/StatusTag';
import { MediaFrame } from '@/components/talent/common/MediaFrame';
import { Modal } from '@/components/talent/common/Modal';

const APPROVAL_TYPES: ('All' | ApprovalType)[] = [
  'All',
  'Product Concept',
  'Product Design',
  'Campaign Creative',
  'Brand Storefront',
  'Marketing Material',
  'Commercial Proposal',
];

const STATUS_FILTERS: ('All' | ApprovalItem['status'])[] = [
  'All',
  'Pending Review',
  'Changes Requested',
  'Approved',
  'Rejected',
];

interface ApprovalsViewProps {
  activeAgency?: TalentAgencyDto | null;
  isAgencyAdmin?: boolean;
}

export const ApprovalsView: React.FC<ApprovalsViewProps> = ({
  activeAgency = null,
}) => {
  const { approvals, decideApproval, addApprovalComment, settings } = useCommerce();

  const [typeFilter, setTypeFilter] = useState<'All' | ApprovalType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ApprovalItem['status']>('All');
  const [selectedId, setSelectedId] = useState<string>(approvals[0]?.id ?? '');
  const [decisionNote, setDecisionNote] = useState('');
  const [commentDraft, setCommentDraft] = useState('');

  // Live Synced Backend Concept Revisions Queue
  const [concepts, setConcepts] = useState<MerchConceptDto[]>([]);
  const [loadingConcepts, setLoadingConcepts] = useState(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [revisingConcept, setRevisingConcept] = useState<MerchConceptDto | null>(null);
  const [revTitle, setRevTitle] = useState('');
  const [revColorway, setRevColorway] = useState('');
  const [revMaterial, setRevMaterial] = useState('');
  const [revRrp, setRevRrp] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  const loadConcepts = useCallback(async () => {
    setLoadingConcepts(true);
    try {
      const res = await fetchTalentConcepts();
      setConcepts(res.concepts);
    } catch {
      // fallback gracefully
    } finally {
      setLoadingConcepts(false);
    }
  }, []);

  useEffect(() => {
    void loadConcepts();
  }, [loadConcepts]);

  const scopedConcepts = useMemo(() => {
    if (!activeAgency) return concepts;
    const match = concepts.filter((c) => c.agencyId === activeAgency.id);
    return match.length > 0 ? match : concepts;
  }, [concepts, activeAgency]);

  const filtered = useMemo(() => {
    return approvals.filter((a) => {
      const matchType = typeFilter === 'All' || a.type === typeFilter;
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      return matchType && matchStatus;
    });
  }, [approvals, typeFilter, statusFilter]);

  const activeApproval = useMemo(
    () =>
      approvals.find((a) => a.id === selectedId) ??
      filtered[0] ??
      approvals[0] ??
      null,
    [approvals, filtered, selectedId]
  );

  const handleDecision = (decision: 'Approved' | 'Rejected' | 'Changes Requested') => {
    if (!activeApproval) return;
    decideApproval(activeApproval.id, decision, decisionNote);
    setDecisionNote('');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApproval || !commentDraft.trim()) return;
    addApprovalComment(activeApproval.id, commentDraft);
    setCommentDraft('');
  };

  const openResubmitModal = (concept: MerchConceptDto) => {
    setRevisingConcept(concept);
    setRevTitle(concept.title);
    setRevColorway(concept.colorway);
    setRevMaterial(concept.materialSpec);
    setRevRrp(concept.rrpGbp.toString());
    setRevComment('Updated specification per talent inline feedback and resubmitted for final sign-off.');
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisingConcept) return;
    setSubmittingRev(true);
    try {
      const latestTalentFeedback = [...revisingConcept.revisions]
        .reverse()
        .find((r) => r.action === 'changes_requested');
      const res = await resubmitTalentConcept(revisingConcept.id, {
        title: revTitle.trim() || revisingConcept.title,
        colorway: revColorway.trim() || revisingConcept.colorway,
        materialSpec: revMaterial.trim() || revisingConcept.materialSpec,
        rrpGbp: Math.max(5, Number(revRrp) || revisingConcept.rrpGbp),
        targetArea: latestTalentFeedback?.targetArea ?? 'Design & Specification',
        comment: revComment.trim() || 'Resubmitted updated merchandise concept.',
      });
      setConcepts((prev) => prev.map((c) => (c.id === res.concept.id ? res.concept : c)));
      setSyncNotice(
        `Resubmitted ${res.concept.title} as v${res.concept.version} to ${res.concept.talentName}'s Talent Portal.`
      );
      setRevisingConcept(null);
    } finally {
      setSubmittingRev(false);
    }
  };

  const handleQuickAgencyDecision = async (
    conceptId: string,
    decision: 'Approved' | 'Rejected'
  ) => {
    const res = await reviewTalentConcept(conceptId, {
      decision,
      targetArea: 'Agency Operations',
      comment: `${decision} in Agency Studio.`,
    });
    setConcepts((prev) => prev.map((c) => (c.id === res.concept.id ? res.concept : c)));
    setSyncNotice(`Updated ${res.concept.title} status to ${res.concept.status}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1">
            {activeAgency ? `${activeAgency.shortCode} × Talent Sign-Off Workflow` : 'Agency & Talent Sign-Off Workflow'} · Live Synchronized
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Revisions &amp; Approvals Centre
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Receive inline revision notes directly from Talents, edit &amp; resubmit merchandise specs (v1 &rarr; v2), and review brand assets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-xs text-zinc-600 dark:text-zinc-300 bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 px-3 py-2">
            Reviewer: <strong className="text-zinc-900 dark:text-white">{settings.activeReviewerName}</strong>{' '}
            <span className="text-zinc-400">({settings.activeReviewerRole})</span>
          </div>
          <button
            type="button"
            onClick={() => void loadConcepts()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-zinc-900 dark:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingConcepts ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {syncNotice && (
        <div className="border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {syncNotice}
          </span>
          <button type="button" onClick={() => setSyncNotice(null)} className="font-mono underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* LIVE BIDIRECTIONAL TALENT ↔ AGENCY MERCH CONCEPT REVISION QUEUE */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 bg-zinc-50/70 dark:bg-zinc-950">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF6A00]" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Live Synced Talent Merchandise Concepts ({scopedConcepts.length})
            </h2>
          </div>
          <span className="text-[11px] font-mono text-zinc-500">
            Bidirectional Talent Portal &harr; Agency Design Team Feed
          </span>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {scopedConcepts.map((concept) => {
            const latestRevision = concept.revisions[concept.revisions.length - 1];
            const needsRevision = concept.status === 'Changes Requested';
            return (
              <div key={concept.id} className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <img
                    src={concept.imageUrl}
                    alt={concept.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-cover border border-zinc-200 dark:border-zinc-700 shrink-0 bg-zinc-50"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-zinc-500">
                        {concept.sku} · v{concept.version}
                      </span>
                      <StatusTag status={concept.status} />
                      <span className="text-[11px] font-medium text-[#FF6A00]">
                        {concept.talentName} · {concept.brandName}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                      {concept.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {concept.collectionName} · {concept.colorway} · {concept.materialSpec} · RRP £{concept.rrpGbp.toFixed(2)}
                    </p>
                    {latestRevision && (
                      <div
                        className={`mt-2 p-2.5 border text-xs ${
                          needsRevision
                            ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                            : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        <span className="font-mono text-[10px] uppercase font-semibold">
                          v{latestRevision.version} · {latestRevision.targetArea} ({latestRevision.authorName}):
                        </span>{' '}
                        <span>“{latestRevision.comment}”</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {needsRevision ? (
                    <button
                      type="button"
                      onClick={() => openResubmitModal(concept)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Edit &amp; Resubmit Revision</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openResubmitModal(concept)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-medium hover:border-[#FF6A00] cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Push Revision</span>
                    </button>
                  )}
                  {concept.status === 'Pending Review' && (
                    <button
                      type="button"
                      onClick={() => void handleQuickAgencyDecision(concept.id, 'Approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Force Sign-Off</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters for Legacy Audit Records */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {APPROVAL_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                typeFilter === t
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-black font-medium'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ApprovalItem['status'])}
          aria-label="Filter approvals by status"
          className="px-3 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All Statuses' : s}
            </option>
          ))}
        </select>
      </div>

      {/* Split Master-Detail Approval Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500">
              No approval records match your active filters.
            </div>
          ) : (
            filtered.map((item) => {
              const isSelected = activeApproval?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-50 dark:bg-zinc-900 ring-1 ring-inset ring-zinc-900/15'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono-tabular text-[11px] text-zinc-500">
                      {item.reference} · {item.type}
                    </span>
                    <StatusTag status={item.status} />
                  </div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-white line-clamp-1">{item.title}</p>
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px] text-zinc-500">
                    <span className="truncate">{item.linkedName}</span>
                    <span className="font-mono-tabular shrink-0">{item.submissionDate}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-6 space-y-6">
          {activeApproval ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                <div>
                  <p className="font-mono-tabular text-xs text-zinc-500">
                    {activeApproval.reference} · {activeApproval.type} · Submitted{' '}
                    {activeApproval.submissionDate}
                  </p>
                  <h2 className="text-lg font-bold text-zinc-900 dark:text-white mt-1">{activeApproval.title}</h2>
                  <p className="text-xs text-zinc-500 mt-1">
                    Associated Record:{' '}
                    <strong className="text-zinc-800 dark:text-zinc-200">{activeApproval.linkedName}</strong> · By{' '}
                    {activeApproval.submittedBy}
                  </p>
                </div>
                <StatusTag status={activeApproval.status} />
              </div>

              {activeApproval.previewImage && (
                <div className="max-w-md">
                  <MediaFrame
                    src={activeApproval.previewImage}
                    alt={activeApproval.linkedName}
                    aspectClass="aspect-[4/3]"
                    imgClassName="object-cover object-top"
                  />
                </div>
              )}

              <div>
                <h3 className="text-xs font-medium text-zinc-500 mb-1">Review Brief</h3>
                <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                  {activeApproval.description}
                </p>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Decision Note (Optional — attached to audit history &amp; comments)
                </label>
                <input
                  type="text"
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Enter note for product/campaign team..."
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
                />
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleDecision('Approved')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Changes Requested')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Request Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Rejected')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#FF6A00] hover:bg-[#E55F00] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-5">
                <h3 className="text-xs font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Comments ({activeApproval.comments.length})</span>
                </h3>

                {activeApproval.comments.length === 0 ? (
                  <p className="text-xs text-zinc-500">No comments recorded yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {activeApproval.comments.map((c) => (
                      <li
                        key={c.id}
                        className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-zinc-900 dark:text-white">
                            {c.author} <span className="font-normal text-zinc-500">· {c.role}</span>
                          </span>
                          <span className="font-mono-tabular text-[11px] text-zinc-400">
                            {c.timestamp}
                          </span>
                        </div>
                        <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{c.text}</p>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={handleAddComment} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder="Add a comment to this approval thread..."
                    className="flex-1 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-medium text-white bg-zinc-900 dark:bg-[#FF6A00] hover:bg-[#FF6A00] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Add Comment
                  </button>
                </form>
              </div>
            </>
          ) : (
            <p className="text-sm text-zinc-500">Select an approval record to inspect.</p>
          )}
        </div>
      </div>

      {/* Resubmit Revision Modal */}
      <Modal
        open={Boolean(revisingConcept)}
        onClose={() => setRevisingConcept(null)}
        title={`Edit & Resubmit ${revisingConcept?.sku ?? ''} (v${revisingConcept?.version ?? 1} → v${(revisingConcept?.version ?? 1) + 1})`}
        subtitle="Changes push directly to the Talent Portal Concept Approval feed"
      >
        <form onSubmit={(e) => void handleSubmitRevision(e)} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Concept Title</label>
            <input
              type="text"
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Colorway</label>
              <input
                type="text"
                value={revColorway}
                onChange={(e) => setRevColorway(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">UK RRP (£)</label>
              <input
                type="number"
                step="0.01"
                min="5"
                value={revRrp}
                onChange={(e) => setRevRrp(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Material &amp; GSM Spec</label>
            <input
              type="text"
              value={revMaterial}
              onChange={(e) => setRevMaterial(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Designer Revision Note for Talent</label>
            <textarea
              rows={3}
              required
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setRevisingConcept(null)}
              className="px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingRev}
              className="px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold"
            >
              Resubmit to Talent Portal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
