import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import { useCanonicalQuerySync } from '@/data/queries';
import { getCoreData } from '@/data/verticalData';
import { useApp } from '@/context/GlobalStateContext';
import { useTheme } from '@/context/ThemeContext';
import { IntegrationsProvider } from '@/integrations/IntegrationsContext';
import {
  navigateProductView,
  parseProductPath,
  recordLinkQuery,
} from '@/lib/runtime/productRoutes';
import { EmptyStateBlock, LoadingRows } from '@/next/components/ConsolePrimitives';
import { BrandViewStatusBanner } from '@/next/components/BrandViewStatus';
import { getNavItemsForVertical } from '@/components/layout/Sidebar';
import { WorkspaceShell } from '@/components/layout/WorkspaceShell';
import { DhlHubView } from '@/next/screens/dhl/DhlHubView';
import { AmazonGrowthHub } from '@/components/shared/AmazonGrowthHub';
import '@/next/next.css';

/* ── LAZY CORE SCREEN IMPORTS (NO BWS OR TALENT IMPORTS) ──────────────────── */

const AdsManagerScreen = lazy(() =>
  import('@/next/screens/ads/AdsManagerScreen').then((m) => ({ default: m.AdsManagerScreen }))
);
const WorkWorkspaceScreen = lazy(() =>
  import('@/next/screens/shared/WorkWorkspaceScreen').then((m) => ({
    default: m.WorkWorkspaceScreen,
  }))
);

// Core Brand screens (21)
const BrandOverviewScreen = lazy(() =>
  import('@/next/screens/brand/BrandOverviewScreen').then((m) => ({
    default: m.BrandOverviewScreen,
  }))
);
const BrandPurchaseOrdersScreen = lazy(() =>
  import('@/next/screens/brand/BrandPurchaseOrdersScreen').then((m) => ({
    default: m.BrandPurchaseOrdersScreen,
  }))
);
/* §R55 — the brand's own Amazon (vendor 1P) orders: read from the four `vendor_*` tables (049). */
const BrandVendorOrdersScreen = lazy(() =>
  import('@/next/screens/brand/BrandVendorOrdersScreen').then((m) => ({
    default: m.BrandVendorOrdersScreen,
  }))
);
const BrandLogisticsScreen = lazy(() =>
  import('@/next/screens/brand/BrandLogisticsScreen').then((m) => ({
    default: m.BrandLogisticsScreen,
  }))
);
const BrandReturnsScreen = lazy(() =>
  import('@/next/screens/brand/BrandReturnsScreen').then((m) => ({
    default: m.BrandReturnsScreen,
  }))
);
const BrandCatalogScreen = lazy(() =>
  import('@/next/screens/brand/BrandCatalogScreen').then((m) => ({
    default: m.BrandCatalogScreen,
  }))
);
const BrandInventoryScreen = lazy(() =>
  import('@/next/screens/brand/BrandInventoryScreen').then((m) => ({
    default: m.BrandInventoryScreen,
  }))
);
const BrandCommercialReadinessScreen = lazy(() =>
  import('@/next/screens/brand/BrandCommercialReadinessScreen').then((m) => ({
    default: m.BrandCommercialReadinessScreen,
  }))
);
const BrandLiftOffScreen = lazy(() =>
  import('@/next/screens/brand/BrandLiftOffScreen').then((m) => ({
    default: m.BrandLiftOffScreen,
  }))
);
const BrandOnboardingScreen = lazy(() =>
  import('@/next/screens/brand/BrandOnboardingScreen').then((m) => ({
    default: m.BrandOnboardingScreen,
  }))
);
const BrandComplianceScreen = lazy(() =>
  import('@/next/screens/brand/BrandComplianceScreen').then((m) => ({
    default: m.BrandComplianceScreen,
  }))
);
const BrandContractsScreen = lazy(() =>
  import('@/next/screens/brand/BrandContractsScreen').then((m) => ({
    default: m.BrandContractsScreen,
  }))
);
const BrandAnalyticsScreen = lazy(() =>
  import('@/next/screens/brand/BrandAnalyticsScreen').then((m) => ({
    default: m.BrandAnalyticsScreen,
  }))
);
const BrandMarketIntelScreen = lazy(() =>
  import('@/next/screens/brand/BrandMarketIntelScreen').then((m) => ({
    default: m.BrandMarketIntelScreen,
  }))
);
const BrandReportsScreen = lazy(() =>
  import('@/next/screens/brand/BrandReportsScreen').then((m) => ({
    default: m.BrandReportsScreen,
  }))
);
const BrandDocumentsScreen = lazy(() =>
  import('@/next/screens/brand/BrandDocumentsScreen').then((m) => ({
    default: m.BrandDocumentsScreen,
  }))
);
const BrandSupportScreen = lazy(() =>
  import('@/next/screens/brand/BrandSupportScreen').then((m) => ({
    default: m.BrandSupportScreen,
  }))
);
const BrandTeamMessagesScreen = lazy(() =>
  import('@/next/screens/brand/BrandTeamMessagesScreen').then((m) => ({
    default: m.BrandTeamMessagesScreen,
  }))
);
const BrandSettingsScreen = lazy(() =>
  import('@/next/screens/brand/BrandSettingsScreen').then((m) => ({
    default: m.BrandSettingsScreen,
  }))
);

// Core Admin screens (28)
const AdminOverviewScreen = lazy(() =>
  import('@/next/screens/admin/AdminOverviewScreen').then((m) => ({
    default: m.AdminOverviewScreen,
  }))
);
const ControlCentreScreen = lazy(() =>
  import('@/next/screens/admin/ControlCentreScreen').then((m) => ({
    default: m.ControlCentreScreen,
  }))
);
const AdminPurchaseOrdersScreen = lazy(() =>
  import('@/next/screens/admin/AdminPurchaseOrdersScreen').then((m) => ({
    default: m.AdminPurchaseOrdersScreen,
  }))
);
const AdminLogisticsScreen = lazy(() =>
  import('@/next/screens/admin/AdminLogisticsScreen').then((m) => ({
    default: m.AdminLogisticsScreen,
  }))
);
const AdminReturnsScreen = lazy(() =>
  import('@/next/screens/admin/AdminReturnsScreen').then((m) => ({
    default: m.AdminReturnsScreen,
  }))
);
const BrandCrmScreen = lazy(() =>
  import('@/next/screens/admin/BrandCrmScreen').then((m) => ({
    default: m.BrandCrmScreen,
  }))
);
const OnboardingPipelineScreen = lazy(() =>
  import('@/next/screens/admin/OnboardingPipelineScreen').then((m) => ({
    default: m.OnboardingPipelineScreen,
  }))
);
const MarketingHubScreen = lazy(() =>
  import('@/next/screens/admin/MarketingHubScreen').then((m) => ({
    default: m.MarketingHubScreen,
  }))
);
const MarketingStudioScreen = lazy(() =>
  import('@/next/screens/admin/MarketingStudioScreen').then((m) => ({
    default: m.MarketingStudioScreen,
  }))
);
const AdminBrandIntelligenceScreen = lazy(() =>
  import('@/next/screens/admin/AdminBrandIntelligenceScreen').then((m) => ({
    default: m.AdminBrandIntelligenceScreen,
  }))
);
const AdminCatalogScreen = lazy(() =>
  import('@/next/screens/admin/AdminCatalogScreen').then((m) => ({
    default: m.AdminCatalogScreen,
  }))
);
const FulfillmentTrackScreen = lazy(() =>
  import('@/next/screens/admin/FulfillmentTrackScreen').then((m) => ({
    default: m.FulfillmentTrackScreen,
  }))
);
const RetailPipelineScreen = lazy(() =>
  import('@/next/screens/admin/RetailPipelineScreen').then((m) => ({
    default: m.RetailPipelineScreen,
  }))
);
const AdminBillingScreen = lazy(() =>
  import('@/next/screens/admin/AdminBillingScreen').then((m) => ({
    default: m.AdminBillingScreen,
  }))
);
const AdminContractsScreen = lazy(() =>
  import('@/next/screens/admin/AdminContractsScreen').then((m) => ({
    default: m.AdminContractsScreen,
  }))
);
const AdminComplianceScreen = lazy(() =>
  import('@/next/screens/admin/AdminComplianceScreen').then((m) => ({
    default: m.AdminComplianceScreen,
  }))
);
const AdminMessagesScreen = lazy(() =>
  import('@/next/screens/admin/AdminMessagesScreen').then((m) => ({
    default: m.AdminMessagesScreen,
  }))
);
const AdminHelpdeskScreen = lazy(() =>
  import('@/next/screens/admin/AdminHelpdeskScreen').then((m) => ({
    default: m.AdminHelpdeskScreen,
  }))
);
const AdminMonitoringScreen = lazy(() =>
  import('@/next/screens/admin/AdminMonitoringScreen').then((m) => ({
    default: m.AdminMonitoringScreen,
  }))
);
const SuperAdminScreen = lazy(() =>
  import('@/next/screens/admin/SuperAdminScreen').then((m) => ({
    default: m.SuperAdminScreen,
  }))
);
const AdminAuditLogScreen = lazy(() =>
  import('@/next/screens/admin/AdminAuditLogScreen').then((m) => ({
    default: m.AdminAuditLogScreen,
  }))
);
/* §R37 (2026-12-15) — the Super Admin screen that GRANTS the approval `R34`/`R35` enforce. */
const AdminAccountsScreen = lazy(() =>
  import('@/next/screens/admin/AdminAccountsScreen').then((m) => ({
    default: m.AdminAccountsScreen,
  }))
);
const AdminUsertourScreen = lazy(() =>
  import('@/next/screens/admin/AdminUsertourScreen').then((m) => ({
    default: m.AdminUsertourScreen,
  }))
);
const AdminIntegrationsScreen = lazy(() =>
  import('@/next/screens/admin/AdminIntegrationsScreen').then((m) => ({
    default: m.AdminIntegrationsScreen,
  }))
);
const FounderInvestorScreen = lazy(() =>
  import('@/next/screens/admin/FounderInvestorScreen').then((m) => ({
    default: m.FounderInvestorScreen,
  }))
);
const PartnershipsScreen = lazy(() =>
  import('@/next/screens/admin/PartnershipsScreen').then((m) => ({
    default: m.PartnershipsScreen,
  }))
);
const UnifiedCommandCenter = lazy(() =>
  import('@/next/screens/unified/UnifiedCommandCenter').then((m) => ({
    default: m.UnifiedCommandCenter,
  }))
);
const UnifiedWorkflowsPanel = lazy(() =>
  import('@/next/screens/unified/UnifiedWorkflowsPanel').then((m) => ({
    default: m.UnifiedWorkflowsPanel,
  }))
);

export const CoreWorkspace: React.FC = () => {
  useCanonicalQuerySync();
  const coreData = useMemo(() => getCoreData(), []);
  const {
    session,
    environment,
    brandProfile,
    signOut,
    staff,
    actingStaffId,
    setActingStaffId,
    canCurrentUserMutate,
  } = useApp();
  const { shellMode, setTheme } = useTheme();

  const isBrandSession = session?.tier === 'brand' || environment === 'brand';
  const productEnv = isBrandSession ? 'brand' : 'admin';

  const navItems = useMemo(
    () => getNavItemsForVertical('core', session?.tier ?? (isBrandSession ? 'brand' : 'admin_staff')),
    [session?.tier, isBrandSession]
  );

  const [activeViewId, setActiveViewId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseProductPath(window.location.pathname);
      if (parsed?.view) return parsed.view;
    }
    return session?.tier === 'super_admin' ? 'unified_control_centre' : 'overview';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const resolvedViewId = useMemo(() => {
    if (navItems.some((item) => item.id === activeViewId)) return activeViewId;
    return navItems[0]?.id ?? 'overview';
  }, [navItems, activeViewId]);

  const activeNavItem = useMemo(
    () => navItems.find((item) => item.id === resolvedViewId) ?? null,
    [navItems, resolvedViewId]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      const parsed = parseProductPath(window.location.pathname);
      if (parsed?.view) setActiveViewId(parsed.view);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const selectView = (viewId: string) => {
    setActiveViewId(viewId);
    setMobileMenuOpen(false);
    navigateProductView(productEnv, viewId);
  };

  const renderCoreBrandScreen = () => {
    switch (resolvedViewId) {
      case'overview':
        return (
          <BrandOverviewScreen
            onNavigate={(viewId, poNumber) => {
              setActiveViewId(viewId);
              navigateProductView(
                'brand',
                viewId,
                poNumber ? recordLinkQuery('po', poNumber) : undefined
              );
            }}
          />
        );
      case'purchase_orders':
        return (
          <BrandPurchaseOrdersScreen
            onOpenLogistics={(poNumber) => {
              setActiveViewId('logistics');
              navigateProductView('brand', 'logistics', recordLinkQuery('po', poNumber));
            }}
          />
        );
      case'vendor_orders':
        /* §R55 — the brand's own Amazon (vendor 1P) orders, read scope-bound to the signed-in brand. */
        return <BrandVendorOrdersScreen />;
      case'dhl_hub':
        return <DhlHubView isSuperAdmin={false} />;
      case'logistics':
        return <BrandLogisticsScreen />;
      case'returns':
        return (
          <BrandReturnsScreen
            onOpenPo={(poNumber) => {
              setActiveViewId('purchase_orders');
              navigateProductView('brand', 'purchase_orders', recordLinkQuery('po', poNumber));
            }}
            onOpenDeductions={() => selectView('analytics')}
          />
        );
      case'work':
        return <WorkWorkspaceScreen scope="brand" initialView="list" onNavigate={selectView} />;
      case'calendar':
        return <WorkWorkspaceScreen scope="brand" initialView="calendar" onNavigate={selectView} />;
      case'catalog':
        return <BrandCatalogScreen />;
      case'inventory':
        return <BrandInventoryScreen />;
      case'commercial_readiness':
        return <BrandCommercialReadinessScreen />;
      case'lift_off':
        return <BrandLiftOffScreen onOpenCases={() => selectView('cases')} />;
      case'onboarding':
        return <BrandOnboardingScreen onNavigateSettings={() => selectView('settings')} />;
      case'compliance':
        return <BrandComplianceScreen />;
      case'contracts':
        return <BrandContractsScreen />;
      case'analytics':
        return <BrandAnalyticsScreen />;
      case'ads_management':
        return (
          <div className="space-y-8">
            <AmazonGrowthHub
              brandId={session?.tenantId ?? 'brand-astonish'}
              isMercentaAdmin={false}
            />
            <AdsManagerScreen vertical="core" scope="brand" />
          </div>
        );
      case'market':
        return <BrandMarketIntelScreen />;
      case'reports':
        return <BrandReportsScreen />;
      case'documents':
        return <BrandDocumentsScreen />;
      case'cases':
        return <BrandSupportScreen />;
      case'team':
        return <BrandTeamMessagesScreen />;
      case'settings':
        return <BrandSettingsScreen onOpenContracts={() => selectView('contracts')} />;
      default:
        return (
          <EmptyStateBlock
            title={`Unknown view: ${resolvedViewId}`}
            description="Select an available workspace view from the navigation rail."
            actionLabel="Open Dashboard"
            onAction={() => selectView('overview')}
          />
        );
    }
  };

  const renderCoreAdminScreen = () => {
    if (activeNavItem?.superAdminOnly && session?.tier !== 'super_admin') {
      return (
        <EmptyStateBlock
          title="Super Admin access required"
          description={`${activeNavItem.label} is restricted exclusively to Super Admin sessions.`}
          actionLabel="Open Overview"
          onAction={() => selectView('overview')}
        />
      );
    }

    switch (resolvedViewId) {
      case 'unified_control_centre':
        return <UnifiedCommandCenter onNavigateView={selectView} />;
      case 'dhl_hub':
        return <DhlHubView isSuperAdmin={true} />;
      case 'spapi_dpp':
        return <AdminIntegrationsScreen initialTab="spapi_dpp" />;
      case 'unified_onboarding':
        return <UnifiedWorkflowsPanel mode="onboarding" />;
      case 'unified_helpdesk':
        return <UnifiedWorkflowsPanel mode="helpdesk" />;
      case 'unified_messages':
        return <UnifiedWorkflowsPanel mode="messages" />;
      case 'unified_ads':
      case 'ads_management':
      case 'amazon_ads':
        return <UnifiedWorkflowsPanel mode="ads" />;
      case 'unified_operations':
        return <UnifiedWorkflowsPanel mode="operations" />;
      case'overview':
        return <AdminOverviewScreen onNavigate={selectView} />;
      case'control_centre':
        return <ControlCentreScreen onNavigate={selectView} />;
      case'work':
        return <WorkWorkspaceScreen scope="admin" initialView="list" onNavigate={selectView} />;
      case'purchase_orders_admin':
        return <AdminPurchaseOrdersScreen />;
      case'logistics':
        return <AdminLogisticsScreen onOpenIntegrations={() => selectView('integrations')} />;
      case'returns_tracking':
        return <AdminReturnsScreen />;
      case'calendar':
        return <WorkWorkspaceScreen scope="admin" initialView="calendar" onNavigate={selectView} />;
      case'crm':
        return <BrandCrmScreen />;
      case'onboarding_pipeline':
        return <OnboardingPipelineScreen />;
      case 'marketing_studio':
        return <MarketingStudioScreen />;
      case 'outreach':
      case'marketing':
        return <MarketingHubScreen />;
      case'brand_intelligence':
        return <AdminBrandIntelligenceScreen />;
      case'catalog':
        return <AdminCatalogScreen />;
      case'fulfillment_track':
        return <FulfillmentTrackScreen />;
      case'retail_pipeline':
        return <RetailPipelineScreen />;
      case'billing':
        return <AdminBillingScreen />;
      case'contracts_admin':
        return <AdminContractsScreen />;
      case'compliance':
        return <AdminComplianceScreen />;
      case'messages':
        return <AdminMessagesScreen />;
      case'helpdesk':
        return <AdminHelpdeskScreen />;
      case'monitoring':
        return <AdminMonitoringScreen />;
      case'super_admin':
        return <SuperAdminScreen onNavigateView={selectView} />;
      case'audit_log':
        return <AdminAuditLogScreen />;
      case 'accounts_access':
        /* §R37 — `superAdminOnly` above already refuses a non-Super-Admin session, and the FUNCTION
           refuses it again on the server. */
        return <AdminAccountsScreen />;
      case'usertour':
        return <AdminUsertourScreen />;
      case'integrations':
        return <AdminIntegrationsScreen />;
      case'founder_centre':
        return <FounderInvestorScreen />;
      case'partnerships':
        return <PartnershipsScreen />;
      default:
        return (
          <EmptyStateBlock
            title={`Unknown view: ${resolvedViewId}`}
            description="Select an available Operations Console view from the navigation rail."
            actionLabel="Open Overview"
            onAction={() => selectView('overview')}
          />
        );
    }
  };

  const matchedCoreBrand = session?.tenantId
    ? coreData.brands.find((b) => b.id === session.tenantId)
    : undefined;
  const brandDisplayName =
    brandProfile.businessName ||
    matchedCoreBrand?.profile.businessName ||
    session?.tenantId ||
    null;
  const brandCountry = brandProfile.nation || matchedCoreBrand?.nation || 'United Kingdom';

  return (
    <IntegrationsProvider>
      <WorkspaceShell
        className="mercenta-next"
        sidebar={{
          vertical: 'core',
          sessionTier: session?.tier ?? (isBrandSession ? 'brand' : 'admin_staff'),
          activeSection: resolvedViewId,
          onSelectSection: selectView,
          mobileOpen: mobileMenuOpen,
          onCloseMobile: () => setMobileMenuOpen(false),
          sessionLabel: isBrandSession
            ? brandDisplayName || 'Brand Partner Portal'
            : session?.role || 'Mercenta Operations',
          workspaceSubtitle: isBrandSession
            ? 'Isolated Core Brand Session'
            : `${coreData.brands.length} Core Brands · UK Wholesale Ops`,
          onSignOut: signOut,
        }}

        topBar={{
          vertical: 'core',
          sessionTier: session?.tier ?? (isBrandSession ? 'brand' : 'admin_staff'),
          activeSection: resolvedViewId,
          contextSuffixLabel: isBrandSession ? brandDisplayName : session?.role ?? null,
          brandBranding:
            isBrandSession && brandDisplayName
              ? {
                  id: session?.tenantId || brandDisplayName,
                  name: brandDisplayName,
                  country: brandCountry,
                }
              : null,
          theme: shellMode,
          onToggleTheme: () => setTheme(shellMode === 'dark' ? 'brand-light' : 'brand-dark'),
          onOpenMobileMenu: () => setMobileMenuOpen(true),
          onNavigate: selectView,
          secondaryCtaLabel: isBrandSession ? 'UK Compliance' : 'Brand CRM',
          secondaryCtaTarget: isBrandSession ? 'compliance' : 'crm',
          onSignOut: signOut,
        }}

        banner={
          !isBrandSession && staff.length > 0 ? (
            <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] px-4 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                <span className="font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                  CORE OPS
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {coreData.brands.length} partner brands · {coreData.purchaseOrders.length} active POs
                </span>
              </div>
              <label className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                <Shield className="w-3.5 h-3.5 text-[#FF6A00]" aria-hidden="true" />
                <span className="text-zinc-500 dark:text-zinc-400">Acting staff:</span>
                <select
                  aria-label="Acting staff member"
                  value={actingStaffId}
                  onChange={(e) => setActingStaffId(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white text-xs"
                >
                  {staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.permissionTier === 'full' ? 'Full' : 'View-only'})
                    </option>
                  ))}
                </select>
                {!canCurrentUserMutate && (
                  <span className="font-sans text-[11px] text-[#FF6A00]">Read-only</span>
                )}
              </label>
            </div>
          ) : null
        }
      >
        <Suspense fallback={<LoadingRows rows={6} />}>
          {isBrandSession ? (
            <>
              <BrandViewStatusBanner viewId={resolvedViewId} />
              {renderCoreBrandScreen()}
            </>
          ) : (
            renderCoreAdminScreen()
          )}
        </Suspense>
      </WorkspaceShell>
    </IntegrationsProvider>
  );
};
