import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Crown,
  Lock,
  MessageSquare,
  PoundSterling,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wine,
} from 'lucide-react';
import { useApp } from '@/context/GlobalStateContext';
import { COMPANY_LEGAL_NAME_UPPER } from '@/config/company';
import type { OperatingVertical } from '@/data/verticalData';
import {
  fetchAdminOverview,
  type AdminOverviewResponse,
  type UnifiedTenantDto,
} from '@/lib/api/platformClient';

const VERTICAL_LABELS: Record<'all' | OperatingVertical, string> = {
  all: 'All Verticals',
  core: 'Core Wholesale',
  bws: 'BWS Drinks',
  talent_commerce: 'Talent Commerce',
};

function complianceLabel(status: UnifiedTenantDto['complianceStatus']): string {
  if (status === 'cleared') return 'Cleared (UK 1P Ready)';
  if (status === 'in_review') return 'In Review';
  return 'Blocked';
}

export const UnifiedCommandCenter: React.FC<{
  onNavigateView: (viewId: string) => void;
}> = ({ onNavigateView }) => {
  const { signIn } = useApp();
  const [verticalFilter, setVerticalFilter] = useState<'all' | OperatingVertical>('all');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOverview(verticalFilter);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load unified overview');
    } finally {
      setLoading(false);
    }
  }, [verticalFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredTenants = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.tenants;
    return data.tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.country.toLowerCase().includes(q) ||
        t.vendorCode.toLowerCase().includes(q) ||
        t.ownedAsins.some((a) => a.toLowerCase().includes(q))
    );
  }, [data, search]);

  const summary = useMemo(() => {
    const tenants = data?.tenants ?? [];
    const totalMonthlyWholesale = tenants.reduce((s, t) => s + t.monthlyWholesaleGbp, 0);
    const totalPayoutYtd = tenants.reduce((s, t) => s + t.payoutYtdGbp, 0);
    const openCases = (data?.cases ?? []).filter((c) => c.status !== 'resolved').length;
    const pendingPos = (data?.purchaseOrders ?? []).filter(
      (p) => p.status === 'awaiting_confirmation'
    ).length;
    const activeOnboarding = (data?.onboarding ?? []).filter((o) => o.stage !== 'live').length;
    return {
      tenantCount: tenants.length,
      totalMonthlyWholesale,
      totalPayoutYtd,
      openCases,
      pendingPos,
      activeOnboarding,
    };
  }, [data]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1.5">
            <Crown className="w-3.5 h-3.5" />
            <span>{COMPANY_LEGAL_NAME_UPPER} · UNIFIED SUPER ADMIN CONSOLE</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-black dark:text-white">
            Unified Platform Control Centre
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-3xl">
            Manage all Core Wholesale, BWS Drinks, and Talent Commerce tenants from one console. All shared workflows (Onboarding, Helpdesk, Live Chat, Ads, POs &amp; Financials) run over ASIN-isolated SP-API boundaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateView('dhl_hub')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#FF6A00] bg-[#FF6A00] text-xs font-semibold text-white hover:bg-[#E55F00] cursor-pointer"
          >
            <Truck className="w-4 h-4 text-white" />
            <span>Mercenta Express Network Hub</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('spapi_dpp')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] text-xs font-semibold text-black dark:text-white cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#FF6A00]" />
            <span>SP-API DPP Controls</span>
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Vertical Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-1">
          {(['all', 'core', 'bws', 'talent_commerce'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVerticalFilter(v)}
              className={`px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                verticalFilter === v
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {VERTICAL_LABELS[v]}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter tenants by name, country, Vendor Code or ASIN…"
          className="w-full sm:w-80 px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-black dark:text-white placeholder:text-zinc-400"
        />
      </div>

      {error && (
        <div className="border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 text-xs text-red-800 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Active Tenants</div>
          <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
            {summary.tenantCount}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Across selected vertical(s)</div>
        </div>
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Monthly Wholesale</div>
          <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
            £{summary.totalMonthlyWholesale.toLocaleString()}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Amazon UK 1P PO volume</div>
        </div>
        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Partner Payouts YTD</div>
          <div className="font-mono text-2xl font-bold text-[#FF6A00] mt-1 tabular-nums">
            £{summary.totalPayoutYtd.toLocaleString()}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1">Net disbursements &amp; royalties</div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateView('unified_onboarding')}
          className="text-left border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-4 cursor-pointer"
        >
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Onboarding Queue</div>
          <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
            {summary.activeOnboarding}
          </div>
          <div className="text-[11px] text-[#FF6A00] mt-1">Open Unified Onboarding →</div>
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('unified_helpdesk')}
          className="text-left border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-4 cursor-pointer"
        >
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">Open Helpdesk</div>
          <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
            {summary.openCases}
          </div>
          <div className="text-[11px] text-[#FF6A00] mt-1">Open Unified Cases →</div>
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('unified_operations')}
          className="text-left border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-4 cursor-pointer"
        >
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">POs Awaiting Ack</div>
          <div className="font-mono text-2xl font-bold text-black dark:text-white mt-1 tabular-nums">
            {summary.pendingPos}
          </div>
          <div className="text-[11px] text-[#FF6A00] mt-1">Open PO &amp; Payout Ledger →</div>
        </button>
      </div>

      {/* Unified Quick Module Shortcuts + Vertical Studio Launchers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-black dark:text-white">
              Consolidated Multi-Vertical Workflows
            </h2>
            <span className="font-mono text-[11px] text-zinc-500">Single Platform Engine</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { id: 'unified_onboarding', title: 'Unified Onboarding', desc: 'Core, UKCA, AWRS & CAA gates', icon: Sparkles },
              { id: 'unified_helpdesk', title: 'Unified Helpdesk', desc: 'All partner SLA support cases', icon: ShieldCheck },
              { id: 'unified_messages', title: 'Unified Live Chat', desc: 'Direct partner & rep threads', icon: MessageSquare },
              { id: 'unified_ads', title: 'Unified Ads Manager', desc: 'SP, SB, DSP + CAP 18+ linter', icon: Building2 },
              { id: 'unified_operations', title: 'Unified POs & Payouts', desc: '1P Vendor POs & Model A/B spread', icon: PoundSterling },
              { id: 'spapi_dpp', title: 'SP-API DPP Security', desc: 'AES-256-GCM vault & 30d purge', icon: Lock },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigateView(mod.id)}
                  className="border border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00] p-3.5 text-left transition-colors cursor-pointer bg-zinc-50/50 dark:bg-zinc-950/60"
                >
                  <Icon className="w-4 h-4 text-[#FF6A00] mb-2" />
                  <div className="text-xs font-semibold text-black dark:text-white">{mod.title}</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{mod.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-[#FF6A00] font-semibold">
              Specialised Ops Studios
            </div>
            <h2 className="font-display text-sm font-bold text-black dark:text-white">
              Deep-Dive Vertical Research Consoles
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Launch the dedicated BWS Distillery &amp; Excise Studio or the CAA Talent IP &amp; Storefront Studio. Each console displays a 1-click return banner back to this Unified Super Admin view.
            </p>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => signIn('admin', 'Super Admin', 'bws')}
              className="w-full inline-flex items-center justify-between px-3.5 py-2.5 bg-black dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white dark:hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Wine className="w-4 h-4" />
                Open BWS Ops Studio
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => signIn('admin', 'Super Admin', 'talent_commerce')}
              className="w-full inline-flex items-center justify-between px-3.5 py-2.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-black dark:text-white hover:border-[#FF6A00] text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FF6A00]" />
                Open Talent Ops Studio
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Unified Multi-Vertical Tenant Matrix */}
      <div className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D]">
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-black dark:text-white">
              Unified Brand &amp; Talent Tenant Registry ({filteredTenants.length})
            </h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Internal view: shows commercial Model A/B margins and owned Amazon UK ASINs. External Partner Portals strip margins &amp; sibling tenants server-side.
            </p>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">Vendor Codes: SURX3 · AP4KM · SV5UD · 3X0JM · 310JT</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">Tenant</th>
                <th className="py-3 px-3">Vertical</th>
                <th className="py-3 px-3">Vendor Code</th>
                <th className="py-3 px-3">Owned ASINs</th>
                <th className="py-3 px-3">Model / Margin</th>
                <th className="py-3 px-3">Fulfilment</th>
                <th className="py-3 px-3 text-right">Monthly 1P</th>
                <th className="py-3 px-4">Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {filteredTenants.map((tenant) => (
                <tr key={tenant.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-black dark:text-white">{tenant.name}</div>
                    <div className="text-[11px] text-zinc-500">
                      {tenant.country} · {tenant.category}
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#FF6A00] font-semibold uppercase">
                    {tenant.vertical === 'talent_commerce' ? 'TALENT' : tenant.vertical.toUpperCase()}
                  </td>
                  <td className="py-3 px-3 font-mono text-zinc-700 dark:text-zinc-300">
                    {tenant.vendorCode}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    {tenant.ownedAsins.join(', ')}
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-zinc-800 dark:text-zinc-200">
                      {tenant.commercialModel === 'model_b_buy_resell' ? 'Model B (Buy/Resell)' : 'Model A (Commission)'}
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      Internal spread: {tenant.internalMarginPct ?? 14}%
                    </div>
                  </td>
                  <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400 max-w-[200px] truncate">
                    {tenant.fulfilmentPathway}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-black dark:text-white tabular-nums">
                    £{tenant.monthlyWholesaleGbp.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        tenant.complianceStatus === 'cleared'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {complianceLabel(tenant.complianceStatus)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
