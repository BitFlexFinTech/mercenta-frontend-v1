import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert, Store } from 'lucide-react';
import {
  fetchAmazonStores,
  updateAmazonStore,
  type AmazonUkStoreDto,
  type TalentAgencyDto,
} from '@/lib/api/platformClient';
import { AmazonUkStoreReplica } from '@/components/shared/AmazonUkStoreReplica';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';
import { CountryFlag } from '@/components/shared/CountryFlag';

interface BrandStoreViewProps {
  activeAgency?: TalentAgencyDto | null;
  allAgencies?: TalentAgencyDto[];
  initialBrandId?: string | null;
}

export const BrandStoreView: React.FC<BrandStoreViewProps> = ({
  activeAgency = null,
  allAgencies = [],
  initialBrandId = null,
}) => {
  const [stores, setStores] = useState<AmazonUkStoreDto[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAmazonStores();
      setStores(res.stores);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Amazon UK stores');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  const agencyStores = useMemo(() => {
    if (!activeAgency) return stores;
    const scoped = stores.filter((s) => s.agencyId === activeAgency.id);
    return scoped.length > 0 ? scoped : stores;
  }, [stores, activeAgency]);

  useEffect(() => {
    if (initialBrandId && agencyStores.some((s) => s.brandId === initialBrandId)) {
      setSelectedBrandId(initialBrandId);
      return;
    }
    if (agencyStores.length > 0 && !agencyStores.some((s) => s.brandId === selectedBrandId)) {
      setSelectedBrandId(agencyStores[0].brandId);
    }
  }, [agencyStores, initialBrandId, selectedBrandId]);

  const activeStore = useMemo(
    () => agencyStores.find((s) => s.brandId === selectedBrandId) ?? agencyStores[0] ?? null,
    [agencyStores, selectedBrandId]
  );

  const storeAgency = useMemo(() => {
    if (!activeStore) return activeAgency ?? undefined;
    return (
      allAgencies.find((a) => a.id === activeStore.agencyId) ??
      (activeAgency?.id === activeStore.agencyId ? activeAgency : undefined)
    );
  }, [activeStore, activeAgency, allAgencies]);

  const handleSaveEdits = async (patch: {
    heroTitle?: string;
    heroSubtitle?: string;
    brandStoryQuote?: string;
    approvalStatus?: AmazonUkStoreDto['approvalStatus'];
  }) => {
    if (!activeStore) return;
    setError(null);
    const res = await updateAmazonStore(activeStore.brandId, patch);
    setStores((prev) =>
      prev.map((s) => (s.brandId === activeStore.brandId ? res.store : s))
    );
    setNotice(`Saved Amazon UK Storefront & A+ updates for ${activeStore.storeName}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1">
            {activeAgency ? `${activeAgency.shortCode} × Amazon.co.uk` : 'Amazon.co.uk'} · Live Brand Store &amp; A+ Content Replica Studio
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Amazon UK Brand Storefront Studio ({agencyStores.length})
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Design each talent&apos;s Amazon.co.uk Storefront, A+ Modules, Interactive Hotspots, and Brand Story—changes appear immediately inside the Talent Dashboard preview.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeStore && (
            <button
              type="button"
              onClick={() =>
                void handleSaveEdits({
                  approvalStatus:
                    activeStore.approvalStatus === 'Pending Talent Review'
                      ? 'Live on Amazon UK'
                      : 'Pending Talent Review',
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#FF6A00] hover:bg-[#E55F00] text-white cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" />
              <span>
                {activeStore.approvalStatus === 'Pending Talent Review'
                  ? 'Mark Live on Amazon UK'
                  : 'Send Storefront to Talent Review'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadStores()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-zinc-900 dark:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="border border-emerald-300 dark:border-emerald-800 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="border border-red-300 dark:border-red-800 rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-900 dark:text-red-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Store Selector Bar */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
        {agencyStores.map((st) => {
          const isSelected = activeStore?.brandId === st.brandId;
          return (
            <button
              key={st.brandId}
              type="button"
              onClick={() => setSelectedBrandId(st.brandId)}
              className={`px-3 py-2 text-xs border rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-black border-zinc-900 dark:border-white font-semibold'
                  : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00]'
              }`}
            >
              <UnifiedBrandLogo brandId={st.brandId} brandName={st.storeName} size="xs" />
              <span>{st.talentName}</span>
              <span className="opacity-65 text-[10px]">· {st.storeName}</span>
            </button>
          );
        })}
        {storeAgency && (
          <div className="ml-auto hidden sm:flex items-center gap-2">
            <CountryFlag country={storeAgency.headquarters} size="xs" />
            <AgencyLogo
              variant={storeAgency.logoVariant}
              shortCode={storeAgency.shortCode}
              agencyName={storeAgency.name}
              customLogoUrl={storeAgency.customLogoUrl}
              accentHex={storeAgency.accentHex}
              size="sm"
            />
          </div>
        )}
      </div>

      {activeStore ? (
        <AmazonUkStoreReplica
          store={activeStore}
          agency={storeAgency}
          canEdit
          onSaveEdits={handleSaveEdits}
        />
      ) : (
        <div className="bg-white dark:bg-[#0B0B0D] border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl p-10 text-center text-xs text-zinc-500">
          No Amazon.co.uk storefront synced for this filter yet.
        </div>
      )}
    </div>
  );
};
