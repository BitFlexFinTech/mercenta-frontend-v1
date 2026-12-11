import { useState } from 'react';
/* §P11(b) — the public telephone is OWNED by src/config/company.ts (§COMPANY_PUBLIC_CONTACT). */
import { COMPANY_PUBLIC_CONTACT } from '@/config/company';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  HelpCircle,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Truck,
} from 'lucide-react';
import type { OperatingVertical } from '@/data/verticalData';
import type {
  BrandCommercialSettingsDto,
  CollectionAddressDto,
  CrmNoteDto,
  DhlBookedShipmentDto,
  FulfillmentTrackDto,
  UnifiedCaseDto,
  UnifiedChatMessageDto,
  UnifiedPoDto,
} from '@/lib/api/platformClient';
import {
  EmptyStateBlock,
  ErrorStateBlock,
  InlineStatus,
  LoadingRows,
  MetricStrip,
  PageHeader,
  SlideOverDrawer,
  type MetricItem,
} from '@/next/components/ConsolePrimitives';
import { ConsoleTabs, NoticeBanner, SectionCard } from '@/next/components/ConsoleCharts';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';
import { CountryFlag } from '@/components/shared/CountryFlag';

export type CrmCohort = 'all' | 'open_cases' | 'direct_shipment' | 'local_storage_weprep' | 'with_po';

export interface CrmBrandListItem {
  id: string;
  businessName: string;
  vertical: OperatingVertical;
  country: string;
  category: string;
  vendorCode: string;
  fulfillmentTrack: FulfillmentTrackDto;
  fulfillmentTrackDisplay: string;
  complianceStatus: string;
  accountOwnerName: string;
  portalEmail: string;
  ownedAsins: string[];
  monthlyWholesaleGbp: number;
  payoutYtdGbp: number;
  collectionAddresses: CollectionAddressDto[];
  openCasesCount: number;
  cases: UnifiedCaseDto[];
  liveMessages: UnifiedChatMessageDto[];
  purchaseOrders: Array<
    UnifiedPoDto & {
      statusLabel: string;
      statusTone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
    }
  >;
  shipments: DhlBookedShipmentDto[];
  contracts: { typeLabel: string; statusLabel: string; statusTone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }[];
  docs: { id: string; typeLabel: string; statusLabel: string; statusTone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }[];
  agreements: { id: string; title: string; version: string | number; acceptedAt: string }[];
  crmNotes: CrmNoteDto[];
  commercialSettings?: BrandCommercialSettingsDto;
}

export interface CrmAcquisitionOpportunity {
  prospectId: string;
  brandName: string;
  opportunityId: string;
  biScore: number;
  ownerStaffId?: string;
  responseCount: number;
  stage: string;
  onboardingStatus?: string;
  onboardingBrandId?: string;
}

export interface BrandCrmViewProps {
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  canMutate: boolean;
  totalBrands: number;
  openCasesTotal: number;
  directCount: number;
  weprepCount: number;
  cohort: CrmCohort;
  onCohortChange: (c: CrmCohort) => void;
  verticalFilter: 'all' | OperatingVertical;
  onVerticalFilterChange: (v: 'all' | OperatingVertical) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onExportCsv: () => void;
  brands: CrmBrandListItem[];
  selectedBrand: CrmBrandListItem | null;
  onSelectBrand: (id: string | null) => void;
  acquisitionSummary: {
    enrolled: number;
    responded: number;
    opportunities: number;
    onboardedCount: number;
    operationalCount: number;
    persistenceState: string;
    persistenceError?: string;
  };
  acquisitionRows: CrmAcquisitionOpportunity[];
  onUpdateFulfillmentTrack: (brandId: string, track: FulfillmentTrackDto) => Promise<void>;
  onUpdateCommercialSettings?: (
    brandId: string,
    patch: {
      serviceMode?: BrandCommercialSettingsDto['serviceMode'];
      modules?: Partial<BrandCommercialSettingsDto['modules']>;
    }
  ) => Promise<void>;
  onSaveCollectionAddress: (addr: Omit<CollectionAddressDto, 'id'>) => Promise<void>;
  onReplyCase: (caseId: string, body: string) => Promise<void>;
  onUpdateCaseStatus: (caseId: string, status: UnifiedCaseDto['status']) => Promise<void>;
  onSendLiveChat: (brandId: string, body: string) => Promise<void>;
  onAddNote: (brandId: string, type: 'note' | 'call' | 'task', body: string) => Promise<void>;
  onToggleTask: (noteId: string, completed: boolean) => Promise<void>;
  onDownloadShipmentDoc: (waybill: string, docType: 'label' | 'invoice' | 'asn') => Promise<void>;
  legacyTrackLabel?: { direct: string; weprep: string };
}

export function BrandCrmView({
  loading,
  error,
  onRetry,
  canMutate,
  totalBrands,
  openCasesTotal,
  directCount,
  weprepCount,
  cohort,
  onCohortChange,
  verticalFilter,
  onVerticalFilterChange,
  searchQuery,
  onSearchQueryChange,
  onExportCsv,
  brands,
  selectedBrand,
  onSelectBrand,
  acquisitionSummary,
  acquisitionRows,
  onUpdateFulfillmentTrack,
  onUpdateCommercialSettings,
  onSaveCollectionAddress,
  onReplyCase,
  onUpdateCaseStatus,
  onSendLiveChat,
  onAddNote,
  onToggleTask,
  onDownloadShipmentDoc,
}: BrandCrmViewProps) {
  const [drawerTab, setDrawerTab] = useState<'overview' | 'support' | 'chat' | 'logistics' | 'notes'>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Helpdesk inside CRM
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [caseReplyDraft, setCaseReplyDraft] = useState('');

  // Live Chat inside CRM
  const [chatDraft, setChatDraft] = useState('');

  // Notes/Calls/Tasks inside CRM
  const [noteType, setNoteType] = useState<'note' | 'call' | 'task'>('note');
  const [noteDraft, setNoteDraft] = useState('');

  // Add Collection Address inside CRM
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostcode, setAddrPostcode] = useState('');
  const [addrCountry, setAddrCountry] = useState('GB');

  function openBrand(b: CrmBrandListItem) {
    setFeedback(null);
    setDrawerTab('overview');
    setActiveCaseId(b.cases[0]?.id ?? null);
    setShowAddAddr(false);
    onSelectBrand(b.id);
  }

  const metrics: MetricItem[] = [
    {
      id: 'crm-brands',
      label: 'Connected Brands',
      value: String(totalBrands),
      context: `${brands.length} in view`,
      active: cohort === 'all',
      onClick: () => {
        onCohortChange('all');
        onVerticalFilterChange('all');
        onSearchQueryChange('');
      },
      testId: 'crm-metric-brands',
      valueTestId: 'crm-metric-brands-value',
    },
    {
      id: 'crm-open-cases',
      label: 'Open Support Cases',
      value: String(openCasesTotal),
      context: 'Synced with Helpdesk',
      active: cohort === 'open_cases',
      onClick: () => onCohortChange(cohort === 'open_cases' ? 'all' : 'open_cases'),
    },
    {
      id: 'crm-direct-track',
      label: 'Direct Shipment',
      value: String(directCount),
      context: 'Brand manages POs + DHL',
      active: cohort === 'direct_shipment',
      onClick: () => onCohortChange(cohort === 'direct_shipment' ? 'all' : 'direct_shipment'),
    },
    {
      id: 'crm-weprep-track',
      label: 'Local Storage (WePrep)',
      value: String(weprepCount),
      context: 'Mercenta manages POs',
      active: cohort === 'local_storage_weprep',
      onClick: () => onCohortChange(cohort === 'local_storage_weprep' ? 'all' : 'local_storage_weprep'),
    },
  ];

  const selectedCase =
    selectedBrand?.cases.find((c) => c.id === activeCaseId) ?? selectedBrand?.cases[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Connected Brand CRM & Support"
        description="Unified customer relationship hub linking every brand tenant with live Helpdesk tickets, Live Team Chat, Purchase Orders, DHL shipments, saved collection addresses, and account tasks."
        meta={
          <>
            <span className="font-mono">{brands.length} of {totalBrands} brands</span>
            <span>Cohort: {cohort.replace(/_/g, ' ')}</span>
          </>
        }
        actions={
          <button
            type="button"
            onClick={onExportCsv}
            className="px-3.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-[12px] font-medium text-zinc-900 dark:text-white hover:border-[#FF6A00] cursor-pointer"
          >
            Export CRM CSV
          </button>
        }
      />

      {error && <ErrorStateBlock message={error} onRetry={onRetry} />}

      <MetricStrip items={metrics} loading={loading} columns={4} />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'core', 'bws', 'talent_commerce'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onVerticalFilterChange(v)}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-lg border cursor-pointer ${
                  verticalFilter === v
                    ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-white dark:text-black'
                    : 'bg-white dark:bg-[#0B0B0D] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {v === 'all' ? 'All Workspaces' : v === 'talent_commerce' ? 'Talent Commerce' : v.toUpperCase()}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search brand, vendor code, or category…"
            className="w-72 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-black dark:text-white px-3 py-1.5 text-[13px]"
          />
        </div>

        {loading ? (
          <LoadingRows rows={6} label="Loading connected Brand CRM…" />
        ) : brands.length === 0 ? (
          <EmptyStateBlock
            title="No brands match"
            description="Adjust workspace or cohort filters."
            actionLabel="Reset filters"
            onAction={() => {
              onCohortChange('all');
              onVerticalFilterChange('all');
              onSearchQueryChange('');
            }}
          />
        ) : (
          <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#0B0B0D] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-sans uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Brand &amp; Owner</th>
                  <th className="py-3 px-3">Workspace</th>
                  <th className="py-3 px-3">Fulfillment Track</th>
                  <th className="py-3 px-3 text-center">Support / Chat</th>
                  <th className="py-3 px-3 text-center">POs / Shipments</th>
                  <th className="py-3 px-3 text-right">Monthly Wholesale</th>
                  <th className="py-3 px-4 text-right">Compliance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {brands.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => openBrand(b)}
                    className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <UnifiedBrandLogo brandId={b.id} brandName={b.businessName} size="sm" />
                        <div className="min-w-0">
                          <div className="font-semibold text-zinc-950 dark:text-white text-[13px] flex items-center gap-1.5">
                            <span className="truncate">{b.businessName}</span>
                            <CountryFlag country={b.country} size="xs" />
                          </div>
                          <div className="text-[11px] text-zinc-500 font-sans tabular-nums">
                            {b.vendorCode} · Lead: {b.accountOwnerName} · {b.country}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-sans uppercase text-[#FF6A00] font-semibold">
                      {b.vertical === 'talent_commerce' ? 'TALENT' : b.vertical.toUpperCase()}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-sans border ${
                          b.fulfillmentTrack === 'local_storage_weprep'
                            ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
                            : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {b.fulfillmentTrackDisplay}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-sans tabular-nums">
                      <span className={b.openCasesCount > 0 ? 'text-[#FF6A00] font-bold' : 'text-zinc-500'}>
                        {b.openCasesCount} case(s)
                      </span>
                      <span className="text-zinc-400"> · </span>
                      <span className="text-zinc-600 dark:text-zinc-400">
                        {b.liveMessages.length} msg
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-sans tabular-nums">
                      <span>{b.purchaseOrders.length} PO</span>
                      <span className="text-zinc-400"> · </span>
                      <span>{b.shipments.length} AWB</span>
                    </td>
                    <td className="py-3 px-3 text-right font-sans tabular-nums font-semibold text-zinc-950 dark:text-white">
                      &pound;{b.monthlyWholesaleGbp.toLocaleString('en-GB')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <InlineStatus
                        label={b.complianceStatus.replace(/_/g, ' ')}
                        tone={b.complianceStatus === 'cleared' ? 'success' : 'warning'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SectionCard
        title="Pre-onboarding acquisition pipeline"
        description={`In acquisition: ${acquisitionSummary.enrolled} · Responses: ${acquisitionSummary.responded} · Opportunities: ${acquisitionSummary.opportunities} · In onboarding: ${acquisitionSummary.onboardedCount} · Operational: ${acquisitionSummary.operationalCount}`}
      >
        {acquisitionRows.length === 0 ? (
          <p className="text-[13px] text-zinc-500">
            No acquisition opportunities created yet. Qualify leads in Outreach &amp; Lead Sourcing.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 text-[13px]">
            {acquisitionRows.map((row) => (
              <li key={row.prospectId} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-zinc-950 dark:text-white">{row.brandName}</span>
                  <div className="text-[12px] font-mono text-zinc-500">
                    {row.opportunityId} · BI {row.biScore}/100 · owner {row.ownerStaffId} · {row.responseCount} response(s)
                  </div>
                </div>
                <InlineStatus label={row.stage} tone={row.stage === 'won' ? 'success' : 'info'} />
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SlideOverDrawer
        open={Boolean(selectedBrand)}
        onClose={() => onSelectBrand(null)}
        title={selectedBrand?.businessName ?? 'Brand CRM Record'}
        subtitle={
          selectedBrand
            ? `${selectedBrand.category} · ${selectedBrand.fulfillmentTrackDisplay} · ${selectedBrand.vendorCode}`
            : undefined
        }
      >
        {selectedBrand && (
          <div className="space-y-5 text-[13px]">
            <ConsoleTabs
              tabs={[
                { id: 'overview', label: 'Overview & Origins' },
                { id: 'support', label: 'Support Tickets', count: selectedBrand.openCasesCount },
                { id: 'chat', label: 'Live Chat', count: selectedBrand.liveMessages.length },
                {
                  id: 'logistics',
                  label: 'POs & Shipments',
                  count: selectedBrand.purchaseOrders.length + selectedBrand.shipments.length,
                },
                { id: 'notes', label: 'Notes & Tasks', count: selectedBrand.crmNotes.length },
              ]}
              value={drawerTab}
              onChange={setDrawerTab}
              ariaLabel="Connected Brand CRM drawer tabs"
            />

            {feedback && <NoticeBanner tone="info" message={feedback} />}

            {/* TAB 1: OVERVIEW, FULFILLMENT TRACK & COLLECTION ADDRESSES */}
            {drawerTab === 'overview' && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
                  <UnifiedBrandLogo brandId={selectedBrand.id} brandName={selectedBrand.businessName} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold text-zinc-950 dark:text-white">
                      <span className="truncate">{selectedBrand.businessName}</span>
                      <CountryFlag country={selectedBrand.country} size="sm" showLabel />
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {selectedBrand.category} · {selectedBrand.vendorCode}
                    </div>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 text-xs">
                  <div>
                    <dt className="text-zinc-500">Account Manager</dt>
                    <dd className="font-semibold text-black dark:text-white mt-0.5">
                      {selectedBrand.accountOwnerName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Portal Contact</dt>
                    <dd className="font-sans text-black dark:text-white mt-0.5 truncate">
                      {selectedBrand.portalEmail}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Monthly Wholesale</dt>
                    <dd className="font-sans tabular-nums font-bold text-black dark:text-white mt-0.5">
                      &pound;{selectedBrand.monthlyWholesaleGbp.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">YTD Partner Payouts</dt>
                    <dd className="font-sans tabular-nums font-bold text-[#FF6A00] mt-0.5">
                      &pound;{selectedBrand.payoutYtdGbp.toLocaleString()}
                    </dd>
                  </div>
                </dl>

                {/* Live Fulfillment Track Switcher */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2 text-xs">
                  <div className="font-semibold text-black dark:text-white">
                    Fulfillment Track &amp; PO Ownership
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Controls whether the Brand manages POs &amp; ships directly via DHL to Amazon FCs or Mercenta manages POs via WePrep Storage.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!canMutate || busyAction}
                      onClick={async () => {
                        setBusyAction(true);
                        try {
                          await onUpdateFulfillmentTrack(selectedBrand.id, 'direct_shipment');
                          setFeedback('Updated brand track to Direct Shipment (Brand manages POs + DHL to Amazon).');
                        } finally {
                          setBusyAction(false);
                        }
                      }}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                        selectedBrand.fulfillmentTrack === 'direct_shipment'
                          ? 'border-[#FF6A00] bg-orange-50/70 dark:bg-zinc-900 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <div>Direct Shipment (DHL to Amazon FC)</div>
                      <div className="text-[11px] text-zinc-500 font-normal mt-0.5">
                        Brand accepts/rejects POs &amp; dispatches directly
                      </div>
                    </button>
                    <button
                      type="button"
                      disabled={!canMutate || busyAction}
                      onClick={async () => {
                        setBusyAction(true);
                        try {
                          await onUpdateFulfillmentTrack(selectedBrand.id, 'local_storage_weprep');
                          setFeedback('Updated brand track to Local Storage (WePrep Hub — Mercenta manages POs).');
                        } finally {
                          setBusyAction(false);
                        }
                      }}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                        selectedBrand.fulfillmentTrack === 'local_storage_weprep'
                          ? 'border-[#FF6A00] bg-orange-50/70 dark:bg-zinc-900 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <div>Local Storage (WePrep Hub)</div>
                      <div className="text-[11px] text-zinc-500 font-normal mt-0.5">
                        Mercenta manages POs; Brand stocks WePrep Ipswich
                      </div>
                    </button>
                  </div>
                </div>

                {/* Amazon Growth Tier & Promotion Modules (Vine, A+ Content, VSS-M) */}
                {selectedBrand.commercialSettings && onUpdateCommercialSettings && (
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-black dark:text-white">
                        Amazon Growth Tier &amp; Promotional Modules
                      </span>
                      <span className="text-[10px] font-sans uppercase px-2 py-0.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        Registry {selectedBrand.commercialSettings.brandRegistryStatus}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canMutate || busyAction}
                        onClick={async () => {
                          setBusyAction(true);
                          try {
                            await onUpdateCommercialSettings(selectedBrand.id, { serviceMode: 'managed' });
                            setFeedback(`Set ${selectedBrand.businessName} to Managed Service tier.`);
                          } finally {
                            setBusyAction(false);
                          }
                        }}
                        className={`p-2 rounded-lg border text-left cursor-pointer ${
                          selectedBrand.commercialSettings.serviceMode === 'managed'
                            ? 'border-[#FF6A00] bg-orange-50/70 dark:bg-zinc-900 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <div>Managed Service</div>
                        <div className="text-[10px] text-zinc-500 font-normal">Mercenta executes &amp; brand views KPIs</div>
                      </button>
                      <button
                        type="button"
                        disabled={!canMutate || busyAction}
                        onClick={async () => {
                          setBusyAction(true);
                          try {
                            await onUpdateCommercialSettings(selectedBrand.id, { serviceMode: 'self_service' });
                            setFeedback(`Set ${selectedBrand.businessName} to Self-Service Studio tier.`);
                          } finally {
                            setBusyAction(false);
                          }
                        }}
                        className={`p-2 rounded-lg border text-left cursor-pointer ${
                          selectedBrand.commercialSettings.serviceMode === 'self_service'
                            ? 'border-[#FF6A00] bg-orange-50/70 dark:bg-zinc-900 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <div>Self-Service Studio</div>
                        <div className="text-[10px] text-zinc-500 font-normal">Brand submits Vine, A+ UK &amp; VSS-M directly</div>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      {(
                        [
                          { key: 'vineEnabled', label: 'Amazon Vine' },
                          { key: 'aPlusEnabled', label: 'A+ Content UK' },
                          { key: 'marketingPackagesEnabled', label: 'Packages (VSS-M)' },
                        ] as const
                      ).map((mod) => {
                        const active = selectedBrand.commercialSettings!.modules[mod.key];
                        return (
                          <button
                            key={mod.key}
                            type="button"
                            disabled={!canMutate || busyAction}
                            onClick={async () => {
                              setBusyAction(true);
                              try {
                                await onUpdateCommercialSettings(selectedBrand.id, {
                                  modules: { [mod.key]: !active },
                                });
                                setFeedback(`${mod.label} ${!active ? 'activated' : 'deactivated'} for ${selectedBrand.businessName}.`);
                              } finally {
                                setBusyAction(false);
                              }
                            }}
                            className={`px-2.5 py-2 rounded-lg border text-left cursor-pointer flex items-center justify-between ${
                              active
                                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold'
                                : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                            }`}
                          >
                            <span>{mod.label}</span>
                            <span className="font-sans text-[10px] uppercase">{active ? 'ON' : 'OFF'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Owned ASINs */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2 text-xs">
                  <div className="font-semibold text-black dark:text-white">
                    Verified Owned ASINs ({selectedBrand.ownedAsins.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedBrand.ownedAsins.map((asin) => (
                      <span
                        key={asin}
                        className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 font-sans tabular-nums text-[11px]"
                      >
                        {asin}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Saved Collection Addresses */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-black dark:text-white flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FF6A00]" />
                      <span>Saved Collection Addresses ({selectedBrand.collectionAddresses.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddAddr((v) => !v)}
                      className="inline-flex items-center gap-1 text-[#FF6A00] font-semibold hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Address</span>
                    </button>
                  </div>

                  {showAddAddr && (
                    <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2">
                      <input
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        placeholder="Label (e.g. Main Bottling Depot)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]"
                      />
                      <input
                        value={addrLine1}
                        onChange={(e) => setAddrLine1(e.target.value)}
                        placeholder="Street address"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="City"
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]"
                        />
                        <input
                          value={addrPostcode}
                          onChange={(e) => setAddrPostcode(e.target.value)}
                          placeholder="Postcode"
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] font-sans"
                        />
                        <input
                          value={addrCountry}
                          onChange={(e) => setAddrCountry(e.target.value.toUpperCase())}
                          placeholder="ISO (GB)"
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] font-sans"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busyAction || !addrLine1.trim() || !addrPostcode.trim()}
                        onClick={async () => {
                          setBusyAction(true);
                          try {
                            await onSaveCollectionAddress({
                              brandId: selectedBrand.id,
                              label: addrLabel.trim() || `${addrCity} Warehouse`,
                              company: selectedBrand.businessName,
                              contactName: selectedBrand.accountOwnerName,
                              contactPhone: COMPANY_PUBLIC_CONTACT.telephone,
                              contactEmail: selectedBrand.portalEmail,
                              addressLine1: addrLine1.trim(),
                              city: addrCity.trim() || 'London',
                              postcode: addrPostcode.trim(),
                              countryCode: addrCountry.trim() || 'GB',
                              isDefault: selectedBrand.collectionAddresses.length === 0,
                            });
                            setShowAddAddr(false);
                            setAddrLabel('');
                            setAddrLine1('');
                            setAddrCity('');
                            setAddrPostcode('');
                            setFeedback('Collection address saved to brand profile.');
                          } finally {
                            setBusyAction(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#FF6A00] text-white font-semibold cursor-pointer disabled:opacity-40"
                      >
                        Save Collection Address
                      </button>
                    </div>
                  )}

                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {selectedBrand.collectionAddresses.map((addr) => (
                      <div key={addr.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-black dark:text-white">
                            {addr.label} {addr.isDefault && <span className="text-[#FF6A00] font-sans text-[10px]">[DEFAULT]</span>}
                          </div>
                          <div className="text-zinc-500">
                            {addr.addressLine1}, {addr.city}, {addr.postcode} ({addr.countryCode})
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CONNECTED HELPDESK / SUPPORT TICKETS */}
            {drawerTab === 'support' && (
              <div className="space-y-4 text-xs">
                {selectedBrand.cases.length === 0 ? (
                  <p className="text-zinc-500">No support cases opened by {selectedBrand.businessName}.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedBrand.cases.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setActiveCaseId(c.id)}
                          className={`px-2.5 py-1.5 rounded-lg border font-sans tabular-nums text-[11px] cursor-pointer ${
                            selectedCase?.id === c.id
                              ? 'border-[#FF6A00] bg-orange-50/70 dark:bg-zinc-900 font-bold text-[#FF6A00]'
                              : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {c.caseRef} ({c.status.replace(/_/g, ' ')})
                        </button>
                      ))}
                    </div>

                    {selectedCase && (
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                          <div>
                            <div className="font-bold text-black dark:text-white text-[13px]">
                              {selectedCase.subject}
                            </div>
                            <div className="font-sans tabular-nums text-[11px] text-zinc-500">
                              {selectedCase.category} · Priority {selectedCase.priority.toUpperCase()}
                              {selectedCase.relatedPoNumber ? ` · PO ${selectedCase.relatedPoNumber}` : ''}
                            </div>
                          </div>
                          <select
                            value={selectedCase.status}
                            disabled={!canMutate || busyAction}
                            onChange={async (e) => {
                              setBusyAction(true);
                              try {
                                await onUpdateCaseStatus(
                                  selectedCase.id,
                                  e.target.value as UnifiedCaseDto['status']
                                );
                                setFeedback(`Updated ${selectedCase.caseRef} status.`);
                              } finally {
                                setBusyAction(false);
                              }
                            }}
                            className="px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-sans text-[11px]"
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="escalated">Escalated</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </div>

                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {selectedCase.messages.map((m) => (
                            <div
                              key={m.id}
                              className={`p-2.5 rounded-lg border ${
                                m.senderType === 'mercenta_ops'
                                  ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 ml-5'
                                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] mr-5'
                              }`}
                            >
                              <div className="flex justify-between font-sans tabular-nums text-[10px] text-zinc-500 mb-1">
                                <span className="font-semibold text-black dark:text-white">{m.senderName}</span>
                                <span>{m.createdAt.slice(0, 16).replace('T', ' ')}</span>
                              </div>
                              <p className="text-zinc-800 dark:text-zinc-200">{m.body}</p>
                            </div>
                          ))}
                        </div>

                        <div className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                          <input
                            value={caseReplyDraft}
                            onChange={(e) => setCaseReplyDraft(e.target.value)}
                            placeholder="Reply to support ticket (syncs to Unified Helpdesk)…"
                            className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]"
                          />
                          <button
                            type="button"
                            disabled={!canMutate || busyAction || !caseReplyDraft.trim()}
                            onClick={async () => {
                              setBusyAction(true);
                              try {
                                await onReplyCase(selectedCase.id, caseReplyDraft.trim());
                                setCaseReplyDraft('');
                                setFeedback(`Reply sent on ${selectedCase.caseRef}.`);
                              } finally {
                                setBusyAction(false);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#FF6A00] text-white font-semibold cursor-pointer disabled:opacity-40"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Reply</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 3: LIVE CHAT SYNCHRONIZED WITH TEAM CHAT */}
            {drawerTab === 'chat' && (
              <div className="space-y-4 text-xs">
                <div className="space-y-2 max-h-72 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50 dark:bg-zinc-900/50">
                  {selectedBrand.liveMessages.length === 0 ? (
                    <p className="text-zinc-500 text-center py-6">
                      No live chat messages yet with {selectedBrand.businessName}.
                    </p>
                  ) : (
                    selectedBrand.liveMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-2.5 rounded-lg border ${
                          msg.senderType === 'mercenta_ops'
                            ? 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] ml-6'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 mr-6'
                        }`}
                      >
                        <div className="flex justify-between font-sans tabular-nums text-[10px] text-zinc-500 mb-1">
                          <span className="font-semibold text-black dark:text-white">{msg.senderName}</span>
                          <span>{msg.createdAt.slice(0, 16).replace('T', ' ')}</span>
                        </div>
                        <p className="text-zinc-800 dark:text-zinc-200">{msg.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder={`Send live chat message to ${selectedBrand.businessName}…`}
                    className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]"
                  />
                  <button
                    type="button"
                    disabled={busyAction || !chatDraft.trim()}
                    onClick={async () => {
                      setBusyAction(true);
                      try {
                        await onSendLiveChat(selectedBrand.id, chatDraft.trim());
                        setChatDraft('');
                        setFeedback('Live chat message delivered.');
                      } finally {
                        setBusyAction(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF6A00] text-white font-semibold cursor-pointer disabled:opacity-40"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: PURCHASE ORDERS & DHL SHIPMENTS */}
            {drawerTab === 'logistics' && (
              <div className="space-y-5 text-xs">
                <div>
                  <div className="font-semibold text-black dark:text-white flex items-center gap-1.5 mb-2">
                    <ClipboardList className="w-4 h-4 text-[#FF6A00]" />
                    <span>Purchase Orders ({selectedBrand.purchaseOrders.length})</span>
                  </div>
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
                    {selectedBrand.purchaseOrders.length === 0 ? (
                      <div className="p-3 text-zinc-500">No active POs for this brand.</div>
                    ) : (
                      selectedBrand.purchaseOrders.map((po) => (
                        <div key={po.id} className="p-3 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-sans tabular-nums font-bold text-black dark:text-white">
                              {po.poNumber} → {po.amazonFcCode}
                            </div>
                            <div className="font-sans tabular-nums text-zinc-500">
                              {po.asin} · {po.unitsRequested} units · &pound;{po.partnerPayoutValueGbp.toLocaleString()}
                            </div>
                          </div>
                          <InlineStatus label={po.statusLabel} tone={po.statusTone} />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-black dark:text-white flex items-center gap-1.5 mb-2">
                    <Truck className="w-4 h-4 text-[#FF6A00]" />
                    <span>DHL Express Waybills &amp; ASNs ({selectedBrand.shipments.length})</span>
                  </div>
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
                    {selectedBrand.shipments.length === 0 ? (
                      <div className="p-3 text-zinc-500">No DHL bookings recorded yet.</div>
                    ) : (
                      selectedBrand.shipments.map((s) => (
                        <div key={s.waybillNumber} className="p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-sans tabular-nums font-bold text-[#FF6A00]">{s.waybillNumber}</span>
                            <span className="font-sans uppercase text-emerald-700 dark:text-emerald-400">
                              {s.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="font-sans tabular-nums text-zinc-600 dark:text-zinc-400">
                            {s.poNumber} · {s.destination.company} ({s.destination.postcode}) · {s.chargeableWeightKg} kg
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void onDownloadShipmentDoc(s.waybillNumber, 'label')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-[11px] font-medium cursor-pointer"
                            >
                              <Download className="w-3 h-3" /> Label
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDownloadShipmentDoc(s.waybillNumber, 'asn')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-[11px] font-medium cursor-pointer"
                            >
                              ASN Doc
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: CRM NOTES, CALL LOGS & TASKS */}
            {drawerTab === 'notes' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2 bg-zinc-50 dark:bg-zinc-900">
                  <div className="flex items-center gap-2">
                    {(['note', 'call', 'task'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNoteType(t)}
                        className={`px-2.5 py-1 rounded-lg border font-sans uppercase text-[11px] cursor-pointer ${
                          noteType === t
                            ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white'
                            : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    rows={2}
                    placeholder={`Log CRM ${noteType} for ${selectedBrand.businessName}…`}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D]"
                  />
                  <button
                    type="button"
                    disabled={busyAction || !noteDraft.trim()}
                    onClick={async () => {
                      setBusyAction(true);
                      try {
                        await onAddNote(selectedBrand.id, noteType, noteDraft.trim());
                        setNoteDraft('');
                        setFeedback(`Added ${noteType} to CRM timeline.`);
                      } finally {
                        setBusyAction(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#FF6A00] text-white font-semibold cursor-pointer disabled:opacity-40"
                  >
                    Save CRM {noteType.toUpperCase()}
                  </button>
                </div>

                <div className="rounded-xl divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                  {selectedBrand.crmNotes.length === 0 ? (
                    <div className="p-3 text-zinc-500">No CRM notes or tasks recorded yet.</div>
                  ) : (
                    selectedBrand.crmNotes.map((n) => (
                      <div key={n.id} className="p-3 flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 font-sans tabular-nums text-[10px] text-zinc-500">
                            <span className="uppercase font-bold text-[#FF6A00]">{n.type}</span>
                            <span>{n.author}</span>
                            <span>{n.createdAt.slice(0, 16).replace('T', ' ')}</span>
                          </div>
                          <p
                            className={`mt-1 ${
                              n.completed
                                ? 'line-through text-zinc-400'
                                : 'text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {n.body}
                          </p>
                        </div>
                        {n.type === 'task' && (
                          <button
                            type="button"
                            onClick={() => void onToggleTask(n.id, !n.completed)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-[11px] cursor-pointer shrink-0"
                          >
                            <CheckCircle2 className="w-3 h-3 text-[#FF6A00]" />
                            <span>{n.completed ? 'Reopen' : 'Done'}</span>
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
