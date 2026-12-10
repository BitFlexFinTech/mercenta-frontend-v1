import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Megaphone,
  MessageSquare,
  Plus,
  PoundSterling,
  RefreshCw,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { OperatingVertical } from '@/data/verticalData';
import {
  advanceOnboardingStage,
  createAdminCampaign,
  fetchAdminOverview,
  replyAdminCase,
  sendAdminMessage,
  updateAdminCampaign,
  updateAdminCaseStatus,
  updateAdminPoStatus,
  type AdminOverviewResponse,
  type UnifiedCampaignDto,
  type UnifiedCaseDto,
  type UnifiedOnboardingDto,
  type UnifiedPoDto,
} from '@/lib/api/platformClient';
import { PoDhlFulfillmentModal } from '../dhl/PoDhlFulfillmentModal';

export type UnifiedWorkflowMode =
  | 'onboarding'
  | 'helpdesk'
  | 'messages'
  | 'ads'
  | 'operations';

const ONBOARDING_STAGES: UnifiedOnboardingDto['stage'][] = [
  'applied',
  'commercial_review',
  'compliance_gate',
  'catalog_ready',
  'live',
];

const AD_FORMATS_BY_VERTICAL: Record<OperatingVertical, string[]> = {
  core: [
    'Sponsored Products',
    'Sponsored Brands',
    'Sponsored Display',
    'Brand Store Spotlight',
  ],
  bws: [
    'Sponsored Products (18+ Age-Gated)',
    'Sponsored Brands (18+ Restricted)',
    'Sponsored Display (Alcohol 18+)',
  ],
  talent_commerce: [
    'Sponsored Brands (Talent Store)',
    'Store Spotlight',
    'Sponsored Display',
    'Creator Brand Store Takeover',
  ],
};

const MODE_TITLES: Record<UnifiedWorkflowMode, { title: string; subtitle: string }> = {
  onboarding: {
    title: 'Unified Multi-Vertical Onboarding Pipeline',
    subtitle:
      'Single intake workflow across Core Wholesale, BWS Whisky/Spirits (HMRC AWRS + Bond), and Talent IP (CAA Side-Letter & OPSS SCPN).',
  },
  helpdesk: {
    title: 'Unified Partner Helpdesk & SLA Cases',
    subtitle:
      'Connected directly with Brand CRM profiles, fulfillment tracks, and partner tickets across Core, BWS, and Talent Commerce.',
  },
  messages: {
    title: 'Unified Partner Live Team Chat',
    subtitle:
      'Real-time bidirectional threads between Mercenta Operations and every isolated partner tenant, synchronized with Brand CRM.',
  },
  ads: {
    title: 'Unified Ads Manager & Ad Spend',
    subtitle:
      'Single-tab multi-workspace Ads Manager & Spend control. Launch campaigns across Core Wholesale, BWS Spirits (18+ / no Alexa Voice), and Talent Commerce with automatic policy enforcement.',
  },
  operations: {
    title: 'Unified Purchase Orders & Financial Spread Ledger',
    subtitle:
      'Track Amazon UK (1P) POs alongside internal commercial spreads and 1-click Mercenta shipment dispatch.',
  },
};

export const UnifiedWorkflowsPanel: React.FC<{ mode: UnifiedWorkflowMode }> = ({ mode }) => {
  const [vertical, setVertical] = useState<'all' | OperatingVertical>('all');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Helpdesk state
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Chat state
  const [selectedChatBrandId, setSelectedChatBrandId] = useState<string>('the-glenallachie');
  const [chatText, setChatText] = useState('');

  // Ads Manager & Spend state
  const [adCopyTest, setAdCopyTest] = useState(
    'Single-estate Speyside craftsmanship · Enjoy responsibly (18+)'
  );
  const [showCampaignBuilder, setShowCampaignBuilder] = useState(false);
  const [builderVertical, setBuilderVertical] = useState<OperatingVertical>('core');
  const [builderBrandId, setBuilderBrandId] = useState('');
  const [builderName, setBuilderName] = useState('');
  const [builderAsin, setBuilderAsin] = useState('');
  const [builderFormat, setBuilderFormat] = useState(AD_FORMATS_BY_VERTICAL.core[0]);
  const [builderChannel, setBuilderChannel] = useState('Amazon UK Sponsored Ads');
  const [builderHeadline, setBuilderHeadline] = useState('');
  const [builderBudget, setBuilderBudget] = useState(2500);
  const [builderAgeGate, setBuilderAgeGate] = useState(true);
  const [builderRightsSignOff, setBuilderRightsSignOff] = useState(true);
  const [builderBusy, setBuilderBusy] = useState(false);

  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetDraft, setBudgetDraft] = useState(0);

  const [fulfillingPo, setFulfillingPo] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminOverview(vertical);
      setData(res);
      if (res.cases.length > 0) {
        setSelectedCaseId((prev) =>
          prev && res.cases.some((c) => c.id === prev) ? prev : res.cases[0].id
        );
      }
      if (res.tenants.length > 0) {
        setSelectedChatBrandId((prev) =>
          res.tenants.some((t) => t.id === prev) ? prev : res.tenants[0].id
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load unified module');
    } finally {
      setLoading(false);
    }
  }, [vertical]);

  useEffect(() => {
    void load();
  }, [load]);

  const tenants = useMemo(() => data?.tenants ?? [], [data]);
  const activeCase: UnifiedCaseDto | null = useMemo(
    () => data?.cases.find((c) => c.id === selectedCaseId) ?? data?.cases[0] ?? null,
    [data, selectedCaseId]
  );
  const activeCaseTenant = useMemo(
    () => tenants.find((t) => t.id === activeCase?.brandId) ?? null,
    [tenants, activeCase]
  );

  const chatMessages = useMemo(
    () => (data?.liveMessages ?? []).filter((m) => m.brandId === selectedChatBrandId),
    [data, selectedChatBrandId]
  );
  const activeChatTenant = useMemo(
    () => tenants.find((t) => t.id === selectedChatBrandId) ?? null,
    [tenants, selectedChatBrandId]
  );

  const builderBrands = useMemo(
    () => tenants.filter((t) => t.vertical === builderVertical),
    [tenants, builderVertical]
  );
  const selectedBuilderBrand = useMemo(
    () => builderBrands.find((b) => b.id === builderBrandId) ?? builderBrands[0] ?? null,
    [builderBrands, builderBrandId]
  );

  // Sync builder defaults when workspace or brands update
  useEffect(() => {
    if (builderBrands.length > 0 && !builderBrands.some((b) => b.id === builderBrandId)) {
      const first = builderBrands[0];
      setBuilderBrandId(first.id);
      setBuilderAsin(first.ownedAsins[0] || '');
    }
  }, [builderBrands, builderBrandId]);

  useEffect(() => {
    setBuilderFormat(AD_FORMATS_BY_VERTICAL[builderVertical][0]);
  }, [builderVertical]);

  useEffect(() => {
    if (selectedBuilderBrand && !selectedBuilderBrand.ownedAsins.includes(builderAsin)) {
      setBuilderAsin(selectedBuilderBrand.ownedAsins[0] || '');
    }
  }, [selectedBuilderBrand, builderAsin]);

  const bwsCopyViolations = useMemo(() => {
    const violations: string[] = [];
    const textToInspect = (builderHeadline.trim() || adCopyTest).toLowerCase();
    if (/(get drunk|binge|shot challenge|party hard|college|teen|student|youth)/.test(textToInspect)) {
      violations.push('CAP Rule 18.1: Prohibited youth/excessive drinking appeal detected.');
    }
    if (/(boosts confidence|cures|healthy|hangover cure|mood booster)/.test(textToInspect)) {
      violations.push('CAP Rule 18.7: Therapeutic or social-success alcohol claim prohibited.');
    }
    return violations;
  }, [adCopyTest, builderHeadline]);

  const campaigns = useMemo(() => data?.campaigns ?? [], [data]);
  const totalBudgetGbp = campaigns.reduce((s, c) => s + c.monthlyBudgetGbp, 0);
  const totalSpendGbp = campaigns.reduce((s, c) => s + c.spendGbp, 0);
  const totalSalesGbp = campaigns.reduce((s, c) => s + c.attributedSalesGbp, 0);
  const avgAcosPct =
    totalSalesGbp > 0 ? Number(((totalSpendGbp / totalSalesGbp) * 100).toFixed(1)) : 0;

  const handleAdvanceStage = async (item: UnifiedOnboardingDto, nextStage: UnifiedOnboardingDto['stage']) => {
    await advanceOnboardingStage(item.id, nextStage);
    setNotice(`Moved ${item.brandName} onboarding to ${nextStage.replace(/_/g, ' ')}.`);
    await load();
  };

  const handleSendCaseReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !replyText.trim()) return;
    await replyAdminCase(activeCase.id, replyText.trim(), 'Super Admin — Mercenta Ops');
    setReplyText('');
    setNotice(`Replied to ${activeCase.caseRef}`);
    await load();
  };

  const handleCaseStatus = async (caseItem: UnifiedCaseDto, status: UnifiedCaseDto['status']) => {
    await updateAdminCaseStatus(caseItem.id, status);
    setNotice(`${caseItem.caseRef} updated to ${status}`);
    await load();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatBrandId || !chatText.trim()) return;
    await sendAdminMessage(selectedChatBrandId, chatText.trim());
    setChatText('');
    await load();
  };

  const handleCampaignToggle = async (camp: UnifiedCampaignDto) => {
    const nextStatus = camp.status === 'active' ? 'paused' : 'active';
    await updateAdminCampaign(camp.id, { status: nextStatus });
    setNotice(`Campaign "${camp.name}" set to ${nextStatus}`);
    await load();
  };

  const handleSaveCampaignBudget = async (campId: string) => {
    await updateAdminCampaign(campId, { monthlyBudgetGbp: budgetDraft });
    setEditingBudgetId(null);
    setNotice('Campaign monthly budget updated.');
    await load();
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuilderBrand) return;
    setBuilderBusy(true);
    setErrorMsg(null);
    try {
      const res = await createAdminCampaign({
        brandId: selectedBuilderBrand.id,
        name: builderName.trim(),
        asin: builderAsin,
        adFormat: builderFormat,
        channel: builderChannel,
        headline: builderHeadline.trim(),
        monthlyBudgetGbp: builderBudget,
        ageGate18Plus: builderVertical === 'bws' ? builderAgeGate : true,
        rightsSignOffConfirmed: builderVertical === 'talent_commerce' ? builderRightsSignOff : true,
      });
      setNotice(`Launched campaign "${res.campaign.name}" for ${res.campaign.brandName}.`);
      setBuilderName('');
      setBuilderHeadline('');
      setShowCampaignBuilder(false);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Campaign creation rejected by compliance policy');
    } finally {
      setBuilderBusy(false);
    }
  };

  const handlePoAdvance = async (po: UnifiedPoDto, nextStatus: UnifiedPoDto['status']) => {
    await updateAdminPoStatus(po.id, nextStatus);
    setNotice(`PO ${po.poNumber} updated to ${nextStatus.replace(/_/g, ' ')}`);
    await load();
  };

  const meta = MODE_TITLES[mode];

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1.5">
            UNIFIED OPERATIONS WORKSPACE
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-black dark:text-white">
            {meta.title}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-3xl">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-1">
            {(['all', 'core', 'bws', 'talent_commerce'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVertical(v)}
                className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                  vertical === v
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                {v === 'all' ? 'All' : v === 'talent_commerce' ? 'Talent' : v.toUpperCase()}
              </button>
            ))}
          </div>
          {mode === 'ads' && (
            <button
              type="button"
              onClick={() => setShowCampaignBuilder((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Campaign</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-xs font-medium text-black dark:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="border border-[#FF6A00] bg-white dark:bg-[#0B0B0D] px-4 py-2.5 text-xs text-black dark:text-white flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FF6A00]" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-mono text-[11px] text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-900 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="font-mono text-[11px] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── ONBOARDING ── */}
      {mode === 'onboarding' && (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">Brand / Partner</th>
                <th className="py-3 px-3">Vertical</th>
                <th className="py-3 px-3">Regulatory Gate</th>
                <th className="py-3 px-3">Lead</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-4 text-right">Advance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(data?.onboarding ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-black dark:text-white">{item.brandName}</div>
                    <div className="text-[11px] text-zinc-500">{item.country}</div>
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-[#FF6A00] uppercase">
                    {item.vertical === 'talent_commerce' ? 'TALENT' : item.vertical.toUpperCase()}
                  </td>
                  <td className="py-3 px-3 text-zinc-700 dark:text-zinc-300">{item.regulatoryCheck}</td>
                  <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400">{item.assignedLead}</td>
                  <td className="py-3 px-3 font-mono text-[11px] uppercase text-black dark:text-white">
                    {item.stage.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <select
                      aria-label={`Stage for ${item.brandName}`}
                      value={item.stage}
                      onChange={(e) =>
                        void handleAdvanceStage(item, e.target.value as UnifiedOnboardingDto['stage'])
                      }
                      className="px-2 py-1 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white text-xs"
                    >
                      {ONBOARDING_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── HELPDESK (CONNECTED TO BRAND CRM) ── */}
      {mode === 'helpdesk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] divide-y divide-zinc-100 dark:divide-zinc-800">
            {(data?.cases ?? []).map((c) => {
              const selected = activeCase?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCaseId(c.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer border ${
                    selected
                      ? 'bg-orange-50/50 dark:bg-zinc-900 border-[#FF6A00]/60'
                      : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-[#FF6A00] font-semibold">
                      {c.caseRef} · {c.vertical === 'talent_commerce' ? 'TALENT' : c.vertical.toUpperCase()}
                    </span>
                    <span className="uppercase text-zinc-500">{c.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="text-xs font-semibold text-black dark:text-white mt-1">
                    {c.subject}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">
                    {c.brandName} {c.relatedPoNumber ? `· ${c.relatedPoNumber}` : ''}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 flex flex-col justify-between gap-4 min-h-[420px]">
            {activeCase ? (
              <>
                <div className="space-y-4">
                  <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-[11px] text-[#FF6A00] font-semibold">
                        {activeCase.caseRef} · {activeCase.brandName}
                      </div>
                      <h2 className="font-display text-base font-bold text-black dark:text-white mt-0.5">
                        {activeCase.subject}
                      </h2>
                      {activeCaseTenant && (
                        <div className="text-[11px] font-mono text-zinc-500 mt-1">
                          CRM Owner: {activeCaseTenant.accountManager} · Track:{' '}
                          {activeCaseTenant.fulfillmentTrack === 'local_storage_weprep'
                            ? 'Local Storage (WePrep)'
                            : 'Direct Shipment'}{' '}
                          · {activeCaseTenant.ownedAsins.length} ASINs · {activeCaseTenant.collectionAddresses.length} Saved Origin(s)
                        </div>
                      )}
                    </div>
                    <select
                      aria-label="Case status"
                      value={activeCase.status}
                      onChange={(e) =>
                        void handleCaseStatus(activeCase, e.target.value as UnifiedCaseDto['status'])
                      }
                      className="px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white text-xs"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="escalated">Escalated</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>

                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {activeCase.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3 border text-xs ${
                          m.senderType === 'mercenta_ops'
                            ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 ml-6'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 mb-1">
                          <span className="font-semibold text-black dark:text-white">{m.senderName}</span>
                          <span>{m.createdAt.slice(0, 16).replace('T', ' ')}</span>
                        </div>
                        <p className="text-zinc-800 dark:text-zinc-200">{m.body}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={(e) => void handleSendCaseReply(e)} className="border-t border-zinc-200 dark:border-zinc-800 pt-3 flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply as Super Admin / Mercenta Ops…"
                    className="flex-1 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Reply</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="text-xs text-zinc-500 flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                <span>Select a case to inspect thread.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── LIVE CHAT MESSAGES (CONNECTED TO BRAND CRM) ── */}
      {mode === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] divide-y divide-zinc-100 dark:divide-zinc-800">
            {(data?.tenants ?? []).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedChatBrandId(t.id)}
                className={`w-full text-left px-4 py-3 cursor-pointer border ${
                  selectedChatBrandId === t.id
                    ? 'bg-orange-50/50 dark:bg-zinc-900 border-[#FF6A00]/60'
                    : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-950'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-black dark:text-white">
                  <span>{t.name}</span>
                  <span className="font-mono text-[10px] text-[#FF6A00] uppercase">
                    {t.vertical === 'talent_commerce' ? 'TALENT' : t.vertical}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  {t.portalEmail} · {t.fulfillmentTrack === 'local_storage_weprep' ? 'WePrep' : 'Direct'}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 flex flex-col justify-between gap-4 min-h-[420px]">
            {activeChatTenant && (
              <div className="border-b border-zinc-200 dark:border-zinc-800 pb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-black dark:text-white">{activeChatTenant.name}</span>
                  <span className="ml-2 font-mono text-[11px] text-zinc-500">
                    Lead: {activeChatTenant.accountManager} · {activeChatTenant.vendorCode}
                  </span>
                </div>
                <span className="font-mono text-[11px] px-2 py-0.5 border border-zinc-200 dark:border-zinc-800">
                  {activeChatTenant.fulfillmentTrack === 'local_storage_weprep'
                    ? 'Local Storage (WePrep)'
                    : 'Direct Shipment'}
                </span>
              </div>
            )}

            <div className="space-y-3 overflow-y-auto max-h-80">
              {chatMessages.length === 0 ? (
                <div className="text-xs text-zinc-500 py-8 text-center">
                  No messages yet for this partner channel. Send the first message below.
                </div>
              ) : (
                chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 border text-xs ${
                      msg.senderType === 'mercenta_ops'
                        ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 ml-8'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 mb-1">
                      <span className="font-semibold text-black dark:text-white">{msg.senderName}</span>
                      <span>{msg.createdAt.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                    <p className="text-zinc-800 dark:text-zinc-200">{msg.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={(e) => void handleSendChat(e)} className="border-t border-zinc-200 dark:border-zinc-800 pt-3 flex gap-2">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Message selected partner channel directly…"
                className="flex-1 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── SINGLE-TAB UNIFIED ADS MANAGER & AD SPEND ── */}
      {mode === 'ads' && (
        <div className="space-y-4">
          {/* Ad Spend & Performance KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total Monthly Budget', value: `£${totalBudgetGbp.toLocaleString('en-GB')}` },
              { label: 'Spend to Date', value: `£${totalSpendGbp.toLocaleString('en-GB')}` },
              { label: 'Attributed Sales', value: `£${totalSalesGbp.toLocaleString('en-GB')}` },
              { label: 'Blended ACOS', value: `${avgAcosPct}%` },
            ].map((k) => (
              <div
                key={k.label}
                className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4"
              >
                <div className="text-[11px] font-mono uppercase text-zinc-500">{k.label}</div>
                <div className="font-mono text-xl font-bold text-black dark:text-white mt-1 tabular-nums">
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          {/* Multi-Workspace Campaign Builder */}
          {showCampaignBuilder && (
            <form
              onSubmit={(e) => void handleCreateCampaign(e)}
              className="border border-[#FF6A00] bg-white dark:bg-[#0B0B0D] p-5 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#FF6A00] font-bold">
                    CROSS-WORKSPACE CAMPAIGN LAUNCHER
                  </div>
                  <h2 className="font-display text-base font-bold text-black dark:text-white mt-0.5">
                    Create Campaign with Workspace Ad Compliance Guardrails
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCampaignBuilder(false)}
                  className="px-3 py-1 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-mono text-zinc-500 mb-1">1. Target Workspace</label>
                  <select
                    value={builderVertical}
                    onChange={(e) => setBuilderVertical(e.target.value as OperatingVertical)}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-semibold text-black dark:text-white"
                  >
                    <option value="core">Core Wholesale (ASA UK)</option>
                    <option value="bws">BWS Spirits &amp; Wine (18+ / No Alexa Voice)</option>
                    <option value="talent_commerce">Talent Commerce (CAA Rights Sign-Off)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-zinc-500 mb-1">2. Brand Tenant</label>
                  <select
                    value={selectedBuilderBrand?.id || ''}
                    onChange={(e) => setBuilderBrandId(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-semibold text-black dark:text-white"
                  >
                    {builderBrands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-zinc-500 mb-1">3. Owned Brand ASIN</label>
                  <select
                    value={builderAsin}
                    onChange={(e) => setBuilderAsin(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono font-bold text-black dark:text-white"
                  >
                    {(selectedBuilderBrand?.ownedAsins ?? []).map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-zinc-500 mb-1">Campaign Name</label>
                  <input
                    type="text"
                    required
                    value={builderName}
                    onChange={(e) => setBuilderName(e.target.value)}
                    placeholder="e.g. Speyside Autumn Single Malt Push"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-mono text-zinc-500 mb-1">
                    Allowed Ad Format ({builderVertical.toUpperCase()})
                  </label>
                  <select
                    value={builderFormat}
                    onChange={(e) => setBuilderFormat(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  >
                    {AD_FORMATS_BY_VERTICAL[builderVertical].map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-zinc-500 mb-1">Monthly Budget (&pound; GBP)</label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={builderBudget}
                    onChange={(e) => setBuilderBudget(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono font-bold text-black dark:text-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-mono text-zinc-500 mb-1">Ad Headline / Creative Copy</label>
                  <input
                    type="text"
                    required
                    value={builderHeadline}
                    onChange={(e) => setBuilderHeadline(e.target.value)}
                    placeholder="Enter ad copy (auto-checked against CAP / ASA UK rules)…"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-mono text-zinc-500 mb-1">Ad Channel</label>
                  <select
                    value={builderChannel}
                    onChange={(e) => setBuilderChannel(e.target.value)}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                  >
                    <option value="Amazon UK Sponsored Ads">Amazon UK Sponsored Ads</option>
                    <option value="Amazon DSP UK">Amazon DSP UK</option>
                  </select>
                </div>
              </div>

              {/* Workspace-specific Policy Requirement Banner & Checkboxes */}
              <div className="p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2">
                {builderVertical === 'bws' && (
                  <>
                    <div className="font-semibold text-[#FF6A00]">
                      BWS Alcohol Policy: Alexa Voice Ads are permanently blocked. CAP Section 18 &amp; 18+ UK Age-Gate enforced.
                    </div>
                    <label className="flex items-center gap-2 text-black dark:text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={builderAgeGate}
                        onChange={(e) => setBuilderAgeGate(e.target.checked)}
                        className="accent-[#FF6A00]"
                      />
                      <span>Confirm 18+ UK Age-Gate Targeting &amp; Portman Group Alcohol Compliance</span>
                    </label>
                  </>
                )}
                {builderVertical === 'talent_commerce' && (
                  <>
                    <div className="font-semibold text-[#FF6A00]">
                      Talent Commerce Policy: Requires CAA / Talent Rights-Holder approval &amp; verified Brand Store ASIN.
                    </div>
                    <label className="flex items-center gap-2 text-black dark:text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={builderRightsSignOff}
                        onChange={(e) => setBuilderRightsSignOff(e.target.checked)}
                        className="accent-[#FF6A00]"
                      />
                      <span>Confirm CAA / Rights-Holder Creative Sign-Off Recorded</span>
                    </label>
                  </>
                )}
                {builderVertical === 'core' && (
                  <div className="text-zinc-600 dark:text-zinc-400">
                    Core Wholesale Policy: Standard ASA UK advertising standards and owned ASIN verification active.
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={builderBusy || !builderName.trim() || !builderHeadline.trim()}
                  className="px-6 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold cursor-pointer disabled:opacity-40"
                >
                  {builderBusy ? 'Validating & Launching…' : 'Launch Compliant Campaign'}
                </button>
              </div>
            </form>
          )}

          {/* Interactive CAP/ASA Compliance Linter */}
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-black dark:text-white">
                <Megaphone className="w-4 h-4 text-[#FF6A00]" />
                <span>UK CAP / ASA Copy &amp; Alcohol Policy Pre-Check</span>
              </div>
              <span className="font-mono text-[11px] text-zinc-500">
                BWS Alcohol: Alexa Voice Blocked · 18+ Targeting Enforced
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={adCopyTest}
                onChange={(e) => setAdCopyTest(e.target.value)}
                className="flex-1 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white"
                placeholder="Test ad headline or body against CAP Section 18 rules…"
              />
              <div className="px-3 py-2 border border-zinc-200 dark:border-zinc-800 text-xs font-mono flex items-center gap-2">
                {bwsCopyViolations.length === 0 ? (
                  <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> CAP 18+ Cleared
                  </span>
                ) : (
                  <span className="text-red-700 dark:text-red-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Blocked ({bwsCopyViolations.length})
                  </span>
                )}
              </div>
            </div>
            {bwsCopyViolations.map((v) => (
              <div key={v} className="text-[11px] text-red-700 dark:text-red-400 font-mono">
                {v}
              </div>
            ))}
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Campaign &amp; Brand</th>
                  <th className="py-3 px-3">Workspace</th>
                  <th className="py-3 px-3">Channel &amp; Format</th>
                  <th className="py-3 px-3">Policy Gate</th>
                  <th className="py-3 px-3 text-right">Monthly Budget</th>
                  <th className="py-3 px-3 text-right">Spend / Sales (ACOS)</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-black dark:text-white">{c.name}</div>
                      <div className="text-[11px] text-zinc-500">
                        {c.brandName} · ASIN {c.asin}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#FF6A00] uppercase">
                      {c.vertical === 'talent_commerce' ? 'TALENT' : c.vertical.toUpperCase()}
                    </td>
                    <td className="py-3 px-3 text-zinc-700 dark:text-zinc-300">
                      <div>{c.adFormat}</div>
                      <div className="text-[11px] text-zinc-500">{c.channel}</div>
                    </td>
                    <td className="py-3 px-3 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                      {c.policyGateLabel}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-black dark:text-white">
                      {editingBudgetId === c.id ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            value={budgetDraft}
                            onChange={(e) => setBudgetDraft(parseInt(e.target.value, 10) || 0)}
                            className="w-20 px-2 py-1 border border-[#FF6A00] bg-white dark:bg-zinc-950 font-mono text-right"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveCampaignBudget(c.id)}
                            className="px-2 py-1 bg-[#FF6A00] text-white text-[10px] font-bold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBudgetId(c.id);
                            setBudgetDraft(c.monthlyBudgetGbp);
                          }}
                          className="hover:text-[#FF6A00] underline decoration-dotted cursor-pointer"
                          title="Edit monthly budget"
                        >
                          &pound;{c.monthlyBudgetGbp.toLocaleString()}/mo
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <div className="text-black dark:text-white font-semibold">
                        &pound;{c.spendGbp.toLocaleString()} &rarr; &pound;{c.attributedSalesGbp.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-zinc-500">{c.acosPct}% ACOS</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleCampaignToggle(c)}
                        className="px-2.5 py-1 border border-zinc-300 dark:border-zinc-700 hover:border-[#FF6A00] text-[11px] font-mono font-semibold text-black dark:text-white cursor-pointer"
                      >
                        {c.status === 'active' ? 'ACTIVE (Pause)' : `${c.status.toUpperCase()} (Activate)`}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── UNIFIED OPERATIONS (POs & FINANCIALS) ── */}
      {mode === 'operations' && (
        <div className="space-y-6">
          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
            <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs font-semibold text-black dark:text-white">
              <ClipboardList className="w-4 h-4 text-[#FF6A00]" />
              <span>Unified Amazon UK Vendor Central Purchase Orders (1P)</span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">PO Number</th>
                  <th className="py-3 px-3">Partner / ASIN</th>
                  <th className="py-3 px-3">Amazon FC</th>
                  <th className="py-3 px-3 text-right">Partner Cost</th>
                  <th className="py-3 px-3 text-right">Internal 1P Resale</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {(data?.purchaseOrders ?? []).map((po) => (
                  <tr key={po.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-black dark:text-white">
                      <div>{po.poNumber}</div>
                      <div className="text-[11px] text-[#FF6A00] uppercase">
                        {po.vertical === 'talent_commerce' ? 'TALENT' : po.vertical} · {po.vendorCode}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-black dark:text-white">{po.brandName}</div>
                      <div className="text-[11px] text-zinc-500">
                        {po.asin} · {po.unitsRequested} units
                      </div>
                    </td>
                    <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400">
                      <div>{po.amazonFcCode}</div>
                      <div className="text-[11px]">{po.fulfilmentPathway}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-black dark:text-white">
                      £{po.partnerPayoutValueGbp.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#FF6A00] font-semibold">
                      £{(po.internalResaleValueGbp ?? po.partnerPayoutValueGbp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFulfillingPo({
                              poNumber: po.poNumber,
                              brandId: po.brandId,
                              brandName: po.brandName,
                              asin: po.asin,
                              unitsRequested: po.unitsRequested,
                              partnerPayoutValueGbp: po.partnerPayoutValueGbp,
                              amazonFcCode: po.amazonFcCode,
                              sku: po.sku,
                              productTitle: `${po.brandName} - ${po.asin}`,
                              deliveryWindowEnd: po.deliveryWindowEnd || 'Dec 02, 2026',
                            })
                          }
                          className="px-2 py-1 bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white text-xs font-semibold cursor-pointer flex items-center gap-1 shrink-0"
                          title="Fulfill via Mercenta Express Network Portal"
                        >
                          <Truck className="w-3.5 h-3.5 text-[#FF6A00]" />
                          <span>Mercenta</span>
                        </button>
                        <select
                          aria-label={`PO status for ${po.poNumber}`}
                          value={po.status}
                          onChange={(e) =>
                            void handlePoAdvance(po, e.target.value as UnifiedPoDto['status'])
                          }
                          className="px-2 py-1 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white text-xs"
                        >
                          <option value="awaiting_confirmation">Awaiting Confirmation</option>
                          <option value="acknowledged">Acknowledged</option>
                          <option value="rejected">Rejected</option>
                          <option value="asn_queued">ASN Queued</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="received_fc">Received at FC</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] overflow-x-auto">
            <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs font-semibold text-black dark:text-white">
              <PoundSterling className="w-4 h-4 text-[#FF6A00]" />
              <span>Unified Payout, Royalty &amp; Mercenta Gross Spread Statements</span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Statement Ref</th>
                  <th className="py-3 px-3">Tenant / Vertical</th>
                  <th className="py-3 px-3">Period</th>
                  <th className="py-3 px-3 text-right">Gross PO Sales</th>
                  <th className="py-3 px-3 text-right">Net Partner Payout</th>
                  <th className="py-3 px-3 text-right">Internal Gross Spread</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {(data?.payouts ?? []).map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-black dark:text-white">
                      {p.statementRef}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-black dark:text-white">{p.brandName}</span>{' '}
                      <span className="font-mono text-[10px] text-[#FF6A00] uppercase">
                        ({p.vertical === 'talent_commerce' ? 'TALENT' : p.vertical})
                      </span>
                    </td>
                    <td className="py-3 px-3 text-zinc-500">{p.period}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      £{p.grossPoSalesGbp.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-black dark:text-white">
                      £{p.netPartnerPayoutGbp.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#FF6A00] font-semibold">
                      £{(p.internalGrossSpreadGbp ?? 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono uppercase text-[11px] text-zinc-600 dark:text-zinc-400">
                      {p.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
              `Shipment booked via Mercenta Express Network! Waybill: ${booking.waybillNumber} · ASN: ${booking.asnDocumentRef || booking.asnRef}`
            );
            void load();
          }}
        />
      )}
    </div>
  );
};
