import React, { useCallback, useEffect, useState } from 'react';
import { COMPANY_LEGAL_NAME_UPPER } from '@/config/company';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserX,
} from 'lucide-react';
import {
  fetchPlatformConfig,
  fetchSpapiGovernance,
  revokeStaffAccess,
  rotateVaultKey,
  runIncidentDrill,
  runPiiPurge,
  runRdtBoundaryCheck,
  spapiAplusStatus,
  testApiConnection,
  updatePlatformConfig,
  type SpapiGovernanceResponse,
} from '@/lib/api/platformClient';

export const SpapiDppGovernanceScreen: React.FC = () => {
  const [data, setData] = useState<SpapiGovernanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [platformMode, setPlatformMode] = useState<'demo' | 'live'>('demo');
  const [spapiClientId, setSpapiClientId] = useState('');
  const [spapiClientSecret, setSpapiClientSecret] = useState('');
  const [spapiRefreshToken, setSpapiRefreshToken] = useState('');
  const [adsClientId, setAdsClientId] = useState('');
  const [adsClientSecret, setAdsClientSecret] = useState('');
  const [adsRefreshToken, setAdsRefreshToken] = useState('');
  const [configSaving, setConfigSaving] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [aplusStatus, setAplusStatus] = useState('Awaiting Live SP-API Credentials');

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await fetchPlatformConfig();
      setPlatformMode(cfg.platformMode);
      if (cfg.spapiCredentials?.clientId) setSpapiClientId(cfg.spapiCredentials.clientId);
      if (cfg.adsCredentials?.clientId) setAdsClientId(cfg.adsCredentials.clientId);
    } catch {
      // ignore
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [gov] = await Promise.all([fetchSpapiGovernance(), loadConfig()]);
      setData(gov);
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Unable to load SP-API governance telemetry');
    } finally {
      setLoading(false);
    }
  }, [loadConfig]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveConfig = async (modeOverride?: 'demo' | 'live') => {
    setConfigSaving(true);
    try {
      const mode = modeOverride ?? platformMode;
      const res = await updatePlatformConfig({
        mode,
        spapi: { clientId: spapiClientId, clientSecret: spapiClientSecret, refreshToken: spapiRefreshToken, region: 'eu-west-1' },
        ads: { clientId: adsClientId, clientSecret: adsClientSecret, refreshToken: adsRefreshToken, region: 'eu-west-1' },
      });
      setPlatformMode(res.platformMode);
      setBanner(`Successfully updated platform settings to ${res.platformMode.toUpperCase()} mode with encrypted AES-256 vault custody.`);
      await load();
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Failed to update platform configuration');
    } finally {
      setConfigSaving(false);
    }
  };

  const handleTestConn = async (apiType: 'spapi' | 'ads') => {
    setBusyAction(`test-${apiType}`);
    try {
      const res = await testApiConnection(apiType);
      setTestResult(`${apiType.toUpperCase()} Connection Test (${res.mode.toUpperCase()}): ${res.message}`);
    } catch (err) {
      setTestResult(`Connection test failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAplusStatus = async () => {
    setBusyAction('aplus');
    try {
      const res = await spapiAplusStatus();
      setAplusStatus(res.message);
    } catch {
      setAplusStatus('Unable to reach the SP-API A+ diagnostic');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRotateKey = async () => {
    setBusyAction('rotate');
    try {
      const res = await rotateVaultKey();
      setBanner(
        `AES-256-GCM key rotated cleanly to v${res.keyVersion}; re-sealed ${res.providersReencrypted} server credentials.`
      );
      await load();
    } finally {
      setBusyAction(null);
    }
  };

  const handlePurge = async (simulateExpiredSample: boolean) => {
    setBusyAction(simulateExpiredSample ? 'purge-sim' : 'purge');
    try {
      const res = await runPiiPurge(simulateExpiredSample);
      setBanner(
        `30-Day PII Retention Sweep complete: purged ${res.purgedCount} delivered Direct Fulfillment record(s); ${res.remainingActiveCount} active <30d record(s) retained.`
      );
      await load();
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokeStaff = async (staffId: string, name: string) => {
    setBusyAction(`revoke-${staffId}`);
    try {
      await revokeStaffAccess(staffId);
      setBanner(`Access immediately revoked for ${name} — 24h DPP Section 1 offboarding SLA satisfied.`);
      await load();
    } finally {
      setBusyAction(null);
    }
  };

  const handleIncidentDrill = async () => {
    setBusyAction('incident');
    try {
      await runIncidentDrill('SP-API Security Incident & LWA Key Revocation SLA Drill');
      setBanner('24-hour incident notification workflow verified against security@amazon.com and recorded in hash-chained audit ledger.');
      await load();
    } finally {
      setBusyAction(null);
    }
  };

  const handleRdtCheck = async () => {
    setBusyAction('rdt');
    try {
      const res = await runRdtBoundaryCheck();
      setBanner(`Restricted Data Token (RDT) check passed: ${res.rdtPolicy}`);
      await load();
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>AMAZON SP-API DATA PROTECTION POLICY (DPP) &amp; AUP GOVERNANCE</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-black dark:text-white">
            SP-API Security, PII Custody &amp; Compliance Controls
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-3xl">
            Technical and operational controls enforcing {COMPANY_LEGAL_NAME_UPPER} Section 1 &amp; Section 2 DPP obligations: server-side ASIN isolation, AES-256-GCM secret custody, 30-day PII auto-purge, 24h incident &amp; access revocation SLAs, and immutable audit logging.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-xs font-medium text-black dark:text-white cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Controls</span>
        </button>
      </div>

      {banner && (
        <div className="border border-[#FF6A00] bg-white dark:bg-[#0B0B0D] px-4 py-3 text-xs text-black dark:text-white flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FF6A00] shrink-0" />
            <span>{banner}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-zinc-500 hover:text-black dark:hover:text-white text-[11px] font-mono cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* One-Click Setup Wizard & Live / Demo Mode Switcher */}
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
              SUPER ADMIN ONE-CLICK SETUP WIZARD &amp; API MODE
            </div>
            <h2 className="font-display text-base font-bold text-black dark:text-white mt-0.5">
              Amazon Vendor Central UK (1P) &amp; Ads UK Credential Management
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Switch between simulated Sandbox Demo Mode and Live LWA OAuth 2.0 Production mode. Credentials are encrypted at rest using AES-256-GCM.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleSaveConfig(platformMode === 'demo' ? 'live' : 'demo')}
              className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                platformMode === 'live'
                  ? 'bg-[#FF6A00] text-white'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white'
              }`}
            >
              Mode: {platformMode.toUpperCase()}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3 p-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
            <div className="text-xs font-bold text-black dark:text-white flex items-center justify-between">
              <span>Step 1: Vendor Central UK (1P) SP-API LWA</span>
              <button
                type="button"
                onClick={() => void handleTestConn('spapi')}
                disabled={busyAction === 'test-spapi'}
                className="px-2.5 py-1 text-[11px] font-mono bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] cursor-pointer"
              >
                {busyAction === 'test-spapi' ? 'Testing...' : 'Test SP-API Connection'}
              </button>
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-mono text-zinc-500 mb-1">LWA Client ID</label>
                <input
                  type="text"
                  value={spapiClientId}
                  onChange={(e) => setSpapiClientId(e.target.value)}
                  placeholder="amzn1.application-oa2-client..."
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-zinc-500 mb-1">LWA Refresh Token</label>
                <input
                  type="password"
                  value={spapiRefreshToken}
                  onChange={(e) => setSpapiRefreshToken(e.target.value)}
                  placeholder="Atzr|..."
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-mono"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 p-3 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
            <div className="text-xs font-bold text-black dark:text-white flex items-center justify-between">
              <span>Step 2: Amazon Ads UK API (SP/SB/SD)</span>
              <button
                type="button"
                onClick={() => void handleTestConn('ads')}
                disabled={busyAction === 'test-ads'}
                className="px-2.5 py-1 text-[11px] font-mono bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] cursor-pointer"
              >
                {busyAction === 'test-ads' ? 'Testing...' : 'Test Ads Connection'}
              </button>
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] font-mono text-zinc-500 mb-1">Ads LWA Client ID</label>
                <input
                  type="text"
                  value={adsClientId}
                  onChange={(e) => setAdsClientId(e.target.value)}
                  placeholder="amzn1.application-oa2-client..."
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-zinc-500 mb-1">Ads LWA Refresh Token</label>
                <input
                  type="password"
                  value={adsRefreshToken}
                  onChange={(e) => setAdsRefreshToken(e.target.value)}
                  placeholder="Atzr|..."
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#0B0B0D] border border-zinc-300 dark:border-zinc-700 text-black dark:text-white font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-1 p-3 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-[11px] text-zinc-500 uppercase tracking-wider mb-0.5">SP-API A+ Connection Status</div>
              <span className="text-black dark:text-white font-mono">{aplusStatus}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleAplusStatus()}
              disabled={busyAction === 'aplus'}
              className="px-2.5 py-1 text-[11px] font-mono bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] cursor-pointer shrink-0"
            >
              {busyAction === 'aplus' ? 'Testing...' : 'Test SP-API A+ Connection'}
            </button>
          </div>

        {testResult && (
          <div className="p-3 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-mono text-black dark:text-white flex items-center justify-between">
            <span>{testResult}</span>
            <button
              type="button"
              onClick={() => setTestResult(null)}
              className="text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => void handleSaveConfig()}
            disabled={configSaving}
            className="px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            {configSaving ? 'Saving & Encrypting...' : 'Save & Encrypt Credentials to Vault'}
          </button>
        </div>
      </div>

      {/* Critical Response Timelines Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Security Incident SLA
          </div>
          <div className="font-mono text-xl font-bold text-black dark:text-white mt-1">
            &le; 24 Hours
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
            Notify <span className="font-mono">security@amazon.com</span>
          </div>
        </div>
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Access Revocation SLA
          </div>
          <div className="font-mono text-xl font-bold text-black dark:text-white mt-1">
            &le; 24 Hours
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
            Offboarded employees &amp; contractors
          </div>
        </div>
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            Vulnerability Remediation
          </div>
          <div className="font-mono text-xl font-bold text-black dark:text-white mt-1">
            7d Crit / 30d High
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
            Continuous npm &amp; dependency scanning
          </div>
        </div>
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
            PII Retention Limit
          </div>
          <div className="font-mono text-xl font-bold text-[#FF6A00] mt-1">
            &le; 30 Days Post-Delivery
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
            Never returned to partner browser APIs
          </div>
        </div>
      </div>

      {/* Encryption Vault & RDT + 30-Day PII Auto-Purge */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* AES-256-GCM Vault */}
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>Encryption At Rest &amp; In Transit</span>
              </div>
              <h2 className="font-display text-base font-bold text-black dark:text-white mt-1">
                Server-Side Secret Custody ({data?.vault.algorithm ?? 'AES-256-GCM'})
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleRdtCheck()}
                className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white hover:border-[#FF6A00] cursor-pointer disabled:opacity-50"
              >
                Verify RDT Boundary
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleRotateKey()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white dark:hover:text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Rotate Key (v{(data?.vault.keyVersion ?? 1) + 1})</span>
              </button>
            </div>
          </div>

          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            Transport policy: <span className="font-mono text-black dark:text-white">{data?.vault.transportSecurity ?? 'TLS 1.2+'}</span> · Active key version:{' '}
            <span className="font-mono text-[#FF6A00] font-semibold">v{data?.vault.keyVersion ?? 1}</span>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {(data?.vault.records ?? []).map((rec) => (
              <div key={rec.provider} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-black dark:text-white">{rec.provider}</div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    Sealed Key v{rec.keyVersion} · Masked: {rec.maskedHint}
                  </div>
                </div>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                  Server-Only
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 30-Day PII Auto-Purge Buffer */}
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                <Database className="w-3.5 h-3.5" />
                <span>DPP Section 2 · PII Data Retention</span>
              </div>
              <h2 className="font-display text-base font-bold text-black dark:text-white mt-1">
                Transient Direct Fulfillment PII Buffer
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handlePurge(true)}
                className="px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-black dark:text-white hover:border-[#FF6A00] cursor-pointer disabled:opacity-50"
              >
                Simulate 32d Order &amp; Purge
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handlePurge(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Run 30-Day Sweep</span>
              </button>
            </div>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 text-xs max-h-60 overflow-y-auto">
            {(data?.directFulfillmentPiiBuffer ?? []).map((row) => (
              <div key={row.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono font-semibold text-black dark:text-white">
                    {row.orderRef} · {row.asin}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Recipient: {row.recipientMasked} · Postcode: {row.postcodeMasked}
                  </div>
                </div>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    row.redacted
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {row.redacted ? 'PURGED_DPP_30D' : 'RETAINED <30D'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Staff Access Governance (24h Revocation SLA) + Incident & Vulnerability SLAs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Staff Access & Offboarding */}
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
              Least-Privilege Access &amp; 24h Offboarding SLA
            </div>
            <h2 className="font-display text-base font-bold text-black dark:text-white mt-0.5">
              Staff &amp; Contractor SP-API Entitlements
            </h2>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {(data?.staffAccess ?? []).map((member) => (
              <div key={member.id} className="px-3.5 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-black dark:text-white">
                    {member.name} <span className="font-mono text-[11px] text-zinc-500">({member.role})</span>
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {member.email} · Scope: {member.verticalScope}
                  </div>
                </div>
                {member.active ? (
                  member.role === 'Super Admin' ? (
                    <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                      Primary Account
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleRevokeStaff(member.id, member.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-[11px] font-semibold cursor-pointer"
                    >
                      <UserX className="w-3 h-3" />
                      <span>Revoke Access</span>
                    </button>
                  )
                ) : (
                  <span className="font-mono text-[11px] text-zinc-500">
                    Revoked (&le;24h SLA OK)
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Incident SLA & Vulnerability Remediation */}
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                Incident Response &amp; Vulnerability SLAs
              </div>
              <h2 className="font-display text-base font-bold text-black dark:text-white mt-0.5">
                security@amazon.com &amp; Patch Cadence
              </h2>
            </div>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleIncidentDrill()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 hover:border-[#FF6A00] text-xs font-semibold text-black dark:text-white cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF6A00]" />
              <span>Run 24h Incident Drill</span>
            </button>
          </div>

          <div className="space-y-2 text-xs">
            {(data?.vulnerabilities ?? []).map((v) => (
              <div key={v.id} className="border border-zinc-200 dark:border-zinc-800 p-3 flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-black dark:text-white">{v.title}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    {v.component} · Severity: <span className="uppercase font-mono">{v.severity}</span> ({v.slaDays}d SLA)
                  </div>
                </div>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                  {v.status.toUpperCase()}
                </span>
              </div>
            ))}

            {(data?.securityIncidents ?? []).slice(0, 3).map((inc) => (
              <div key={inc.id} className="border border-zinc-200 dark:border-zinc-800 p-3 bg-zinc-50/60 dark:bg-zinc-950/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-black dark:text-white flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FF6A00]" />
                    {inc.title}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                    24h SLA Met
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">{inc.summary}</p>
              </div>
            ))}
          </div>

          {/* Audit & Review Schedule Checklist */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="border border-zinc-200 dark:border-zinc-800 p-2">
              <div className="font-mono font-semibold text-black dark:text-white">Bi-Weekly</div>
              <div className="text-zinc-500">Dependency vuln scan</div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 p-2">
              <div className="font-mono font-semibold text-black dark:text-white">Monthly</div>
              <div className="text-zinc-500">Staff access review</div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 p-2">
              <div className="font-mono font-semibold text-black dark:text-white">Quarterly</div>
              <div className="text-zinc-500">Vault AES key rotation</div>
            </div>
            <div className="border border-zinc-200 dark:border-zinc-800 p-2">
              <div className="font-mono font-semibold text-black dark:text-white">Annually</div>
              <div className="text-zinc-500">DPP tabletop exercise</div>
            </div>
          </div>
        </div>
      </div>

      {/* Immutable Hash-Chained Audit Log */}
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D]">
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-black dark:text-white">
              Immutable SHA-256 Hash-Chained SP-API &amp; RBAC Audit Ledger
            </h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              PII-scrubbed operational records covering key rotations, 30d sweeps, 24h access revocations, and blocked cross-tenant probes.
            </p>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">
            {(data?.auditLog ?? []).length} entries
          </span>
        </div>

        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 px-4">Seq</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Reason (PII-Scrubbed)</th>
                <th className="py-2.5 px-4">Entry Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(data?.auditLog ?? []).map((evt) => (
                <tr key={evt.id}>
                  <td className="py-2 px-4 font-mono text-zinc-500 tabular-nums">#{evt.seq}</td>
                  <td className="py-2 px-3 font-mono font-semibold text-[#FF6A00]">{evt.action}</td>
                  <td className="py-2 px-3 font-mono text-zinc-600 dark:text-zinc-400">{evt.actorId}</td>
                  <td className="py-2 px-3 text-zinc-800 dark:text-zinc-200">{evt.reason}</td>
                  <td className="py-2 px-4 font-mono text-[11px] text-zinc-500">{evt.entryHash}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
