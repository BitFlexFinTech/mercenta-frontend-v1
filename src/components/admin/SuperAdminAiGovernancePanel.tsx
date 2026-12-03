import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import { NoticeBanner, SectionCard } from '@/next/components/ConsoleCharts';
import { InlineStatus, LoadingRows } from '@/next/components/ConsolePrimitives';
import { useAppearance } from '@/context/AppearanceContext';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { UnifiedBrandLogo } from '@/components/shared/UnifiedBrandLogo';
import { CountryFlag } from '@/components/shared/CountryFlag';
import { PoweredByMercenta } from '@/components/shared/PoweredByMercenta';
import {
  fetchSuperAdminAiKeys,
  testSuperAdminAiKey,
  updateSuperAdminAiKey,
  type AiFeatureId,
  type AiFeaturePublicDto,
  type LogoShapeMode,
  type OpenRouterModelOptionDto,
} from '@/lib/api/platformClient';

export function SuperAdminAiGovernancePanel({
  canMutate = true,
  isSuperAdmin = true,
}: {
  canMutate?: boolean;
  isSuperAdmin?: boolean;
}) {
  const { logoShape, setLogoShape, savingLogoShape: savingShape } = useAppearance();
  const [shapeNotice, setShapeNotice] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [maxPaidModel, setMaxPaidModel] = useState('deepseek/deepseek-v4.1-flash');
  const [rateLimitNote, setRateLimitNote] = useState('');
  const [hasMasterFallback, setHasMasterFallback] = useState(false);
  const [modelOptions, setModelOptions] = useState<OpenRouterModelOptionDto[]>([]);
  const [features, setFeatures] = useState<AiFeaturePublicDto[]>([]);

  const [draftKeys, setDraftKeys] = useState<Record<string, string>>({});
  const [busyFeatureId, setBusyFeatureId] = useState<string | null>(null);

  const loadAiKeys = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSuperAdminAiKeys();
      setMaxPaidModel(res.maxPaidModel);
      setRateLimitNote(res.rateLimitNote);
      setHasMasterFallback(res.hasServerMasterFallback);
      setModelOptions(res.modelOptions);
      setFeatures(res.features);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load OpenRouter AI feature settings.');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    void loadAiKeys();
  }, [loadAiKeys]);

  const handleShapeToggle = async (next: LogoShapeMode) => {
    if (!canMutate || savingShape || next === logoShape) return;
    setShapeNotice(null);
    await setLogoShape(next);
    setShapeNotice(
      next === 'circle'
        ? 'Global logo shape updated to Circle across all agencies, brands, and workspaces.'
        : 'Global logo shape updated to Curved Rectangle across all agencies, brands, and workspaces.'
    );
  };

  const handleSaveFeature = async (
    featureId: AiFeatureId,
    patch: { apiKey?: string; clearKey?: boolean; selectedModel?: string; allowMasterFallback?: boolean }
  ) => {
    if (!canMutate || busyFeatureId) return;
    setBusyFeatureId(featureId);
    setError(null);
    setNotice(null);
    try {
      const res = await updateSuperAdminAiKey(featureId, patch);
      setFeatures(res.features);
      if (patch.apiKey || patch.clearKey) {
        setDraftKeys((prev) => ({ ...prev, [featureId]: '' }));
      }
      setNotice(`Saved OpenRouter settings for ${res.feature.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save AI configuration.');
    } finally {
      setBusyFeatureId(null);
    }
  };

  const handleTestFeatureKey = async (feature: AiFeaturePublicDto) => {
    if (!canMutate || busyFeatureId) return;
    setBusyFeatureId(feature.featureId);
    setError(null);
    setNotice(null);
    try {
      const draftKey = (draftKeys[feature.featureId] ?? '').trim();
      const res = await testSuperAdminAiKey(feature.featureId, draftKey || undefined);
      if (res.feature) {
        setFeatures((prev) =>
          prev.map((f) => (f.featureId === feature.featureId ? res.feature! : f))
        );
      } else {
        await loadAiKeys();
      }
      if (res.ok) {
        setNotice(`${feature.name}: ${res.verification?.message ?? 'Key verified with OpenRouter.'}`);
      } else {
        setError(res.error ?? `${feature.name}: Key verification failed.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OpenRouter key test failed.');
    } finally {
      setBusyFeatureId(null);
    }
  };

  const configuredCount = features.filter((f) => f.hasKey).length;
  const freeTierSelectedCount = features.filter((f) => f.selectedModel.includes(':free') || f.selectedModel === 'openrouter/free').length;

  return (
    <div className="space-y-6">
      {/* ── GLOBAL APPEARANCE & LOGO GEOMETRY CONTROL ───────────────────────── */}
      <SectionCard
        title="Global Appearance & Logo Shape"
        description="Control whether agency crests and brand logos across Core Wholesale, BWS, and Talent Commerce render as curved rectangles or circles. Card surfaces remain softly curved globally."
        actions={
          <InlineStatus
            label={logoShape === 'circle' ? 'Active: Circle Logos' : 'Active: Curved Rectangle Logos'}
            tone="accent"
          />
        }
      >
        <div className="space-y-4">
          {shapeNotice && <NoticeBanner tone="success" message={shapeNotice} />}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              disabled={!canMutate || savingShape}
              onClick={() => void handleShapeToggle('rounded')}
              className={`rounded-xl border p-4 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                logoShape === 'rounded'
                  ? 'border-[#FF6A00] bg-orange-50/40'
                  : 'border-zinc-200 bg-white hover:border-zinc-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm text-zinc-950">
                  <Square className="w-4 h-4 text-[#FF6A00]" />
                  <span>Curved Rectangle Logos (Default)</span>
                </div>
                {logoShape === 'rounded' && (
                  <CheckCircle2 className="w-4 h-4 text-[#FF6A00] shrink-0" />
                )}
              </div>
              <p className="text-xs text-zinc-600 mt-1">
                Soft rounded-lg corners on agency crests, brand logos, and storefront marks.
              </p>
            </button>

            <button
              type="button"
              disabled={!canMutate || savingShape}
              onClick={() => void handleShapeToggle('circle')}
              className={`rounded-xl border p-4 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                logoShape === 'circle'
                  ? 'border-[#FF6A00] bg-orange-50/40'
                  : 'border-zinc-200 bg-white hover:border-zinc-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm text-zinc-950">
                  <Circle className="w-4 h-4 text-[#FF6A00]" />
                  <span>Circle Logos</span>
                </div>
                {logoShape === 'circle' && (
                  <CheckCircle2 className="w-4 h-4 text-[#FF6A00] shrink-0" />
                )}
              </div>
              <p className="text-xs text-zinc-600 mt-1">
                Circular badge geometry (`rounded-full`) applied uniformly across all agency and brand logos.
              </p>
            </button>
          </div>

          {/* Live cross-workspace preview strip */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Live Cross-Workspace Preview:
              </span>
              <div className="inline-flex items-center gap-1.5">
                <AgencyLogo variant="caa" shortCode="CAA" agencyName="Creative Artists Agency" size="sm" />
                <CountryFlag country="United States" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1.5">
                <UnifiedBrandLogo brandId="astonish" brandName="Astonish" size="sm" />
                <span className="text-xs font-medium text-zinc-800">Astonish</span>
                <CountryFlag country="United Kingdom" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1.5">
                <UnifiedBrandLogo brandId="the-glenallachie" brandName="The GlenAllachie" size="sm" />
                <span className="text-xs font-medium text-zinc-800">The GlenAllachie</span>
                <CountryFlag country="Scotland" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1.5">
                <UnifiedBrandLogo brandId="brd-speed-store" brandName="Speed Commerce" size="sm" />
                <span className="text-xs font-medium text-zinc-800">IShowSpeed</span>
                <CountryFlag country="United States" size="xs" />
              </div>
            </div>
            <PoweredByMercenta compact />
          </div>
        </div>
      </SectionCard>

      {/* ── PER-FEATURE OPENROUTER AI SERVICES & API KEYS ──────────────────── */}
      <SectionCard
        title="AI Features Breakdown & Per-Feature OpenRouter API Keys"
        description={`Every AI-powered workflow in Mercenta can use its own OpenRouter API key and cost-capped model (maximum paid model: ${maxPaidModel}, with $0.00 free-tier options highlighted).`}
        actions={
          <button
            type="button"
            onClick={() => void loadAiKeys()}
            className="rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Keys</span>
          </button>
        }
      >
        {!isSuperAdmin ? (
          <NoticeBanner
            tone="warning"
            title="Super Admin only"
            message="Dedicated OpenRouter API keys can only be viewed or rotated by a Super Admin."
          />
        ) : loading ? (
          <LoadingRows rows={6} label="Loading OpenRouter AI feature catalog…" />
        ) : (
          <div className="space-y-5">
            {error && <NoticeBanner tone="danger" message={error} />}
            {notice && <NoticeBanner tone="success" message={notice} />}

            <NoticeBanner
              tone="info"
              title={`Model Policy Ceiling: ${maxPaidModel}`}
              message={
                <div className="space-y-1">
                  <p>{rateLimitNote}</p>
                  <p className="text-zinc-600">
                    Keys entered below are stored strictly server-side per feature and masked immediately. Master server fallback env:{' '}
                    <strong>{hasMasterFallback ? 'Configured' : 'Not set'}</strong> ·{' '}
                    <strong>{configuredCount}/{features.length}</strong> features have dedicated keys ·{' '}
                    <strong>{freeTierSelectedCount}/{features.length}</strong> set to $0.00 free tier.
                  </p>
                </div>
              }
            />

            <div className="space-y-4">
              {features.map((feature, index) => {
                const isBusy = busyFeatureId === feature.featureId;
                const draftKey = draftKeys[feature.featureId] ?? '';
                const isFreeSelected =
                  feature.selectedModel.includes(':free') ||
                  feature.selectedModel === 'openrouter/free';

                return (
                  <div
                    key={feature.featureId}
                    className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-zinc-950 text-white text-[11px] font-semibold">
                            {index + 1}
                          </span>
                          <h3 className="text-sm font-semibold text-zinc-950 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#FF6A00]" />
                            <span>{feature.name}</span>
                          </h3>
                          <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                            {feature.workspaceScope}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600">
                          <strong>Where it runs:</strong> {feature.whereItRuns}
                        </p>
                        <p className="text-xs text-zinc-700 leading-relaxed">
                          {feature.rationale}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {feature.hasKey ? (
                          <span className="rounded-md inline-flex items-center gap-1 border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Key Saved ({feature.apiKeyMasked})</span>
                          </span>
                        ) : (
                          <span className="rounded-md inline-flex items-center gap-1 border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-600">
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>No Dedicated Key</span>
                          </span>
                        )}
                        <span
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold border ${
                            isFreeSelected
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {isFreeSelected ? '$0.00 Free Tier' : 'Paid Flash / Low-Cost'}
                        </span>
                      </div>
                    </div>

                    {/* Recommendation Chips */}
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-zinc-600">
                          Recommended Ceiling:{' '}
                          <strong className="text-zinc-950">{feature.recommendedPaidModel}</strong>
                        </span>
                        <span className="text-zinc-300">|</span>
                        <span className="text-zinc-600">
                          Free Alternative ($0.00):{' '}
                          <strong className="text-emerald-700">{feature.recommendedFreeModel}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!canMutate || isBusy || feature.selectedModel === feature.recommendedFreeModel}
                        onClick={() =>
                          void handleSaveFeature(feature.featureId, {
                            selectedModel: feature.recommendedFreeModel,
                          })
                        }
                        className="rounded-md px-2.5 py-1 border border-emerald-300 bg-white text-[11px] font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
                      >
                        Use Free Model
                      </button>
                    </div>

                    {/* Controls Grid: Model Selector + Dedicated OpenRouter API Key Box */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                      <div className="lg:col-span-5">
                        <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                          Active OpenRouter Model (Capped at {maxPaidModel})
                        </label>
                        <select
                          value={feature.selectedModel}
                          disabled={!canMutate || isBusy}
                          onChange={(e) =>
                            void handleSaveFeature(feature.featureId, {
                              selectedModel: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 font-medium focus:outline-none focus:border-[#FF6A00]"
                        >
                          {modelOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label} ({opt.pricingSummary})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="lg:col-span-7">
                        <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                          OpenRouter API Key for {feature.name}
                        </label>
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <input
                            type="password"
                            autoComplete="off"
                            disabled={!canMutate || isBusy}
                            value={draftKey}
                            onChange={(e) =>
                              setDraftKeys((prev) => ({
                                ...prev,
                                [feature.featureId]: e.target.value,
                              }))
                            }
                            placeholder={
                              feature.hasKey
                                ? `Saved: ${feature.apiKeyMasked} (enter new key to replace)`
                                : 'sk-or-v1-...'
                            }
                            className="flex-1 min-w-[200px] rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-[#FF6A00]"
                          />
                          <button
                            type="button"
                            disabled={!canMutate || isBusy || !draftKey.trim()}
                            onClick={() =>
                              void handleSaveFeature(feature.featureId, { apiKey: draftKey.trim() })
                            }
                            className="rounded-lg px-3.5 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold disabled:opacity-40 whitespace-nowrap cursor-pointer"
                          >
                            Save Key
                          </button>
                          <button
                            type="button"
                            disabled={!canMutate || isBusy || (!draftKey.trim() && !feature.hasKey)}
                            onClick={() => void handleTestFeatureKey(feature)}
                            className="rounded-lg px-3 py-2 border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-900 text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
                          >
                            Verify Key
                          </button>
                          {feature.hasKey && (
                            <button
                              type="button"
                              disabled={!canMutate || isBusy}
                              onClick={() =>
                                void handleSaveFeature(feature.featureId, { clearKey: true })
                              }
                              title="Remove saved API key"
                              className="rounded-lg p-2 border border-zinc-300 bg-white hover:bg-red-50 hover:border-red-300 text-zinc-600 hover:text-red-700 disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer row: Fallback toggle & Verification message */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-zinc-600">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          disabled={!canMutate || isBusy}
                          checked={feature.allowMasterFallback}
                          onChange={(e) =>
                            void handleSaveFeature(feature.featureId, {
                              allowMasterFallback: e.target.checked,
                            })
                          }
                          className="rounded border-zinc-300 text-[#FF6A00] focus:ring-[#FF6A00]"
                        />
                        <span>Allow fallback to server OPENROUTER_MASTER_API_KEY if dedicated key is unset</span>
                      </label>

                      {feature.lastVerificationMessage && (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            feature.lastVerificationOk ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {feature.lastVerificationOk ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{feature.lastVerificationMessage}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
