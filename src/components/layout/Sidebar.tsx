import React from 'react';
import { COMPANY_LEGAL_NAME_UPPER } from '@/config/company';
import { BrandViewStatusChip } from '@/next/components/BrandViewStatus';
import { brandViewStatusFor } from '@/next/screens/brand/brandViewStatus';
import { isLiveEnvironment } from '@/config/environment';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Crown,
  FileCheck2,
  FileText,
  FolderKanban,
  GitBranch,
  Globe2,
  Handshake,
  HelpCircle,
  Image,
  Layers,
  LayoutDashboard,
  Lock,
  Megaphone,
  MessageSquare,
  Package,
  PoundSterling,
  Rocket,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Ship,
  ShoppingBag,
  Sliders,
  Store,
  Target,
  TrendingUp,
  Truck,
  Users,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { CountryFlag } from '@/components/shared/CountryFlag';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import type { OperatingVertical } from '@/data/verticalData';
import type { AgencyLogoVariant } from '@/lib/api/platformClient';
import type { SessionTier } from '@/lib/auth/rbac';
import { canAccessView } from '@/lib/auth/rbac';
import type { NavSectionId as BwsNavSectionId } from '@/types/bws';

export interface UnifiedNavItem {
  id: string;
  label: string;
  group: string;
  icon: React.FC<{ className?: string }>;
  prominent?: boolean;
  badge?: number;
  superAdminOnly?: boolean;
  rbacViewId?: string;
}

/**
 * Verbatim Dash-1 BWS Ops Navigation (4 groups, 22 sections).
 */
export interface NavItemConfig {
  id: BwsNavSectionId;
  label: string;
  group:
    | 'Core Intelligence'
    | 'Commercial & Portfolio'
    | 'Operations & Compliance'
    | 'Growth & Platform';
  icon: React.FC<{ className?: string }>;
  prominent?: boolean;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', group: 'Core Intelligence', icon: LayoutDashboard },
  { id: 'country-discovery', label: 'Country Discovery', group: 'Core Intelligence', icon: Globe2, prominent: true },
  { id: 'brand-discovery', label: 'Brand Discovery', group: 'Core Intelligence', icon: Search },
  { id: 'brand-intelligence', label: 'Brand Intelligence', group: 'Core Intelligence', icon: Building2 },
  { id: 'uk-distribution', label: 'UK Distribution Research', group: 'Core Intelligence', icon: Compass },
  { id: 'amazon-uk', label: 'Amazon UK Research', group: 'Core Intelligence', icon: ShoppingBag },
  { id: 'pitch-targets', label: '1P Pitch Targets', group: 'Core Intelligence', icon: Target, prominent: true },
  { id: 'opportunity-assessment', label: 'Opportunity Assessment', group: 'Core Intelligence', icon: ClipboardCheck },

  { id: 'acquisition-pipeline', label: 'Acquisition Pipeline', group: 'Commercial & Portfolio', icon: GitBranch },
  { id: 'brand-portfolio', label: 'Brand Portfolio', group: 'Commercial & Portfolio', icon: BookOpen },
  { id: 'product-catalogue', label: 'Product Catalogue', group: 'Commercial & Portfolio', icon: Package },
  { id: 'brand-onboarding', label: 'Brand Onboarding', group: 'Commercial & Portfolio', icon: FileCheck2 },
  { id: 'partner-portal', label: 'Partner Portal', group: 'Commercial & Portfolio', icon: Users, prominent: true },

  { id: 'compliance-regulatory', label: 'Compliance & Regulatory', group: 'Operations & Compliance', icon: ShieldCheck },
  { id: 'import-excise', label: 'Import & Excise', group: 'Operations & Compliance', icon: Ship },
  { id: 'wholesale-distribution', label: 'Wholesale Distribution', group: 'Operations & Compliance', icon: Truck },
  { id: 'inventory-fulfilment', label: 'Inventory & Fulfilment', group: 'Operations & Compliance', icon: Boxes },
  { id: 'dhl-hub', label: 'Shipping Portal', group: 'Operations & Compliance', icon: Truck, prominent: true },

  { id: 'campaign-studio', label: 'Campaign Studio', group: 'Growth & Platform', icon: Megaphone },
  { id: 'brand-growth', label: 'Brand Growth', group: 'Growth & Platform', icon: TrendingUp },
  { id: 'financials', label: 'Financials', group: 'Growth & Platform', icon: PoundSterling },
  { id: 'reports-analytics', label: 'Reports & Analytics', group: 'Growth & Platform', icon: BarChart3 },
  { id: 'settings', label: 'Admin & Settings', group: 'Growth & Platform', icon: Settings },
];

const BWS_GROUPS: NavItemConfig['group'][] = [
  'Core Intelligence',
  'Commercial & Portfolio',
  'Operations & Compliance',
  'Growth & Platform',
];

/**
 * Isolated External BWS Partner Portal Navigation (pinned to 1 brand).
 */
const BWS_PARTNER_NAV_ITEMS: UnifiedNavItem[] = [
  { id: 'overview', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard, prominent: true },
  { id: 'purchase-orders', label: 'Purchase Orders', group: 'Operations', icon: ClipboardList, prominent: true },
  { id: 'dhl-hub', label: 'Shipping Portal', group: 'Operations', icon: Truck, prominent: true },
  { id: 'logistics-bond', label: 'Logistics & Bond', group: 'Operations', icon: Truck },
  { id: 'catalogue', label: 'Catalogue & ASINs', group: 'Catalogue & Policy', icon: Package },
  { id: 'compliance', label: 'Excise & Compliance', group: 'Catalogue & Policy', icon: ShieldCheck },
  { id: 'advertising', label: 'Advertising (18+)', group: 'Growth & Payouts', icon: Megaphone },
  { id: 'payouts', label: 'Payout Statements', group: 'Growth & Payouts', icon: PoundSterling, prominent: true },
  { id: 'cases', label: 'Support & Cases', group: 'Support', icon: HelpCircle },
  { id: 'messages', label: 'Live Team Chat', group: 'Support', icon: MessageSquare },
  { id: 'settings', label: 'Account Settings', group: 'Support', icon: Settings },
];

/**
 * Isolated External Talent Partner Portal Navigation (pinned to 1 talent/brand).
 */
const TALENT_PARTNER_NAV_ITEMS: UnifiedNavItem[] = [
  { id: 'dashboard', label: 'Store & Dashboard', group: 'Storefront & Approvals', icon: LayoutDashboard, prominent: true },
  { id: 'approvals', label: 'Concept Approvals', group: 'Storefront & Approvals', icon: CheckSquare, prominent: true },
  { id: 'brands', label: 'My Brands & Products', group: 'Portfolio & UK Intel', icon: Building2 },
  { id: 'uk-opportunities', label: 'UK Opportunities', group: 'Portfolio & UK Intel', icon: Globe2 },
  { id: 'collections', label: 'Collections', group: 'Portfolio & UK Intel', icon: Layers },
  { id: 'campaigns', label: 'Amazon UK Growth', group: 'Portfolio & UK Intel', icon: Store },
  { id: 'purchase-orders', label: 'Purchase Orders', group: 'Supply & Royalties', icon: ClipboardList },
  { id: 'dhl-hub', label: 'Shipping Portal', group: 'Supply & Royalties', icon: Truck },
  { id: 'inventory', label: 'Logistics & Inventory', group: 'Supply & Royalties', icon: Boxes },
  { id: 'royalties', label: 'Royalties & Payouts', group: 'Supply & Royalties', icon: PoundSterling, prominent: true },
  { id: 'cases', label: 'Support & Cases', group: 'Support', icon: HelpCircle },
  { id: 'messages', label: 'Live Team Chat', group: 'Support', icon: MessageSquare },
  { id: 'settings', label: 'Account Settings', group: 'Support', icon: Settings },
];

export function buildTalentNavItems(badges?: {
  totalTalents?: number;
  brandsDiscovered?: number;
  activeAcquisitionsCount?: number;
  brandStoresCount?: number;
  outstandingApprovals?: number;
}): UnifiedNavItem[] {
  return [
    { id: 'dashboard', label: 'Dashboard', group: 'Intelligence', icon: LayoutDashboard },
    {
      id: 'agency-team',
      label: 'Agency Team & Talent Access',
      group: 'Agency Management',
      icon: ShieldCheck,
      prominent: true,
    },
    {
      id: 'roster-directory',
      label: 'Agency Portfolio & Roster',
      group: 'Agency Management',
      icon: Users,
      prominent: true,
    },
    {
      id: 'profile',
      label: 'Talent Directory',
      group: 'Intelligence',
      icon: Users,
      prominent: true,
      badge: badges?.totalTalents,
    },
    {
      id: 'brands',
      label: 'Brands & Products',
      group: 'Intelligence',
      icon: Building2,
      badge: badges?.brandsDiscovered,
    },
    { id: 'uk-opportunities', label: 'UK Opportunities', group: 'Intelligence', icon: Globe2 },
    {
      id: 'acquisition',
      label: 'Brand Acquisition',
      group: 'Intelligence',
      icon: Handshake,
      badge: badges?.activeAcquisitionsCount,
    },
    { id: 'campaigns', label: 'Amazon Campaigns & Growth', group: 'Intelligence', icon: Megaphone },
    {
      id: 'brand-stores',
      label: 'Amazon UK Storefront Studio',
      group: 'Intelligence',
      icon: Store,
      prominent: true,
      badge: badges?.brandStoresCount,
    },
    { id: 'concepts', label: 'Product Concepts', group: 'Operations', icon: Package },
    { id: 'development', label: 'Product Development', group: 'Operations', icon: FolderKanban },
    { id: 'collections', label: 'Collections', group: 'Operations', icon: Layers },
    { id: 'assets', label: 'Creative Assets', group: 'Operations', icon: Image },
    {
      id: 'approvals',
      label: 'Revisions & Approvals',
      group: 'Operations',
      icon: CheckSquare,
      prominent: true,
      badge: badges?.outstandingApprovals,
    },
    { id: 'purchase-orders', label: 'Purchase Orders', group: 'Operations', icon: ClipboardList },
    { id: 'fulfilment', label: 'Orders & Fulfilment', group: 'Operations', icon: Truck },
    { id: 'inventory', label: 'Inventory', group: 'Operations', icon: Boxes },
    { id: 'royalties', label: 'Royalties', group: 'Operations', icon: PoundSterling },
    { id: 'financials', label: 'Financial Reports', group: 'Operations', icon: BarChart3 },
    { id: 'settings', label: 'Settings', group: 'Operations', icon: Settings },
  ];
}

const CORE_BRAND_NAV_ITEMS: UnifiedNavItem[] = [
  { id: 'overview', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard, prominent: true },
  { id: 'purchase_orders', label: 'Purchase Orders', group: 'Operations', icon: ClipboardList, prominent: true },
  /* §R55 — the brand's own Amazon (vendor 1P) orders, read from the four `vendor_*` tables. */
  { id: 'vendor_orders', label: 'Amazon Orders', group: 'Operations', icon: ClipboardList },
  { id: 'dhl_hub', label: 'Shipping Portal', group: 'Operations', icon: Truck, prominent: true },
  { id: 'logistics', label: 'Logistics Hub', group: 'Operations', icon: Truck },
  { id: 'returns', label: 'Returns', group: 'Operations', icon: RotateCcw },
  { id: 'work', label: 'Tasks & Deadlines', group: 'Operations', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', group: 'Operations', icon: Calendar },
  { id: 'catalog', label: 'Product Catalog', group: 'Catalogue', icon: Package },
  { id: 'inventory', label: 'Inventory', group: 'Catalogue', icon: Boxes },
  { id: 'commercial_readiness', label: 'Commercial Readiness', group: 'Catalogue', icon: ClipboardCheck },
  { id: 'lift_off', label: 'Lift Off', group: 'Programme', icon: Rocket },
  { id: 'onboarding', label: 'Onboarding & Legal', group: 'Compliance', icon: FileCheck2 },
  { id: 'compliance', label: 'UK Compliance', group: 'Compliance', icon: ShieldCheck },
  { id: 'contracts', label: 'Contracts', group: 'Compliance', icon: FileText },
  { id: 'analytics', label: 'Analytics', group: 'Insights & Growth', icon: BarChart3 },
  { id: 'ads_management', label: 'Advertising', group: 'Insights & Growth', icon: Megaphone },
  { id: 'market', label: 'Market Intel', group: 'Insights & Growth', icon: Globe2 },
  { id: 'reports', label: 'Reports', group: 'Insights & Growth', icon: TrendingUp },
  { id: 'documents', label: 'Documents & Account', group: 'Account', icon: FolderKanban },
  { id: 'cases', label: 'Support & Cases', group: 'Account', icon: HelpCircle },
  { id: 'team', label: 'Support & Team', group: 'Account', icon: MessageSquare },
  { id: 'settings', label: 'Settings', group: 'Account', icon: Settings },
];

const CORE_ADMIN_NAV_ITEMS: UnifiedNavItem[] = [
  { id: 'unified_control_centre', label: 'Unified Control Centre', group: 'Unified Platform', icon: Crown, superAdminOnly: true, prominent: true },
  { id: 'dhl_hub', label: 'Shipping Portal', group: 'Unified Platform', icon: Truck, prominent: true },
  { id: 'unified_onboarding', label: 'Unified Onboarding', group: 'Unified Platform', icon: GitBranch, superAdminOnly: true },
  { id: 'unified_operations', label: 'Unified POs & Payouts', group: 'Unified Platform', icon: PoundSterling, superAdminOnly: true },
  { id: 'unified_helpdesk', label: 'Unified Helpdesk', group: 'Unified Platform', icon: HelpCircle, superAdminOnly: true },
  { id: 'unified_messages', label: 'Unified Live Chat', group: 'Unified Platform', icon: MessageSquare, superAdminOnly: true },

  { id: 'overview', label: 'Overview', group: 'Core Overview', icon: LayoutDashboard },
  { id: 'control_centre', label: 'Core Control Centre', group: 'Core Overview', icon: Sliders, superAdminOnly: true },
  { id: 'work', label: 'Work Management', group: 'Core Operations', icon: CheckSquare },
  { id: 'purchase_orders_admin', label: 'Core Purchase Orders', group: 'Core Operations', icon: ClipboardList },
  { id: 'logistics', label: 'Logistics Hub', group: 'Core Operations', icon: Truck },
  { id: 'returns_tracking', label: 'Returns Tracking', group: 'Core Operations', icon: RotateCcw },
  { id: 'calendar', label: 'Calendar', group: 'Core Operations', icon: Calendar },
  { id: 'crm', label: 'Brand CRM & Support', group: 'Brands & Growth', icon: Users },
  { id: 'onboarding_pipeline', label: 'Core Onboarding', group: 'Brands & Growth', icon: GitBranch },
  { id: 'marketing_studio', label: 'Marketing Studio', group: 'Brands & Growth', icon: Megaphone, rbacViewId: 'marketing' },
  { id: 'outreach', label: 'Outreach & Lead Sourcing', group: 'Brands & Growth', icon: Target, rbacViewId: 'marketing' },
  { id: 'ads_management', label: 'Ads Manager & Spend', group: 'Brands & Growth', icon: ShoppingBag, rbacViewId: 'marketing', prominent: true },
  { id: 'brand_intelligence', label: 'Brand Intelligence', group: 'Brands & Growth', icon: Building2, superAdminOnly: true },
  { id: 'catalog', label: 'Global Catalog', group: 'Catalogue & Commerce', icon: Package },
  { id: 'fulfillment_track', label: 'Fulfillment Track', group: 'Catalogue & Commerce', icon: Boxes },
  { id: 'retail_pipeline', label: 'Retail Pipeline', group: 'Catalogue & Commerce', icon: TrendingUp },
  { id: 'billing', label: 'Billing', group: 'Finance & Legal', icon: PoundSterling },
  { id: 'contracts_admin', label: 'Contract Cycle', group: 'Finance & Legal', icon: FileText },
  { id: 'compliance', label: 'Compliance Approvals', group: 'Governance & Support', icon: ShieldCheck },
  { id: 'messages', label: 'Core Messages', group: 'Governance & Support', icon: MessageSquare },
  { id: 'helpdesk', label: 'Core Helpdesk', group: 'Governance & Support', icon: HelpCircle },
  { id: 'monitoring', label: 'Monitoring', group: 'Governance & Support', icon: Activity },
  { id: 'super_admin', label: 'Super Admin & RBAC', group: 'Administration', icon: Crown, superAdminOnly: true },
  /* §R37 (2026-12-15) — who may enter the platform: the approval `R34`/`R35` enforce at sign-in. */
  { id: 'accounts_access', label: 'Accounts & Access', group: 'Administration', icon: ShieldCheck, superAdminOnly: true },
  { id: 'audit_log', label: 'Audit Log', group: 'Administration', icon: FileCheck2, superAdminOnly: true },
  { id: 'usertour', label: 'Onboarding Tours', group: 'Administration', icon: Compass },
  { id: 'integrations', label: 'Integration Settings', group: 'Administration', icon: Settings, superAdminOnly: true },
  { id: 'founder_centre', label: 'Founder Investor Centre', group: 'Founder', icon: Award, superAdminOnly: true },
  { id: 'partnerships', label: 'Partnerships & Fundraising', group: 'Founder', icon: Handshake, superAdminOnly: true },
];

export function getNavItemsForVertical(
  vertical: OperatingVertical,
  sessionTier: SessionTier | null,
  talentBadges?: Parameters<typeof buildTalentNavItems>[0]
): UnifiedNavItem[] {
  if (vertical === 'bws') {
    if (sessionTier === 'brand') {
      return BWS_PARTNER_NAV_ITEMS;
    }
    return NAV_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      group: item.group,
      icon: item.icon,
      prominent: item.prominent,
    }));
  }
  if (vertical === 'talent_commerce') {
    if (sessionTier === 'brand') {
      return TALENT_PARTNER_NAV_ITEMS;
    }
    const items = buildTalentNavItems(talentBadges);
    if (!sessionTier || sessionTier === 'super_admin' || sessionTier === 'admin_staff') {
      return items;
    }
    return items.filter((item) => canAccessView(sessionTier, item.rbacViewId ?? item.id));
  }
  if (sessionTier === 'brand') {
    return CORE_BRAND_NAV_ITEMS;
  }
  const isSuper = sessionTier === 'super_admin';
  return CORE_ADMIN_NAV_ITEMS.filter((item) => {
    if (item.superAdminOnly) return isSuper;
    if (!sessionTier) return true;
    const checkId = item.rbacViewId ?? item.id;
    return isSuper || canAccessView(sessionTier, checkId);
  });
}

function getGroupOrder(
  vertical: OperatingVertical,
  sessionTier: SessionTier | null,
  items: UnifiedNavItem[]
): string[] {
  if (vertical === 'bws' && sessionTier !== 'brand') {
    return BWS_GROUPS;
  }
  const seen: string[] = [];
  for (const item of items) {
    if (!seen.includes(item.group)) seen.push(item.group);
  }
  return seen;
}

export const Sidebar: React.FC<{
  vertical: OperatingVertical;
  sessionTier?: SessionTier | null;
  activeSection: string;
  onSelectSection: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  sessionLabel?: string;
  workspaceSubtitle?: string;
  talentBadges?: Parameters<typeof buildTalentNavItems>[0];
  agencyBranding?: {
    shortCode: string;
    name: string;
    logoVariant: AgencyLogoVariant;
    customLogoUrl?: string;
    accentHex?: string;
    headquarters?: string;
  } | null;
  onReturnToCore?: () => void;
  onSignOut?: () => void;
}> = ({
  vertical,
  sessionTier = null,
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  sessionLabel,
  workspaceSubtitle,
  talentBadges,
  agencyBranding,
  onReturnToCore,
  onSignOut,
}) => {
  const navItems = getNavItemsForVertical(vertical, sessionTier, talentBadges).filter(
    /* §R55b — ON THE LIVE APP, ONLY VIEWS THAT WORK END TO END APPEAR (owner rule, 2026-12-15).
       The demo host keeps every view (sample data is the point there); a view returns here
       automatically the moment its stage in `brandViewStatus.ts` becomes `live`. */
    (item) => sessionTier !== 'brand' || !isLiveEnvironment() || brandViewStatusFor(item.id)?.stage === 'live'
  );
  const groups = getGroupOrder(vertical, sessionTier, navItems);
  const verticalSuffix =
    vertical === 'bws'
      ? sessionTier === 'brand'
        ? 'BWS PARTNER'
        : 'BWS'
      : vertical === 'talent_commerce'
        ? sessionTier === 'brand'
          ? 'TALENT'
          : agencyBranding?.shortCode ?? 'TALENT'
        : sessionTier === 'brand'
          ? 'PARTNERS'
          : sessionTier === 'super_admin'
            ? 'UNIFIED'
            : 'CORE';

  const defaultSectionId =
    vertical === 'talent_commerce'
      ? 'dashboard'
      : vertical === 'core' && sessionTier === 'super_admin'
        ? 'unified_control_centre'
        : 'overview';

  const defaultFooterTitle =
    vertical === 'bws'
      ? sessionTier === 'brand'
        ? 'BWS Brand Partner'
        : 'Amazon Vendor Central UK (1P)'
      : vertical === 'talent_commerce'
        ? sessionTier === 'brand'
          ? 'Talent Brand Partner'
          : agencyBranding?.name ?? 'Talent IP & Licensing Ops'
        : sessionTier === 'brand'
          ? 'Mercenta Partner Portal'
          : 'Mercenta Unified Operations';

  const defaultFooterSubtitle =
    vertical === 'bws'
      ? 'UK BWS Wholesale & WePrep Ops'
      : vertical === 'talent_commerce'
        ? `${agencyBranding?.shortCode ?? 'Agency'} Studio · Powered by Mercenta`
        : `${COMPANY_LEGAL_NAME_UPPER} · 1P UK`;

  const renderNavContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#050506] border-r border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100">
      {/* Mercenta Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 shrink-0 gap-2">
        <button
          type="button"
          onClick={() => {
            onSelectSection(defaultSectionId);
            onCloseMobile();
          }}
          className="flex items-center gap-2 text-left cursor-pointer min-w-0"
        >
          {agencyBranding ? (
            <>
              <AgencyLogo
                variant={agencyBranding.logoVariant}
                shortCode={agencyBranding.shortCode}
                agencyName={agencyBranding.name}
                customLogoUrl={agencyBranding.customLogoUrl}
                accentHex={agencyBranding.accentHex}
                size="sm"
              />
              {agencyBranding.headquarters ? (
                <CountryFlag country={agencyBranding.headquarters} size="xs" />
              ) : null}
              <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400 shrink-0">
                <span>Powered by</span>
                <BrandMark className="h-3.5 w-3.5" alt="Mercenta" />
              </span>
            </>
          ) : (
            <>
              <BrandMark className="h-7 w-7 shrink-0" alt="Mercenta Partners mark" />
              <span className="font-display font-bold text-sm tracking-tight text-black dark:text-white whitespace-nowrap truncate">
                Mercenta <span className="text-[#FF6A00]">{verticalSuffix}</span>
              </span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary Sidebar Navigation">
        {groups.map((groupName) => {
          const items = navItems.filter((item) => item.group === groupName);
          return (
            <div key={groupName}>
              <div className="px-2.5 mb-1.5 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                {groupName}
              </div>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection(item.id);
                          onCloseMobile();
                        }}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors text-left cursor-pointer ${
                          isActive
                            ? 'bg-black text-white dark:bg-white dark:text-black font-semibold'
                            : item.prominent
                              ? 'text-black dark:text-white font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-900'
                              : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900/70'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive
                                ? 'text-[#FF6A00]'
                                : item.prominent
                                  ? 'text-[#FF6A00]'
                                  : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                          {sessionTier === 'brand' ? (
                            <BrandViewStatusChip viewId={item.id} />
                          ) : null}
                        </span>
                        {typeof item.badge === 'number' && item.badge > 0 ? (
                          <span
                            className={`font-sans tabular-nums text-[11px] rounded-md px-1.5 py-0.5 shrink-0 ${
                              isActive
                                ? 'bg-[#FF6A00] text-white'
                                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800'
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : (
                          item.prominent &&
                          !isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6A00] shrink-0" aria-hidden="true" />
                          )
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Quiet Workspace Context Footer */}
      <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0 space-y-2">
        <div>
          <div className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
            {sessionLabel || defaultFooterTitle}
          </div>
          <div className="mt-0.5 truncate">{workspaceSubtitle || defaultFooterSubtitle}</div>
        </div>
        {onReturnToCore && vertical !== 'core' && (
          <button
            type="button"
            onClick={onReturnToCore}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white dark:hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Crown className="w-3 h-3 shrink-0" />
            <span>Return to Core / Unified Admin</span>
          </button>
        )}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-[#FF6A00] hover:text-black dark:hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3 text-[#FF6A00] shrink-0" />
            <span>Switch Workspace / Sign Out</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {renderNavContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[270px] max-w-[85vw] h-full z-10">
            {renderNavContent()}
          </div>
        </div>
      )}
    </>
  );
};
