import { useCallback, useEffect, useMemo, useState } from 'react';
import { fulfillmentTrackLabel } from '@/config/fulfillmentTrack';
import { useApp } from '@/context/GlobalStateContext';
import {
  useBrandAgreements,
  useBrands,
  useCanonicalStoreVersion,
  useComplianceDocuments,
  useContracts,
} from '@/data/queries';
import { getAcquisitionSummary, listAcquisitionProspects } from '@/lib/acquisition/outreachLifecycle';
import {
  fetchAdminOverview,
  fetchDhlDocumentHtml,
  fetchDhlShipments,
  replyAdminCase,
  saveCollectionAddress,
  sendAdminMessage,
  updateAdminCaseStatus,
  updateBrandCommercialSettings,
  updateTenantFulfillmentTrack,
  addAdminCrmNote,
  toggleAdminCrmTask,
  type AdminOverviewResponse,
  type BrandCommercialSettingsDto,
  type CollectionAddressDto,
  type DhlBookedShipmentDto,
  type FulfillmentTrackDto,
  type UnifiedCaseDto,
} from '@/lib/api/platformClient';
import { getOnboardingForProspect } from '@/lib/onboarding/onboardingLifecycle';
import { getPersistenceStatus } from '@/data/acquisitionStore';
import { downloadCsv } from '@/lib/csv';
import {
  complianceDocStatusPresentation,
  contractStatusPresentation,
  poStatusPresentation,
} from '@/lib/statusPresentation';
import type { OperatingVertical } from '@/data/verticalData';
import {
  BrandCrmView,
  type CrmBrandListItem,
  type CrmCohort,
} from './BrandCrmView';

function mapTone(t: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  if (t === 'success' || t === 'warning' || t === 'danger' || t === 'info') return t;
  return 'neutral';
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

export function BrandCrmScreen() {
  const { canCurrentUserMutate } = useApp();
  const brandsQuery = useBrands();
  const contractsQuery = useContracts();
  const docsQuery = useComplianceDocuments();
  const agreementsQuery = useBrandAgreements();
  const canonicalVersion = useCanonicalStoreVersion();

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [shipments, setShipments] = useState<DhlBookedShipmentDto[]>([]);
  const [backendLoading, setBackendLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cohort, setCohort] = useState<CrmCohort>('all');
  const [verticalFilter, setVerticalFilter] = useState<'all' | OperatingVertical>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadBackend = useCallback(async () => {
    setBackendLoading(true);
    setBackendError(null);
    try {
      const [ov, ships] = await Promise.all([
        fetchAdminOverview('all'),
        fetchDhlShipments(),
      ]);
      setOverview(ov);
      setShipments(ships.shipments);
    } catch (err) {
      setBackendError(err instanceof Error ? err.message : 'Unable to load Brand CRM workspace');
    } finally {
      setBackendLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBackend();
  }, [loadBackend]);

  const localBrands = useMemo(() => brandsQuery.data?.data ?? [], [brandsQuery.data]);
  const contractsRaw = useMemo(() => contractsQuery.data?.data ?? [], [contractsQuery.data]);
  const docsRaw = useMemo(() => docsQuery.data?.data ?? [], [docsQuery.data]);
  const agreementsRaw = useMemo(() => agreementsQuery.data?.data ?? [], [agreementsQuery.data]);

  const items: CrmBrandListItem[] = useMemo(() => {
    const tenants = overview?.tenants ?? [];
    const allCases = overview?.cases ?? [];
    const allMessages = overview?.liveMessages ?? [];
    const allPos = overview?.purchaseOrders ?? [];
    const allNotes = overview?.crmNotes ?? [];

    return tenants.map((t) => {
      const localMatch = localBrands.find(
        (lb) =>
          lb.id === t.id ||
          lb.profile.businessName.toLowerCase() === t.name.toLowerCase()
      );
      const localId = localMatch?.id ?? t.id;
      const tCases = allCases.filter((c) => c.brandId === t.id);
      const tMessages = allMessages.filter((m) => m.brandId === t.id);
      const tPos = allPos.filter((p) => p.brandId === t.id);
      const tShipments = shipments.filter((s) => s.brandId === t.id);
      const tNotes = allNotes.filter((n) => n.brandId === t.id);
      const bContracts = contractsRaw.filter((c) => c.brandId === localId);
      const bDocs = docsRaw.filter((d) => d.brandId === localId);
      const bAgreements = agreementsRaw.filter((a) => a.brandId === localId);

      const openCasesCount = tCases.filter((c) => c.status !== 'resolved').length;

      return {
        id: t.id,
        businessName: t.name,
        vertical: t.vertical,
        country: t.country,
        category: t.category,
        vendorCode: t.vendorCode,
        fulfillmentTrack: t.fulfillmentTrack,
        fulfillmentTrackDisplay:
          t.fulfillmentTrack === 'local_storage_weprep'
            ? 'Local Storage (WePrep)'
            : 'Direct Shipment (DHL)',
        complianceStatus: t.complianceStatus,
        accountOwnerName: t.accountManager,
        portalEmail: t.portalEmail,
        ownedAsins: t.ownedAsins,
        monthlyWholesaleGbp: t.monthlyWholesaleGbp,
        payoutYtdGbp: t.payoutYtdGbp,
        collectionAddresses: t.collectionAddresses || [],
        openCasesCount,
        cases: tCases,
        liveMessages: tMessages,
        purchaseOrders: tPos.map((po) => {
          const p = poStatusPresentation(po.status === 'acknowledged' ? 'accepted' : po.status);
          return {
            ...po,
            statusLabel: po.status.replace(/_/g, ' '),
            statusTone: mapTone(p.tone),
          };
        }),
        shipments: tShipments,
        contracts: bContracts.map((c) => {
          const p = contractStatusPresentation(c.status);
          return {
            typeLabel: c.type.replace(/_/g, ' '),
            statusLabel: p.label,
            statusTone: mapTone(p.tone),
          };
        }),
        docs: bDocs.map((d) => {
          const p = complianceDocStatusPresentation(d.status);
          return {
            id: d.id,
            typeLabel: d.type.replace(/_/g, ' '),
            statusLabel: p.label,
            statusTone: mapTone(p.tone),
          };
        }),
        agreements: bAgreements.map((a) => ({
          id: a.id,
          title:
            a.agreementType === 'logistics_sla'
              ? 'Logistics SLAs (§4.1)'
              : 'Chargeback Indemnity (§4.2)',
          version: a.version,
          acceptedAt: new Date(a.acceptedAt).toLocaleDateString('en-GB'),
        })),
        crmNotes: tNotes,
        commercialSettings: overview?.commercialSettings?.[t.id],
      };
    });
  }, [overview, shipments, localBrands, contractsRaw, docsRaw, agreementsRaw]);

  const filtered = useMemo(
    () =>
      items.filter((b) => {
        if (cohort === 'open_cases' && b.openCasesCount === 0) return false;
        if (cohort === 'direct_shipment' && b.fulfillmentTrack !== 'direct_shipment') return false;
        if (cohort === 'local_storage_weprep' && b.fulfillmentTrack !== 'local_storage_weprep') return false;
        if (cohort === 'with_po' && b.purchaseOrders.length === 0) return false;
        if (verticalFilter !== 'all' && b.vertical !== verticalFilter) return false;
        if (
          searchQuery.trim() &&
          !b.businessName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !b.vendorCode.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !b.category.toLowerCase().includes(searchQuery.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [items, cohort, verticalFilter, searchQuery]
  );

  const acqState = useMemo(() => {
    void canonicalVersion;
    const rows = listAcquisitionProspects()
      .filter((r) => r.opportunity)
      .map((r) => {
        const onb = getOnboardingForProspect(r.prospect.id);
        return {
          prospectId: r.prospect.id,
          brandName: r.prospect.brand,
          opportunityId: r.opportunity!.id,
          biScore: r.opportunity!.biScore,
          ownerStaffId: r.opportunity!.ownerStaffId,
          responseCount: r.responseCount,
          stage: r.opportunity!.stage,
          onboardingStatus: onb?.status,
          onboardingBrandId: onb?.brandId,
        };
      });
    const summary = getAcquisitionSummary();
    const persistence = getPersistenceStatus();
    return {
      summary: {
        ...summary,
        onboardedCount: rows.filter((r) => Boolean(r.onboardingStatus)).length,
        operationalCount: rows.filter((r) => r.onboardingStatus === 'completed').length,
        persistenceState: persistence.state,
        persistenceError: persistence.error,
      },
      rows,
    };
  }, [canonicalVersion]);

  const selectedBrand = items.find((b) => b.id === selectedId) ?? null;

  return (
    <BrandCrmView
      loading={backendLoading && !overview}
      error={backendError}
      onRetry={() => void loadBackend()}
      canMutate={canCurrentUserMutate}
      totalBrands={items.length}
      openCasesTotal={items.reduce((s, b) => s + b.openCasesCount, 0)}
      directCount={items.filter((b) => b.fulfillmentTrack === 'direct_shipment').length}
      weprepCount={items.filter((b) => b.fulfillmentTrack === 'local_storage_weprep').length}
      cohort={cohort}
      onCohortChange={setCohort}
      verticalFilter={verticalFilter}
      onVerticalFilterChange={setVerticalFilter}
      searchQuery={searchQuery}
      onSearchQueryChange={setSearchQuery}
      onExportCsv={() =>
        downloadCsv(
          'mercenta-brand-crm.csv',
          ['Brand', 'Vertical', 'Category', 'Track', 'Open Cases', 'POs', 'Shipments', 'Monthly GBP'],
          filtered.map((b) => [
            b.businessName,
            b.vertical,
            b.category,
            b.fulfillmentTrackDisplay,
            b.openCasesCount,
            b.purchaseOrders.length,
            b.shipments.length,
            b.monthlyWholesaleGbp,
          ])
        )
      }
      brands={filtered}
      selectedBrand={selectedBrand}
      onSelectBrand={setSelectedId}
      acquisitionSummary={acqState.summary}
      acquisitionRows={acqState.rows}
      onUpdateFulfillmentTrack={async (brandId: string, track: FulfillmentTrackDto) => {
        await updateTenantFulfillmentTrack(brandId, track);
        await loadBackend();
      }}
      onUpdateCommercialSettings={async (
        brandId: string,
        patch: {
          serviceMode?: BrandCommercialSettingsDto['serviceMode'];
          modules?: Partial<BrandCommercialSettingsDto['modules']>;
        }
      ) => {
        await updateBrandCommercialSettings(brandId, patch);
        await loadBackend();
      }}
      onSaveCollectionAddress={async (addr: Omit<CollectionAddressDto, 'id'>) => {
        await saveCollectionAddress(addr);
        await loadBackend();
      }}
      onReplyCase={async (caseId: string, body: string) => {
        await replyAdminCase(caseId, body, 'Mercenta Account Ops');
        await loadBackend();
      }}
      onUpdateCaseStatus={async (caseId: string, status: UnifiedCaseDto['status']) => {
        await updateAdminCaseStatus(caseId, status);
        await loadBackend();
      }}
      onSendLiveChat={async (brandId: string, body: string) => {
        await sendAdminMessage(brandId, body);
        await loadBackend();
      }}
      onAddNote={async (brandId: string, type: 'note' | 'call' | 'task', body: string) => {
        await addAdminCrmNote(brandId, { type, body });
        await loadBackend();
      }}
      onToggleTask={async (noteId: string, completed: boolean) => {
        await toggleAdminCrmTask(noteId, completed);
        await loadBackend();
      }}
      onDownloadShipmentDoc={async (waybill: string, docType: 'label' | 'invoice' | 'asn') => {
        const res = await fetchDhlDocumentHtml(waybill, docType);
        triggerHtmlDownload(res.filename, res.html);
      }}
      legacyTrackLabel={{
        direct: fulfillmentTrackLabel('direct_fulfillment'),
        weprep: fulfillmentTrackLabel('financed'),
      }}
    />
  );
}
