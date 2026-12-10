import { useState } from 'react';
import type {
  IntegrationCategory,
  IntegrationDefinition,
  IntegrationId,
  IntegrationMode,
  IntegrationState,
} from '@/integrations/types';
import {
  EmptyStateBlock,
  InlineStatus,
  MetricStrip,
  PageHeader,
  SlideOverDrawer,
  type SemanticTone,
} from '@/next/components/ConsolePrimitives';
import { NoticeBanner, SectionCard } from '@/next/components/ConsoleCharts';
/* §Stage 9 (2026-12-09) — the Xero one-click sign-in: `buildAuthorizationUrl` already requests
   `offline_access`, and `exchangeCodeForTokens` attaches the PLATFORM SESSION bearer, which
   `xero-token` verifies itself before it calls Xero or writes anything. */
import { buildAuthorizationUrl, exchangeCodeForTokens } from '@/services/xero/tokenManager';
import { useApp } from '@/context/GlobalStateContext';

export type IntegrationsFilter = 'all' | IntegrationMode | 'attention';

export interface IntegrationCardItem {
  id: IntegrationId;
  def: IntegrationDefinition;
  state: IntegrationState;
  mode: IntegrationMode;
  modeLabel: string;
  categoryLabel: string;
  serverSecretPresent: boolean;
  serverSecretName: string | null;
  simMockLabel: string | null;
}

export interface IntegrationCategoryGroup {
  category: IntegrationCategory;
  categoryLabel: string;
  description: string;
  items: IntegrationCardItem[];
}

export interface AdminIntegrationsViewProps {
  activeTab: 'providers' | 'spapi_dpp';
  onTabChange: (tab: 'providers' | 'spapi_dpp') => void;
  spapiGovernanceNode: React.ReactNode;
  totalProviders: number;
  shownCount: number;
  filter: IntegrationsFilter;
  onFilterChange: (next: IntegrationsFilter) => void;
  query: string;
  onQueryChange: (next: string) => void;
  summaryCounts: Record<IntegrationsFilter, number>;
  attentionNames: string[];
  groups: IntegrationCategoryGroup[];
  onResetFilters: () => void;
  onRunHealthCheck: (id: IntegrationId) => Promise<void>;
  onEnableSimulation: (id: IntegrationId) => void;
  onDisableIntegration: (id: IntegrationId) => void;
  onDisconnect: (id: IntegrationId) => void;
  /* §Stage Integrations-3 (2026-12-07) — rotation. Re-encrypts a stored credential
     (one card, or every card) and bumps the recorded key version. */
  onRotate: (id: IntegrationId) => void;
  onRotateAll: () => void;
  rotating: string | null;
  rotationNotice: string | null;
  wizardItem: IntegrationCardItem | null;
  onOpenWizard: (id: IntegrationId | null) => void;
  onSimulateConnect: (id: IntegrationId, provider?: string) => void;
  onTestApiKey: (
    id: IntegrationId,
    provider: string,
    fields: Record<string, string>
  ) => Promise<{ ok: boolean; error?: string }>;
  onCompleteOAuthExchange: (
    id: IntegrationId,
    provider: string,
    code: string,
    clientId: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const TILE_LABELS: { id: IntegrationsFilter; label: string; hint: string }[] = [
  { id: 'all', label: 'All providers', hint: 'Every registered provider' },
  { id: 'live', label: 'Live', hint: 'Verified non-sandbox' },
  { id: 'simulation', label: 'Simulation', hint: 'Mock adapters active' },
  { id: 'available', label: 'Available', hint: 'Not configured yet' },
  { id: 'configuring', label: 'Configuring', hint: 'Connect in progress' },
  { id: 'attention', label: 'Needs attention', hint: 'Error or degraded' },
];

function modeTone(mode: IntegrationMode): SemanticTone {
  if (mode === 'live') return 'success';
  if (mode === 'simulation' || mode === 'degraded') return 'warning';
  if (mode === 'error') return 'danger';
  return 'neutral';
}

function connectionTone(state: IntegrationState): SemanticTone {
  if (state.status === 'connected') return 'success';
  if (state.status === 'needs_attention') return 'danger';
  if (state.status === 'code_received' || state.status === 'connecting') return 'warning';
  return 'neutral';
}

function connectionLabel(state: IntegrationState): string {
  if (state.status === 'connected') {
    return state.sandbox ? 'Connected (Mock)' : 'Connected';
  }
  if (state.status === 'needs_attention') return 'Needs attention';
  if (state.status === 'code_received') return 'Code received';
  if (state.status === 'connecting') return 'Connecting…';
  return 'Not connected';
}

export function AdminIntegrationsView({
  activeTab,
  onTabChange,
  spapiGovernanceNode,
  totalProviders,
  shownCount,
  filter,
  onFilterChange,
  query,
  onQueryChange,
  summaryCounts,
  attentionNames,
  groups,
  onResetFilters,
  onRunHealthCheck,
  onEnableSimulation,
  onDisableIntegration,
  onDisconnect,
  onRotate,
  onRotateAll,
  rotating,
  rotationNotice,
  wizardItem,
  onOpenWizard,
  onSimulateConnect,
  onTestApiKey,
  onCompleteOAuthExchange,
}: AdminIntegrationsViewProps) {
  /* §Stage 9 (2026-12-09) — the active brand. `xero_connections.partner_id` is a FOREIGN KEY to
     `brands`, so a Xero connection must belong to a real brand; read defensively, and `connectXero`
     refuses with a clear message when none is open rather than writing a row that cannot exist. */
  const app = useApp();
  const [healthBusyId, setHealthBusyId] = useState<string | null>(null);
  const [wizardProvider, setWizardProvider] = useState('');
  const [wizardFields, setWizardFields] = useState<Record<string, string>>({});
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthCode, setOauthCode] = useState('');
  const [wizardError, setWizardError] = useState<string | null>(null);
  const [wizardBusy, setWizardBusy] = useState(false);

  /*
   * §Stage 9 (2026-12-09) — THE XERO ONE-CLICK SIGN-IN, IN THE LIVE SCREEN.
   *
   * WHY IT LIVES HERE AND NOT IN `components/admin/integrations/IntegrationsPanel`: that file is
   * imported by NOTHING and is therefore not in the built bundle at all — the exact defect this
   * project recorded on 2026-12-07. A control added there is invisible to every user.
   *
   * SAFETY, the same three properties the gate pins:
   *   1. `state` is generated here, stored in localStorage, and VERIFIED by the callback page before
   *      it hands the code back — a mismatch REFUSES the code (CSRF), and it is cleared after use.
   *   2. The callback is a courier: it exchanges nothing and holds no credential (it cannot — the
   *      platform session bearer is memory-only by design).
   *   3. The exchange goes to `xero-token`, which VERIFIES THE PLATFORM SESSION SIGNATURE ITSELF
   *      before calling Xero or writing, and stores the tokens ENCRYPTED in the Vault.
   */
  async function connectXero() {
    setWizardError(null);
    const clientId = (wizardFields.api_key ?? '').trim();
    if (!clientId) {
      setWizardError('The Xero Client ID is required before connecting — paste it above, then try again.');
      return;
    }
    /* §Stage 0.4x (2026-12-10) — NO BRAND IS REQUIRED. Xero is Mercenta's OWN company accounting
       connection: it is set up ONCE, at platform level, by the Super Admin. The old "No brand is
       open … open a brand first" refusal is REMOVED, and `partner_id` is no longer part of the
       state, because the connection is not per brand any more (migration 043). */
    const redirectUri = `${window.location.origin}/api/accounting/xero/callback`;
    const state = `xero:${Date.now()}:${Math.random().toString(36).slice(2)}`;
    try {
      window.localStorage.setItem('mercenta_xero_oauth_state', state);
    } catch {
      setWizardError('This browser blocked local storage, so the security check cannot run.');
      return;
    }
    const popup = window.open(buildAuthorizationUrl(clientId, redirectUri, state), 'mercenta-xero-oauth', 'width=560,height=760');
    if (!popup) {
      setWizardError('Popup blocked — allow popups for this site and try again.');
      return;
    }
    setWizardBusy(true);
    const onMessage = async (ev: MessageEvent) => {
      if (ev.origin !== window.location.origin) return;
      if (ev.data?.source !== 'mercenta-oauth' || ev.data?.provider !== 'xero') return;
      window.removeEventListener('message', onMessage);
      if (ev.data.error || !ev.data.code) {
        setWizardError(String(ev.data.error ?? 'No authorization code received from Xero.'));
        setWizardBusy(false);
        return;
      }
      const result = await exchangeCodeForTokens(String(ev.data.code), clientId, redirectUri);
      if (result.error) {
        setWizardError(result.error);
        setWizardBusy(false);
        return;
      }
      onOpenWizard(null);
      setWizardBusy(false);
    };
    window.addEventListener('message', onMessage);
  }

  function handleOpenWizard(item: IntegrationCardItem) {
    setWizardProvider(item.def.providerOptions?.[0]?.id ?? '');
    setWizardFields({});
    setOauthClientId('');
    setOauthCode('');
    setWizardError(null);
    onOpenWizard(item.id);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integration Settings"
        description="External service control plane. A provider is treated as simulation-safe only when its mode positively resolves to simulation; unverified states fail closed."
        meta={
          <>
            <span>{totalProviders} registered providers</span>
            <span>{shownCount} shown</span>
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => onTabChange('providers')}
                className={`px-3 py-1.5 text-xs font-medium ${
                  activeTab === 'providers'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                Providers ({totalProviders})
              </button>
              <button
                type="button"
                onClick={() => onTabChange('spapi_dpp')}
                className={`px-3 py-1.5 text-xs font-medium border-l border-zinc-300 dark:border-zinc-700 ${
                  activeTab === 'spapi_dpp'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                SP-API Security & DPP
              </button>
            </div>
            {activeTab === 'providers' && (
              <>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Search name, capability, category…"
                  aria-label="Search integrations"
                  className="w-60 px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px] text-zinc-950"
                />
                {(filter !== 'all' || query.trim() !== '') && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px] font-medium text-zinc-800 hover:bg-zinc-50"
                  >
                    Clear filters
                  </button>
                )}
                {/* §Stage Integrations-3 (2026-12-07) — ROTATE ALL. Re-encrypts every stored
                    credential and bumps the recorded key version. A card with nothing stored
                    is SKIPPED and reported as such — it is never counted as rotated. */}
                <button
                  type="button"
                  disabled={rotating !== null}
                  onClick={onRotateAll}
                  className="px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px] font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                >
                  {rotating === '__all__' ? 'Rotating all…' : 'Rotate All Credentials'}
                </button>
                {rotationNotice && (
                  <span role="status" className="text-[11px] text-zinc-600">
                    {rotationNotice}
                  </span>
                )}
              </>
            )}
          </div>
        }
      />

      {activeTab === 'spapi_dpp' ? (
        spapiGovernanceNode
      ) : (
        <>
      <NoticeBanner
        tone="info"
        title="Vault-backed secrets & simulation-safe boundary"
        message="Live OAuth exchanges and API key verification run via server-side Edge Functions with encrypted secret storage. Until live credentials are verified, workflows operate strictly through deterministic simulation."
      />

      {attentionNames.length > 0 && (
        <NoticeBanner
          tone="danger"
          title={`${attentionNames.length} integration(s) need attention`}
          message={`${attentionNames.join(', ')}. Filter to Needs attention or run a health check.`}
        />
      )}

      <MetricStrip
        columns={6}
        items={TILE_LABELS.map((t) => ({
          id: `int-${t.id}`,
          label: t.label,
          value: String(summaryCounts[t.id] ?? 0),
          context: t.hint,
          active: filter === t.id,
          onClick: () => onFilterChange(filter === t.id ? 'all' : t.id),
        }))}
      />

      {groups.length === 0 ? (
        <EmptyStateBlock
          title="No integrations match this view"
          description="Clear search or mode filters to view all registered providers."
          actionLabel="Clear filters"
          onAction={onResetFilters}
        />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <SectionCard
              key={g.category}
              title={g.categoryLabel}
              description={`${g.description} · ${g.items.length} provider(s)`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {g.items.map((item) => {
                  const connected = item.state.status === 'connected';
                  const health = item.state.health;
                  return (
                    <div
                      key={item.id}
                      data-mode={item.mode}
                      data-connection={item.state.status}
                      className="border border-zinc-200 p-4 bg-white flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[14px] font-semibold text-zinc-950">
                            {item.def.name}
                          </h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <InlineStatus
                              label={connectionLabel(item.state)}
                              tone={connectionTone(item.state)}
                            />
                            <InlineStatus
                              label={item.modeLabel}
                              tone={modeTone(item.mode)}
                            />
                          </div>
                        </div>

                        <p className="text-[12px] text-zinc-600 leading-relaxed">
                          {item.def.description}
                        </p>

                        {item.serverSecretPresent && item.mode !== 'live' && !connected && (
                          <div className="border border-zinc-200 bg-zinc-50 p-2 text-[11px] text-zinc-700">
                            <strong>Server-side key hint:</strong>{' '}
                            {item.serverSecretName ?? 'Vault secret'} is present on the server;
                            run the connect flow to verify.
                          </div>
                        )}

                        {item.mode === 'simulation' && item.simMockLabel && (
                          <div className="border border-amber-200 bg-amber-50/70 p-2 text-[11px] text-amber-950">
                            <strong>Simulation adapter:</strong> {item.simMockLabel}
                          </div>
                        )}

                        {item.state.error && (
                          <div className="border border-red-200 bg-red-50/70 p-2 text-[11px] text-red-900">
                            {item.state.error}
                          </div>
                        )}

                        {health && (
                          <div className="border border-zinc-200 bg-zinc-50/60 p-2.5 text-[11px] font-mono space-y-1">
                            <div className="flex justify-between">
                              <span className="text-zinc-500">Auth</span>
                              <span className={health.authValid ? 'text-emerald-800' : 'text-red-800'}>
                                {health.authValid ? 'Valid' : 'Not verified'}
                              </span>
                            </div>
                            {health.lastSyncAt && (
                              <div className="flex justify-between">
                                <span className="text-zinc-500">Last sync</span>
                                <span>{new Date(health.lastSyncAt).toLocaleString()}</span>
                              </div>
                            )}
                            {health.providerStatus && (
                              <div className="flex justify-between">
                                <span className="text-zinc-500">Provider</span>
                                <span>{health.providerStatus}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={healthBusyId === item.id}
                            onClick={async () => {
                              setHealthBusyId(item.id);
                              try {
                                await onRunHealthCheck(item.id);
                              } finally {
                                setHealthBusyId(null);
                              }
                            }}
                            className="px-2.5 py-1 border border-zinc-300 bg-white text-[11px] font-medium text-zinc-800 hover:bg-zinc-50"
                          >
                            {healthBusyId === item.id
                              ? 'Checking…'
                              : health
                                ? 'Re-check health'
                                : 'Health check'}
                          </button>

                          {item.mode !== 'simulation' && !connected && (
                            <button
                              type="button"
                              onClick={() => onEnableSimulation(item.id)}
                              className="px-2.5 py-1 border border-zinc-300 bg-white text-[11px] font-medium text-zinc-800 hover:bg-zinc-50"
                            >
                              Enable simulation
                            </button>
                          )}

                          {connected && item.state.sandbox && item.mode === 'simulation' && (
                            <button
                              type="button"
                              onClick={() => onDisableIntegration(item.id)}
                              className="px-2.5 py-1 border border-zinc-300 bg-white text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
                            >
                              Disable
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {connected ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenWizard(item)}
                                className="px-2.5 py-1 border border-zinc-300 bg-white text-[11px] font-medium text-zinc-900 hover:bg-zinc-50"
                              >
                                Reconnect
                              </button>
                              {/* §Stage Integrations-3 — ROTATE this card's credential. */}
                              <button
                                type="button"
                                disabled={rotating !== null}
                                onClick={() => onRotate(item.id)}
                                className="px-2.5 py-1 border border-zinc-300 bg-white text-[11px] font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
                              >
                                {rotating === item.id ? 'Rotating…' : 'Rotate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDisconnect(item.id)}
                                className="px-2.5 py-1 border border-red-200 bg-red-50 text-[11px] font-medium text-red-900 hover:bg-red-100"
                              >
                                Disconnect
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenWizard(item)}
                              className="px-3 py-1 bg-[#FF6A00] text-white text-[11px] font-medium hover:bg-[#E55F00]"
                            >
                              {item.state.status === 'needs_attention' ? 'Retry Connect' : 'Connect'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          ))}
        </div>
      )}

      {/* Connect Wizard Drawer */}
      <SlideOverDrawer
        open={wizardItem !== null}
        onClose={() => onOpenWizard(null)}
        title={wizardItem ? `Connect — ${wizardItem.def.name}` : ''}
        subtitle={wizardItem?.def.description}
        testId="integration-connect-drawer"
        footer={
          wizardItem ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* §Stage 9 (2026-12-09) — THE XERO ONE-CLICK SIGN-IN, shown ONLY on the Xero card.
                  "Simulate Connect" exercises the mock adapter; this runs the REAL authorization-code
                  flow with `offline_access` so Mercenta can read Xero without a human re-authenticating
                  every 30 minutes. It needs a BRAND open first, because the connection is stored
                  against one. */}
              {wizardItem.id === 'xero' && (
                <button
                  type="button"
                  disabled={wizardBusy}
                  onClick={() => void connectXero()}
                  className="px-3 py-1.5 border border-emerald-600 bg-emerald-50 text-[12px] font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  {wizardBusy ? 'Waiting for Xero…' : 'Connect Xero'}
                </button>
              )}
              <button
                type="button"
                disabled={wizardBusy}
                onClick={() => {
                  onSimulateConnect(wizardItem.id, wizardProvider || undefined);
                  onOpenWizard(null);
                }}
                className="px-3 py-1.5 border border-zinc-300 bg-white text-[12px] font-medium text-zinc-800 hover:bg-zinc-50"
              >
                Simulate Connect (mock)
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenWizard(null)}
                  className="px-3 py-1.5 border border-zinc-300 bg-white text-[12px] text-zinc-700"
                >
                  Cancel
                </button>
                {wizardItem.def.authMethod === 'oauth' ? (
                  <button
                    type="button"
                    disabled={wizardBusy || !oauthCode.trim()}
                    onClick={async () => {
                      setWizardBusy(true);
                      setWizardError(null);
                      const res = await onCompleteOAuthExchange(
                        wizardItem.id,
                        wizardProvider,
                        oauthCode,
                        oauthClientId
                      );
                      setWizardBusy(false);
                      if (!res.ok) setWizardError(res.error ?? 'Exchange failed.');
                      else onOpenWizard(null);
                    }}
                    className="px-3.5 py-1.5 bg-[#FF6A00] text-white text-[12px] font-medium hover:bg-[#E55F00] disabled:opacity-40"
                  >
                    {wizardBusy ? 'Exchanging…' : 'Complete OAuth Exchange'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={wizardBusy}
                    onClick={async () => {
                      setWizardBusy(true);
                      setWizardError(null);
                      const res = await onTestApiKey(
                        wizardItem.id,
                        wizardProvider,
                        wizardFields
                      );
                      setWizardBusy(false);
                      if (!res.ok) setWizardError(res.error ?? 'Connection failed.');
                      else onOpenWizard(null);
                    }}
                    className="px-3.5 py-1.5 bg-[#FF6A00] text-white text-[12px] font-medium hover:bg-[#E55F00] disabled:opacity-40"
                  >
                    {wizardBusy ? 'Testing…' : 'Test Connection & Save'}
                  </button>
                )}
              </div>
            </div>
          ) : undefined
        }
      >
        {wizardItem && (
          <div className="space-y-4">
            {wizardItem.def.providerOptions && wizardItem.def.providerOptions.length > 0 && (
              <div>
                <div className="text-[12px] font-medium text-zinc-700 mb-1.5">Provider</div>
                <div className="space-y-1.5">
                  {wizardItem.def.providerOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWizardProvider(opt.id)}
                      className={`w-full text-left px-3 py-2 border text-[13px] ${
                        wizardProvider === opt.id
                          ? 'border-zinc-950 bg-zinc-50 font-medium text-zinc-950'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {wizardItem.def.authMethod === 'oauth' ? (
              <div className="space-y-3">
                <label className="block text-[12px]">
                  <span className="text-zinc-600 font-medium block mb-1">
                    {wizardItem.def.oauth?.clientIdLabel ?? 'Client ID (public)'}
                  </span>
                  <input
                    type="text"
                    value={oauthClientId}
                    onChange={(e) => setOauthClientId(e.target.value)}
                    placeholder="Public application/client ID"
                    className="w-full px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px]"
                  />
                </label>
                {wizardItem.def.oauth && oauthClientId.trim() && (
                  <a
                    href={`${wizardItem.def.oauth.authorizeUrlBase}${
                      wizardItem.def.oauth.authorizeUrlBase.includes('? ') ? '&' : '? '
                    }${wizardItem.def.oauth.clientIdParam}=${encodeURIComponent(
                      oauthClientId.trim()
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-[12px] font-medium text-[#FF6A00] hover:underline"
                  >
                    Open provider consent screen in new tab
                  </a>
                )}
                <label className="block text-[12px]">
                  <span className="text-zinc-600 font-medium block mb-1">
                    Authorization Code
                  </span>
                  <input
                    type="text"
                    value={oauthCode}
                    onChange={(e) => setOauthCode(e.target.value)}
                    placeholder="Paste authorization code from callback"
                    className="w-full px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px] font-mono"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-3">
                {wizardItem.def.fields.map((f) => (
                  <label key={f.key} className="block text-[12px]">
                    <span className="text-zinc-600 font-medium block mb-1">{f.label}</span>
                    <input
                      type={f.secret ? 'password' : 'text'}
                      value={wizardFields[f.key] ?? ''}
                      placeholder={f.placeholder}
                      onChange={(e) =>
                        setWizardFields((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px]"
                    />
                  </label>
                ))}
              </div>
            )}

            {wizardError && <NoticeBanner tone="danger" message={wizardError} />}
          </div>
        )}
      </SlideOverDrawer>
      </>
      )}
    </div>
  );
}
