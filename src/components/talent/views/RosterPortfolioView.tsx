import React, { useMemo, useState } from 'react';
import { Search, Globe, ArrowRight, Store } from 'lucide-react';
import type { TalentAgencyDto } from '@/lib/api/platformClient';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { TalentAvatar } from '@/components/talent/common/TalentAvatar';
import { useCommerce } from '@/context/TalentContext';
import { CountryFlag } from '@/components/shared/CountryFlag';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';

interface RosterPortfolioViewProps {
  activeAgency: TalentAgencyDto | null;
  allAgencies: TalentAgencyDto[];
  onSelectAgencyId?: (id: string) => void;
  onPreviewStore?: (talentId: string, brandId?: string) => void;
  onOpenTalentProfile?: (talentId: string) => void;
}

function makeInitials(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, '').trim().split(/\s+/);
  if (words.length <= 1) return (words[0] || 'T').slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[words.length - 1][0] ?? ''}`.toUpperCase();
}

export const RosterPortfolioView: React.FC<RosterPortfolioViewProps> = ({
  activeAgency,
  allAgencies,
  onSelectAgencyId,
  onPreviewStore,
  onOpenTalentProfile,
}) => {
  const { talents: contextTalents } = useCommerce();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVertical, setSelectedVertical] = useState<string>('All');
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'portfolio'>('all');

  const portraitById = useMemo(
    () => new Map(contextTalents.map((t) => [t.id, t.portraitUrl])),
    [contextTalents]
  );

  if (!activeAgency) {
    return (
      <div className="p-8 text-center text-zinc-500">
        <p>No active agency selected.</p>
      </div>
    );
  }

  const activeCount = activeAgency.talents.filter((t) => t.portalAccessStatus === 'active').length;
  const portfolioCount = activeAgency.talents.length - activeCount;

  const filteredTalents = activeAgency.talents.filter((t) => {
    const matchesStatus =
      statusTab === 'all' ||
      (statusTab === 'active' && t.portalAccessStatus === 'active') ||
      (statusTab === 'portfolio' && t.portalAccessStatus !== 'active');
    const matchesVertical =
      selectedVertical === 'All' || t.vertical.toLowerCase() === selectedVertical.toLowerCase();
    const matchesQuery =
      !searchQuery ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.roleSummary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.primaryMarket.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.ukOpportunitySummary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.brandNames?.some((b) => b.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesVertical && matchesQuery;
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="flex items-start gap-4">
          <AgencyLogo
            variant={activeAgency.logoVariant}
            shortCode={activeAgency.shortCode}
            agencyName={activeAgency.name}
            customLogoUrl={activeAgency.customLogoUrl}
            accentHex={activeAgency.accentHex}
            size="lg"
          />
          <div>
            <div className="flex items-center gap-2">
              <CountryFlag country={activeAgency.headquarters} size="xs" />
              <span className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                {activeAgency.shortCode} · {activeAgency.region} Portfolio Roster
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-sans bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                {activeAgency.onboardingStatus.toUpperCase()}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white mt-1">
              {activeAgency.name} Managed Talent &amp; IP Directory
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
              Complete verified portfolio of managed creators, athletes, actors, and musicians represented by {activeAgency.name} ({activeAgency.headquarters}) — featuring {activeCount} active Talent Commerce storefront{activeCount === 1 ? '' : 's'} and {portfolioCount} verified portfolio roster profiles.
            </p>
          </div>
        </div>

        {allAgencies.length > 1 && onSelectAgencyId && (
          <div className="flex items-center gap-2 self-start md:self-center">
            <span className="text-xs text-zinc-500 font-sans">Switch Agency:</span>
            <select
              value={activeAgency.id}
              onChange={(e) => onSelectAgencyId(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-white font-medium"
            >
              {allAgencies.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.shortCode} — {ag.name} ({ag.talents.length} talents)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Specialties & Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <span className="text-xs font-sans text-zinc-400 uppercase">Total Portfolio Roster</span>
          <p className="text-2xl font-bold tabular-nums text-zinc-900 dark:text-white mt-1">
            {activeAgency.talents.length} Verified Talents
          </p>
          <span className="text-[11px] text-emerald-500 font-medium">
            {activeCount} Active Merchandising · {portfolioCount} Roster Directory
          </span>
        </div>
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <span className="text-xs font-sans text-zinc-400 uppercase">Headquarters &amp; Region</span>
          <p className="text-lg font-bold text-zinc-900 dark:text-white mt-1 flex items-center gap-2 truncate">
            <CountryFlag country={activeAgency.headquarters} size="sm" />
            <span className="truncate">{activeAgency.headquarters}</span>
          </p>
          <span className="text-[11px] text-zinc-500 font-sans">{activeAgency.region}</span>
        </div>
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <span className="text-xs font-sans text-zinc-400 uppercase">Authorized Signatory</span>
          <p className="text-sm font-semibold text-zinc-900 dark:text-white mt-1 truncate">
            {activeAgency.authorizedSignatory}
          </p>
          <span className="text-[11px] text-[#FF6A00] font-sans">{activeAgency.leadContactEmail}</span>
        </div>
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
          <span className="text-xs font-sans text-zinc-400 uppercase">Key Specialties</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {activeAgency.specialties.map((spec, i) => (
              <span key={i} className="px-2 py-0.5 rounded-md text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                {spec}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[280px]">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder={`Search all ${activeAgency.talents.length} ${activeAgency.shortCode} talents, brand names, or UK opportunities...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: `All (${activeAgency.talents.length})` },
                { id: 'active', label: `Active Merchandising (${activeCount})` },
                { id: 'portfolio', label: `Portfolio Roster (${portfolioCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  statusTab === tab.id
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-black'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-900">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['All', 'Digital Creators', 'Music', 'Film & TV', 'Sports', 'Podcasts & Media'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSelectedVertical(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  selectedVertical === v
                    ? 'bg-[#FF6A00] text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-sans tabular-nums text-zinc-500">
            Showing {filteredTalents.length} of {activeAgency.talents.length} verified talents
          </span>
        </div>
      </div>

      {/* Talent Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTalents.map((t) => {
          const isActive = t.portalAccessStatus === 'active';
          const resolvedPortrait = t.portraitUrl || portraitById.get(t.id);
          return (
            <div
              key={t.id}
              className={`bg-white dark:bg-[#0B0B0D] border rounded-xl p-6 flex flex-col justify-between space-y-4 transition-all shadow-sm ${
                isActive
                  ? 'border-emerald-500/40 dark:border-emerald-700/60 hover:border-[#FF6A00]'
                  : 'border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00]/50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <TalentAvatar
                      talent={{
                        id: t.id,
                        name: t.name,
                        portraitUrl: resolvedPortrait,
                        monogramInitials: makeInitials(t.name),
                        monogramAccent: isActive ? '#FF6A00' : '#18181B',
                      }}
                      size="md"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-sans text-[#FF6A00] uppercase font-semibold flex items-center gap-1.5 truncate">
                        <CountryFlag country={t.primaryMarket} size="xs" />
                        <span className="truncate">{t.vertical} · {t.primaryMarket}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenTalentProfile?.(t.id)}
                        className="text-left text-base font-bold text-zinc-900 dark:text-white mt-0.5 hover:text-[#FF6A00] transition-colors cursor-pointer truncate block max-w-full"
                      >
                        {t.name}
                      </button>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-sans uppercase shrink-0 font-semibold ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                    }`}
                  >
                    {isActive ? 'Amazon UK Live' : 'Portfolio Roster'}
                  </span>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                  {t.roleSummary}
                </p>

                <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-900">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-zinc-400 font-sans shrink-0">Brand Names:</span>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {t.brandNames?.map((b, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-medium">
                          <UnifiedBrandLogo brandName={b} size="xs" className="!w-4 !h-4 !text-[7px]" />
                          <span>{b}</span>
                        </span>
                      )) ?? <span className="text-zinc-500">None</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="text-zinc-400 font-sans shrink-0">Owned ASINs:</span>
                    <span className="text-zinc-700 dark:text-zinc-300 font-sans tabular-nums truncate">
                      {t.ownedAsins?.length ? t.ownedAsins.join(', ') : 'None Linked'}
                    </span>
                  </div>
                </div>

                <div className="bg-zinc-50 dark:bg-zinc-900/60 rounded-lg p-3 border border-zinc-200 dark:border-zinc-800 space-y-1">
                  <span className="text-[10px] font-sans uppercase text-[#FF6A00] font-semibold flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    <span>UK Opportunity Analysis</span>
                  </span>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {t.ukOpportunitySummary}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                <button
                  type="button"
                  onClick={() => onOpenTalentProfile?.(t.id)}
                  className="inline-flex items-center gap-1 font-sans text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  <span>Inspect Profile</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                {isActive ? (
                  <button
                    type="button"
                    onClick={() => onPreviewStore?.(t.id, t.primaryBrandId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-[#FF6A00] text-white cursor-pointer hover:bg-[#e05d00] transition-colors"
                  >
                    <Store className="w-3 h-3" />
                    <span>Direct Store Preview →</span>
                  </button>
                ) : (
                  <span className="text-zinc-400 font-sans">{t.ukOpportunityType}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
