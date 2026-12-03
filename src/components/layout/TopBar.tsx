import React from 'react';
import { ArrowLeftRight, ArrowRight, Crown, Menu, Moon, Sun } from 'lucide-react';
import type { OperatingVertical } from '@/data/verticalData';
import type { SessionTier } from '@/lib/auth/rbac';
import type { AgencyLogoVariant } from '@/lib/api/platformClient';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { CountryFlag } from '@/components/shared/CountryFlag';
import { PoweredByMercenta } from '@/components/shared/PoweredByMercenta';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';
import { getNavItemsForVertical } from './Sidebar';

export const TopBar: React.FC<{
  vertical: OperatingVertical;
  sessionTier?: SessionTier | null;
  activeSection: string;
  selectedCountryName?: string;
  selectedBrandName?: string;
  contextSuffixLabel?: string | null;
  agencyBranding?: {
    shortCode: string;
    name: string;
    logoVariant: AgencyLogoVariant;
    customLogoUrl?: string;
    accentHex?: string;
    headquarters?: string;
  } | null;
  brandBranding?: {
    id: string;
    name: string;
    country?: string;
  } | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onNavigate: (section: string) => void;
  primaryCtaLabel?: string;
  primaryCtaTarget?: string;
  onPrimaryCta?: () => void;
  secondaryCtaLabel?: string;
  secondaryCtaTarget?: string;
  onReturnToCore?: () => void;
  onSignOut?: () => void;
}> = ({
  vertical,
  sessionTier = null,
  activeSection,
  selectedCountryName,
  selectedBrandName,
  contextSuffixLabel,
  agencyBranding = null,
  brandBranding = null,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onNavigate,
  primaryCtaLabel,
  primaryCtaTarget,
  onPrimaryCta,
  secondaryCtaLabel,
  secondaryCtaTarget,
  onReturnToCore,
  onSignOut,
}) => {
  const navItems = getNavItemsForVertical(vertical, sessionTier);
  const currentItem = navItems.find((i) => i.id === activeSection) || navItems[0];

  const bwsContextSuffix =
    activeSection === 'country-discovery' && selectedCountryName
      ? selectedCountryName
      : (activeSection === 'brand-intelligence' ||
          activeSection === 'uk-distribution' ||
          activeSection === 'amazon-uk' ||
          activeSection === 'pitch-targets' ||
          activeSection === 'opportunity-assessment') &&
        selectedBrandName
      ? selectedBrandName
      : null;

  const contextSuffix = contextSuffixLabel ?? (vertical === 'bws' ? bwsContextSuffix : null);

  const isBrand = sessionTier === 'brand';

  const resolvedSecondaryLabel =
    secondaryCtaLabel ??
    (vertical === 'bws' ? (isBrand ? 'Support & Cases' : 'Partner Portal') : undefined);
  const resolvedSecondaryTarget =
    secondaryCtaTarget ??
    (vertical === 'bws' ? (isBrand ? 'cases' : 'partner-portal') : undefined);

  const resolvedPrimaryLabel =
    primaryCtaLabel ??
    (vertical === 'bws'
      ? isBrand
        ? 'Purchase Orders'
        : 'Country Discovery'
      : vertical === 'talent_commerce'
        ? isBrand
          ? 'Creative Approvals'
          : 'Add Talent & Discover'
        : isBrand
          ? 'Purchase Orders'
          : sessionTier === 'super_admin'
            ? 'Unified Control Centre'
            : 'Work Management');

  const resolvedPrimaryTarget =
    primaryCtaTarget ??
    (vertical === 'bws'
      ? isBrand
        ? 'purchase-orders'
        : 'country-discovery'
      : vertical === 'talent_commerce'
        ? isBrand
          ? 'approvals'
          : 'profile'
        : isBrand
          ? 'purchase_orders'
          : sessionTier === 'super_admin'
            ? 'unified_control_centre'
            : 'work');

  return (
    <header className="h-14 sticky top-0 z-30 bg-white/95 dark:bg-[#050506]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800 px-4 lg:px-8 flex items-center justify-between gap-4">
      {/* Zone 1: Mobile trigger + Agency Co-Branding Lockup + Breadcrumb trail */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:text-black dark:hover:text-white cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {agencyBranding && (
          <div className="hidden xl:flex items-center gap-2 pr-3 border-r border-zinc-200 dark:border-zinc-800 shrink-0">
            <AgencyLogo
              variant={agencyBranding.logoVariant}
              shortCode={agencyBranding.shortCode}
              agencyName={agencyBranding.name}
              customLogoUrl={agencyBranding.customLogoUrl}
              accentHex={agencyBranding.accentHex}
              size="sm"
            />
            {agencyBranding.headquarters ? (
              <CountryFlag country={agencyBranding.headquarters} size="sm" />
            ) : null}
            <PoweredByMercenta compact />
          </div>
        )}

        {!agencyBranding && brandBranding && (
          <div className="hidden md:flex items-center gap-2 pr-3 border-r border-zinc-200 dark:border-zinc-800 shrink-0">
            <UnifiedBrandLogo
              brandId={brandBranding.id}
              brandName={brandBranding.name}
              size="sm"
            />
            {brandBranding.country ? (
              <CountryFlag country={brandBranding.country} size="sm" />
            ) : null}
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 min-w-0">
          <span className="font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap hidden sm:inline">
            {currentItem?.group ?? 'Workspace'}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-black dark:text-white truncate">
            {currentItem?.label ?? activeSection}
          </span>
          {contextSuffix && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-[#FF6A00] font-medium truncate">{contextSuffix}</span>
            </>
          )}
        </div>
      </div>

      {/* Zone 2 & 3: Powered by Mercenta (when compact) + Return to Core + Switch Workspace + Theme Switcher + Primary Shortcut */}
      <div className="flex items-center gap-2.5 shrink-0">
        {agencyBranding && (
          <PoweredByMercenta compact className="hidden md:inline-flex xl:hidden" />
        )}

        {onReturnToCore && vertical !== 'core' && (
          <button
            type="button"
            onClick={onReturnToCore}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Core / Unified Admin</span>
            <span className="sm:hidden">Core</span>
          </button>
        )}

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-[#FF6A00] hover:text-black dark:hover:text-white bg-white dark:bg-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Sign out of this isolated workspace and return to workspace selector"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#FF6A00]" />
            <span className="hidden sm:inline">Switch Workspace</span>
            <span className="sm:hidden">Switch</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 bg-zinc-50 dark:bg-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#FF6A00]" />
              <span className="hidden md:inline">Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-black" />
              <span className="hidden md:inline">Dark Mode</span>
            </>
          )}
        </button>

        {resolvedSecondaryLabel &&
          resolvedSecondaryTarget &&
          activeSection !== resolvedSecondaryTarget && (
            <button
              type="button"
              onClick={() => onNavigate(resolvedSecondaryTarget)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-black dark:text-white hover:border-[#FF6A00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{resolvedSecondaryLabel}</span>
            </button>
          )}

        {(onPrimaryCta || activeSection !== resolvedPrimaryTarget) && (
          <button
            type="button"
            onClick={() => {
              if (onPrimaryCta) {
                onPrimaryCta();
              } else {
                onNavigate(resolvedPrimaryTarget);
              }
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FF6A00] hover:bg-[#E55F00] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{resolvedPrimaryLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
};
