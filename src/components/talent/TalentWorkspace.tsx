import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, Search, Globe, Building2, Sparkles, CheckCircle2 } from 'lucide-react';
import { CommerceProvider, useCommerce } from '@/context/TalentContext';
import { useApp } from '@/context/GlobalStateContext';
import { useTheme } from '@/context/ThemeContext';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { CountryFlag } from '@/components/shared/CountryFlag';
import { PoweredByMercenta } from '@/components/shared/PoweredByMercenta';
import {
  fetchAgencies,
  fetchPartnerSummary,
  type PartnerSummaryResponse,
  type TalentAgencyDto,
} from '@/lib/api/platformClient';
import { NavSectionId } from '@/types/talent';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { DashboardView } from '@/components/talent/views/DashboardView';
import { AgencyTeamAccessView } from '@/components/talent/views/AgencyTeamAccessView';
import { ProfileView } from '@/components/talent/views/ProfileView';
import { BrandsDiscoveryView } from '@/components/talent/views/BrandsDiscoveryView';
import { UkOpportunitiesView } from '@/components/talent/views/UkOpportunitiesView';
import { AcquisitionView } from '@/components/talent/views/AcquisitionView';
import { BrandStoreView } from '@/components/talent/views/BrandStoreView';
import { ProductsView } from '@/components/talent/views/ProductsView';
import { DevelopmentView } from '@/components/talent/views/DevelopmentView';
import { CollectionsView } from '@/components/talent/views/CollectionsView';
import { CampaignsView } from '@/components/talent/views/CampaignsView';
import { AssetsView } from '@/components/talent/views/AssetsView';
import { ApprovalsView } from '@/components/talent/views/ApprovalsView';
import { PurchaseOrdersView } from '@/components/talent/views/PurchaseOrdersView';
import { FulfilmentView } from '@/components/talent/views/FulfilmentView';
import { InventoryView } from '@/components/talent/views/InventoryView';
import { RoyaltiesView } from '@/components/talent/views/RoyaltiesView';
import { FinancialsView } from '@/components/talent/views/FinancialsView';
import { SettingsView } from '@/components/talent/views/SettingsView';
import { TalentPartnerPortal } from '@/next/screens/unified/TalentPartnerPortal';
import { AmazonGrowthHub } from '@/components/shared/AmazonGrowthHub';
import { RosterPortfolioView } from '@/components/talent/views/RosterPortfolioView';

const TalentPartnerShell: React.FC<{ pinnedBrandId: string }> = ({ pinnedBrandId }) => {
  const { signOut, session } = useApp();
  const { shellMode, setTheme } = useTheme();
  const [activeSection, setActiveSection] = useState<string>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [partnerMeta, setPartnerMeta] = useState<PartnerSummaryResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchPartnerSummary()
      .then((res) => {
        if (!cancelled) setPartnerMeta(res);
      })
      .catch(() => {
        // handled inside portal view
      });
    return () => {
      cancelled = true;
    };
  }, [pinnedBrandId, session?.talentId]);

  const partnerName = partnerMeta?.talent
    ? `${partnerMeta.talent.name} · ${partnerMeta.tenant.name}`
    : partnerMeta?.tenant.name ?? pinnedBrandId;

  const agencyBranding = partnerMeta?.agency
    ? {
        shortCode: partnerMeta.agency.shortCode,
        name: partnerMeta.agency.name,
        logoVariant: partnerMeta.agency.logoVariant,
        customLogoUrl: partnerMeta.agency.customLogoUrl,
        accentHex: partnerMeta.agency.accentHex,
        headquarters: partnerMeta.agency.headquarters,
      }
    : null;

  return (
    <div className="talent-workspace min-h-screen flex bg-[#F7F7F8] dark:bg-black text-zinc-900 dark:text-zinc-100 transition-colors">
      <Sidebar
        vertical="talent_commerce"
        sessionTier="brand"
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        sessionLabel={partnerName}
        workspaceSubtitle={
          partnerMeta?.agency
            ? `${partnerMeta.agency.shortCode} Talent Portal · Powered by Mercenta`
            : 'Isolated Talent Partner Session'
        }
        agencyBranding={agencyBranding}
        onSignOut={signOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          vertical="talent_commerce"
          sessionTier="brand"
          activeSection={activeSection}
          contextSuffixLabel={partnerName}
          agencyBranding={agencyBranding}
          theme={shellMode}
          onToggleTheme={() => setTheme(shellMode === 'dark' ? 'brand-light' : 'brand-dark')}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onNavigate={setActiveSection}
          onSignOut={signOut}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <TalentPartnerPortal
            pinnedBrandId={pinnedBrandId}
            activeSection={activeSection}
            onSelectSection={setActiveSection}
          />
        </main>
      </div>
    </div>
  );
};

interface TalentShellInnerProps {
  activeAgency: TalentAgencyDto | null;
  agencies: TalentAgencyDto[];
  selectedAgencyId: string | null;
  setSelectedAgencyId: (id: string) => void;
  showAgencyModal: boolean;
  setShowAgencyModal: (show: boolean) => void;
  agencySearchQuery: string;
  setAgencySearchQuery: (q: string) => void;
  selectedRegionFilter: string;
  setSelectedRegionFilter: (reg: string) => void;
  filteredAgencies: TalentAgencyDto[];
  reloadAgencies: () => Promise<void>;
}

const TalentShellInner: React.FC<TalentShellInnerProps> = ({
  activeAgency,
  agencies,
  setSelectedAgencyId,
  showAgencyModal,
  setShowAgencyModal,
  agencySearchQuery,
  setAgencySearchQuery,
  selectedRegionFilter,
  setSelectedRegionFilter,
  filteredAgencies,
  reloadAgencies,
}) => {
  const { signIn, signOut, session } = useApp();
  const { shellMode, setTheme } = useTheme();
  const {
    activeSection,
    setActiveSection,
    selectedTalentId,
    setSelectedTalentId,
    selectedBrandId,
    setSelectedBrandId,
    talents,
    intelligenceMetrics,
    metrics,
    settings,
  } = useCommerce();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [addProductSignal, setAddProductSignal] = useState(0);
  const [addCampaignSignal, setAddCampaignSignal] = useState(0);
  const [addTalentSignal, setAddTalentSignal] = useState(0);

  const isAgencyAdmin = session?.tier === 'agency_admin';

  const agencyBranding = activeAgency
    ? {
        shortCode: activeAgency.shortCode,
        name: activeAgency.name,
        logoVariant: activeAgency.logoVariant,
        customLogoUrl: activeAgency.customLogoUrl,
        accentHex: activeAgency.accentHex,
        headquarters: activeAgency.headquarters,
      }
    : null;

  const activeTalent = talents.find((t) => t.id === selectedTalentId);
  const returnToCore =
    session?.tier === 'super_admin' ? () => signIn('admin', 'Super Admin', 'core') : undefined;

  const handleOpenAddProduct = () => {
    setActiveSection('concepts');
    setAddProductSignal((n) => n + 1);
  };

  const handleOpenAddCampaign = () => {
    setActiveSection('campaigns');
    setAddCampaignSignal((n) => n + 1);
  };

  const handleOpenAddTalent = () => {
    setActiveSection(isAgencyAdmin ? 'agency-team' : 'profile');
    setAddTalentSignal((n) => n + 1);
  };

  const quickAction =
    activeSection === 'dashboard' || activeSection === 'profile' || activeSection === 'agency-team' || activeSection === 'roster-directory'
      ? { label: isAgencyAdmin ? 'Manage Team & Roster' : 'Add Talent & Discover', handler: handleOpenAddTalent }
      : activeSection === 'campaigns'
        ? { label: 'New Campaign', handler: handleOpenAddCampaign }
        : activeSection === 'brands' || activeSection === 'uk-opportunities'
          ? { label: 'UK Acquisition Pipeline', handler: () => setActiveSection('acquisition') }
          : activeSection === 'brand-stores'
            ? { label: 'Amazon UK Growth', handler: () => setActiveSection('campaigns') }
            : { label: 'New Product Concept', handler: handleOpenAddProduct };

  const growthTargetBrandId = activeAgency?.talents[0]?.primaryBrandId ?? 'brd-speed-store';

  const renderSection = () => {
    if (isAgencyAdmin && (activeSection === 'royalties' || activeSection === 'financials')) {
      return (
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase text-[#FF6A00] font-semibold">
            <Lock className="w-4 h-4" />
            <span>Agency Tenant Scope Boundary</span>
          </div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
            Commercial Margin &amp; Commission Data Restricted
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-xl">
            Mercenta wholesale buyouts, platform commissions, and royalty settlement financials are restricted from Agency Admin workspaces.
          </p>
        </div>
      );
    }

    switch (activeSection) {
      case 'dashboard':
        return (
          <DashboardView
            onOpenAddProduct={handleOpenAddProduct}
            onOpenAddCampaign={handleOpenAddCampaign}
            onOpenAddTalent={handleOpenAddTalent}
          />
        );
      case 'agency-team':
        return (
          <AgencyTeamAccessView
            activeAgency={activeAgency}
            allAgencies={agencies}
            isSuperAdmin={!isAgencyAdmin}
            onSelectAgencyId={(id: string) => setSelectedAgencyId(id)}
            onAgenciesUpdated={reloadAgencies}
          />
        );
      case 'roster-directory':
        return (
          <RosterPortfolioView
            activeAgency={activeAgency}
            allAgencies={agencies}
            onSelectAgencyId={(id: string) => setSelectedAgencyId(id)}
            onPreviewStore={(talentId: string, brandId?: string) => {
              setSelectedTalentId(talentId);
              if (brandId) setSelectedBrandId(brandId);
              setActiveSection('brand-stores');
            }}
            onOpenTalentProfile={(talentId: string) => {
              setSelectedTalentId(talentId);
              setActiveSection('profile');
            }}
          />
        );
      case 'profile':
        return <ProfileView openAddTalentSignal={addTalentSignal} />;
      case 'brands':
        return <BrandsDiscoveryView />;
      case 'uk-opportunities':
        return <UkOpportunitiesView />;
      case 'acquisition':
        return <AcquisitionView />;
      case 'brand-stores':
        return (
          <BrandStoreView
            activeAgency={activeAgency}
            allAgencies={agencies}
            initialBrandId={selectedBrandId}
          />
        );
      case 'concepts':
        return <ProductsView openAddSignal={addProductSignal} />;
      case 'development':
        return <DevelopmentView />;
      case 'collections':
        return <CollectionsView />;
      case 'campaigns':
        return (
          <div className="space-y-8">
            <AmazonGrowthHub
              brandId={growthTargetBrandId}
              isMercentaAdmin={!isAgencyAdmin}
            />
            <CampaignsView openAddSignal={addCampaignSignal} />
          </div>
        );
      case 'assets':
        return <AssetsView />;
      case 'approvals':
        return <ApprovalsView activeAgency={activeAgency} isAgencyAdmin={isAgencyAdmin} />;
      case 'purchase-orders':
        return <PurchaseOrdersView />;
      case 'fulfilment':
        return <FulfilmentView />;
      case 'inventory':
        return <InventoryView />;
      case 'royalties':
        return <RoyaltiesView />;
      case 'financials':
        return <FinancialsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return (
          <DashboardView
            onOpenAddProduct={handleOpenAddProduct}
            onOpenAddCampaign={handleOpenAddCampaign}
            onOpenAddTalent={handleOpenAddTalent}
          />
        );
    }
  };

  const sessionBannerLabel = activeAgency
    ? `${activeAgency.shortCode} Studio · Powered by Mercenta`
    : 'Agency Studio · Powered by Mercenta';

  return (
    <div className="talent-workspace min-h-screen flex bg-[#F7F7F8] dark:bg-black text-zinc-900 dark:text-zinc-100 transition-colors">
      <Sidebar
        vertical="talent_commerce"
        sessionTier={session?.tier}
        activeSection={activeSection}
        onSelectSection={(id) => setActiveSection(id as NavSectionId)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        sessionLabel={
          isAgencyAdmin
            ? `${activeAgency?.shortCode ?? 'Agency'} · ${session?.role ?? 'Agency Admin'}`
            : activeTalent
              ? `Active Talent: ${activeTalent.name}`
              : sessionBannerLabel
        }
        workspaceSubtitle={activeAgency?.name ?? 'Talent IP & Licensing Ops'}
        agencyBranding={agencyBranding}
        talentBadges={{
          totalTalents: activeAgency?.talents.length ?? intelligenceMetrics.totalTalents,
          brandsDiscovered: intelligenceMetrics.brandsDiscovered,
          activeAcquisitionsCount: intelligenceMetrics.activeAcquisitionsCount,
          brandStoresCount: intelligenceMetrics.brandStoresCount,
          outstandingApprovals: metrics.outstandingApprovals,
        }}
        onReturnToCore={returnToCore}
        onSignOut={signOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          vertical="talent_commerce"
          sessionTier={session?.tier}
          activeSection={activeSection}
          contextSuffixLabel={activeAgency ? `${activeAgency.shortCode} Studio` : activeTalent?.name ?? null}
          agencyBranding={agencyBranding}
          theme={shellMode}
          onToggleTheme={() => setTheme(shellMode === 'dark' ? 'brand-light' : 'brand-dark')}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onNavigate={(id) => setActiveSection(id as NavSectionId)}
          primaryCtaLabel={quickAction.label}
          onPrimaryCta={quickAction.handler}
          secondaryCtaLabel="Revisions & Approvals"
          secondaryCtaTarget="approvals"
          onReturnToCore={returnToCore}
          onSignOut={signOut}
        />

        {settings.showWatermarkNotice && !isAgencyAdmin && (
          <div className="bg-zinc-900 dark:bg-zinc-950 text-zinc-200 px-4 sm:px-6 lg:px-8 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <strong className="text-white font-semibold">
                {activeAgency?.shortCode ?? 'Agency'} Commercial Intelligence &amp; UK Platform
              </strong>
              <PoweredByMercenta compact className="bg-zinc-900/80 border-zinc-700" />
              <span className="text-zinc-400">
                International research feeds Amazon UK (£ GBP) wholesale evaluation &amp; storefront execution.
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-zinc-400 whitespace-nowrap font-sans">
              {activeAgency?.headquarters ? <CountryFlag country={activeAgency.headquarters} size="xs" /> : null}
              <span>{activeAgency?.headquarters ?? 'London · Amazon UK'}</span>
            </span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderSection()}
        </main>
      </div>

      {/* Agency Selection & Switching Modal */}
      {showAgencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#0B0B0D] rounded-xl border border-zinc-200 dark:border-zinc-800 max-w-5xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#FF6A00]/10 text-[#FF6A00]">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
                    Select Talent Agency Tenant — Powered by Mercenta
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Choose an official global talent agency workspace across North America, Europe, Africa, or Asia to manage UK Amazon storefronts, licensing, and merchandising.
                  </p>
                </div>
              </div>
              {!session?.agencyId && activeAgency && (
                <button
                  type="button"
                  onClick={() => setShowAgencyModal(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  ✕ Close
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[260px]">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search agencies or talents (e.g., CAA, Night Media, MrBeast, HYBE)..."
                  value={agencySearchQuery}
                  onChange={(e) => setAgencySearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {['All', 'North America', 'United Kingdom & Europe', 'Africa', 'Asia-Pacific'].map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setSelectedRegionFilter(reg)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      selectedRegionFilter === reg
                        ? 'bg-[#FF6A00] text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {reg}
                  </button>
                ))}
              </div>
            </div>

            {/* Agency Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto pr-1 flex-1">
              {filteredAgencies.map((ag) => {
                const isSelected = activeAgency?.id === ag.id;
                return (
                  <div
                    key={ag.id}
                    onClick={() => {
                      setSelectedAgencyId(ag.id);
                      setShowAgencyModal(false);
                    }}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group relative ${
                      isSelected
                        ? 'border-[#FF6A00] bg-[#FF6A00]/5 dark:bg-[#FF6A00]/10 ring-1 ring-[#FF6A00]'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 hover:border-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AgencyLogo
                            variant={ag.logoVariant}
                            shortCode={ag.shortCode}
                            agencyName={ag.name}
                            customLogoUrl={ag.customLogoUrl}
                            accentHex={ag.accentHex}
                            size="md"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-sans text-[#FF6A00] uppercase font-semibold">
                              {ag.shortCode} · {ag.region}
                            </span>
                            <h3 className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-[#FF6A00] transition-colors flex items-center gap-1.5">
                              <CountryFlag country={ag.headquarters} size="xs" />
                              <span className="truncate">{ag.name}</span>
                            </h3>
                          </div>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-5 h-5 text-[#FF6A00] shrink-0" />
                        )}
                      </div>

                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                        <CountryFlag country={ag.headquarters} size="xs" />
                        <span>HQ: {ag.headquarters} · {ag.talents.length} Verified Talents</span>
                      </p>

                      <div className="space-y-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
                        <span className="text-[10px] font-sans uppercase text-zinc-400">
                          Verified Roster Highlights:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {ag.talents.slice(0, 4).map((t) => (
                            <span
                              key={t.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium"
                            >
                              <CountryFlag country={t.primaryMarket} size="xs" />
                              <span>{t.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                      <span className="text-[10px] font-sans text-zinc-400">
                        {ag.teamMembers.length} Team Members
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAgencyId(ag.id);
                          setShowAgencyModal(false);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#FF6A00] text-white'
                            : 'bg-zinc-900 dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] dark:hover:text-white'
                        }`}
                      >
                        {isSelected ? 'Active Workspace' : 'Select Agency'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 flex items-center justify-between text-xs text-zinc-500">
              <span>Showing {filteredAgencies.length} global talent agencies across North America, Europe, Africa &amp; Asia.</span>
              <button
                type="button"
                onClick={() => setShowAgencyModal(false)}
                className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black font-medium hover:bg-[#FF6A00] transition-colors cursor-pointer"
              >
                Done / Enter Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const TalentWorkspace: React.FC = () => {
  const { session } = useApp();
  const [agencies, setAgencies] = useState<TalentAgencyDto[]>([]);
  const [selectedAgencyId, setSelectedAgencyId] = useState<string | null>(session?.agencyId ?? null);
  const [showAgencyModal, setShowAgencyModal] = useState<boolean>(!session?.agencyId);
  const [agencySearchQuery, setAgencySearchQuery] = useState<string>('');
  const [selectedRegionFilter, setSelectedRegionFilter] = useState<string>('All');

  const reloadAgencies = useCallback(async () => {
    try {
      const res = await fetchAgencies();
      setAgencies(res.agencies);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void reloadAgencies();
  }, [reloadAgencies]);

  useEffect(() => {
    if (session?.agencyId) {
      setSelectedAgencyId(session.agencyId);
      setShowAgencyModal(false);
    }
  }, [session?.agencyId]);

  const activeAgency = useMemo(() => {
    const targetId = session?.agencyId ?? selectedAgencyId;
    return (
      agencies.find((a) => a.id === targetId) ??
      agencies[0] ??
      null
    );
  }, [agencies, session?.agencyId, selectedAgencyId]);

  const filteredAgencies = useMemo(() => {
    return agencies.filter((ag) => {
      const matchesRegion =
        selectedRegionFilter === 'All' || ag.region.toLowerCase().includes(selectedRegionFilter.toLowerCase());
      const matchesQuery =
        !agencySearchQuery ||
        ag.name.toLowerCase().includes(agencySearchQuery.toLowerCase()) ||
        ag.shortCode.toLowerCase().includes(agencySearchQuery.toLowerCase()) ||
        ag.headquarters.toLowerCase().includes(agencySearchQuery.toLowerCase()) ||
        ag.talents.some((t) => t.name.toLowerCase().includes(agencySearchQuery.toLowerCase()));
      return matchesRegion && matchesQuery;
    });
  }, [agencies, selectedRegionFilter, agencySearchQuery]);

  if (session?.tier === 'brand' && session.tenantId) {
    return <TalentPartnerShell pinnedBrandId={session.tenantId} />;
  }

  return (
    <CommerceProvider activeAgency={activeAgency} agencyTalents={activeAgency?.talents}>
      <TalentShellInner
        activeAgency={activeAgency}
        agencies={agencies}
        selectedAgencyId={selectedAgencyId}
        setSelectedAgencyId={setSelectedAgencyId}
        showAgencyModal={showAgencyModal}
        setShowAgencyModal={setShowAgencyModal}
        agencySearchQuery={agencySearchQuery}
        setAgencySearchQuery={setAgencySearchQuery}
        selectedRegionFilter={selectedRegionFilter}
        setSelectedRegionFilter={setSelectedRegionFilter}
        filteredAgencies={filteredAgencies}
        reloadAgencies={reloadAgencies}
      />
    </CommerceProvider>
  );
};
