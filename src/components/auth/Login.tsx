import { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/context/GlobalStateContext';
import { useTheme } from '@/context/ThemeContext';
import { BRAND_NAME } from '@/config/brand';
/* §DEMO LOGINS ARE DEMO-ONLY (2026-12-13) — the one-click demo cards are gated on the demo MIRROR,
   not merely on the mode, so a live host can never expose a role-picker. */
import { isDemoHost } from '@/config/activeHost';
import { COMPANY_LEGAL_NAME_UPPER } from '@/config/company';
import { ALL_DEMO_BRANDS, DEMO_LOGIN_BRAND_IDS } from '@/data/demoData';
import { approvedApplicationBrands } from '@/data/applicationStore';
import type { Environment, SessionRole } from '@/types';
import { environmentMode, subscribeEnvironment } from '@/config/environment';
import { PartnerApplicationForm, ApplicationReceived } from './PartnerApplicationForm';
import { RealSignIn } from './RealSignIn';
import { BrandLockup } from '@/components/shared/BrandLockup';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { TalentAvatar } from '@/components/talent/common/TalentAvatar';
import {
  activateAgency,
  clearServerBearerToken,
  establishServerSession,
  fetchAgencies,
  onboardAgency,
  type AgencyTalentDto,
  type TalentAgencyDto,
} from '@/lib/api/platformClient';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Crown,
  Globe2,
  Lock,
  Monitor,
  Moon,
  Plus,
  ShieldCheck,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Wine,
  X,
} from 'lucide-react';

const NATION_FLAGS: Record<string, string> = {
  'United Kingdom': '🇬🇧',
  'United States': '🇺🇸',
  Scotland: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  Poland: '🇵🇱',
  'South Africa': '🇿🇦',
  Mexico: '🇲🇽',
  France: '🇫🇷',
  Italy: '🇮🇹',
  Germany: '🇩🇪',
  Switzerland: '🇨🇭',
  'South Korea': '🇰🇷',
  'Puerto Rico': '🇵🇷',
  Global: '🌐',
};
const nationFlag = (nation: string): string => NATION_FLAGS[nation] ?? '🌐';

const OPS_LOGINS: {
  label: string;
  description: string;
  icon: typeof Building2;
  environment: Environment;
  role: SessionRole;
}[] = [
  {
    label: 'Super Admin — Unified Platform (Tadii)',
    description:
      'One console governing Core Wholesale, BWS Intelligence & Talent Commerce + SP-API DPP security',
    icon: Crown,
    environment: 'admin',
    role: 'Super Admin',
  },
  {
    label: 'Mercenta Admin Hub',
    description: 'Operations staff console — Core POs, compliance, helpdesk & trade desk',
    icon: ShieldCheck,
    environment: 'admin',
    role: 'Mercenta Admin',
  },
];

const BWS_DEMO_PARTNERS = [
  {
    id: 'the-glenallachie',
    name: 'The GlenAllachie',
    nation: 'Scotland',
    category: 'Whisky & Whiskey',
    vendorCode: 'AP4KM',
    pathway: 'WePrep UK Duty-Paid (Ipswich)',
  },
  {
    id: 'chopin-vodka',
    name: 'Chopin Vodka',
    nation: 'Poland',
    category: 'Vodka',
    vendorCode: 'AP4KM',
    pathway: 'Direct-Ship Mercenta Express Network + EHD Bond',
  },
  {
    id: 'kanonkop',
    name: 'Kanonkop Wine Estate',
    nation: 'South Africa',
    category: 'Wine',
    vendorCode: 'AP4KM',
    pathway: 'Seabrook 3P Wet-Bond → WePrep',
  },
] as const;

export function Login() {
  const {
    signIn,
    activateDemoBrand,
    activateBwsPartner,
    activateAgencyAdmin,
    activateTalentPartner,
    activateOnboardingBrand,
    authMode,
    setEnvironment,
  } = useApp();
  const { shellMode, setTheme } = useTheme();
  const [showForm, setShowForm] = useState(false);
  const [appSubmitted, setAppSubmitted] = useState(false);
  const [isDemo, setIsDemo] = useState(() => environmentMode() === 'demo');
  useEffect(() => subscribeEnvironment(() => setIsDemo(environmentMode() === 'demo')), []);

  const [agencies, setAgencies] = useState<TalentAgencyDto[]>([]);
  const [authBanner, setAuthBanner] = useState<{ tone: 'error' | 'info'; message: string } | null>(null);
  const [showAgencyOnboardModal, setShowAgencyOnboardModal] = useState(false);
  const [onboardSubmitting, setOnboardSubmitting] = useState(false);
  const [agencyForm, setAgencyForm] = useState({
    name: '',
    shortCode: '',
    region: 'United Kingdom & Europe' as TalentAgencyDto['region'],
    headquarters: 'London, UK',
    customLogoUrl: '',
    leadContactName: '',
    leadContactEmail: '',
    authorizedSignatory: '',
    initialTalentName: '',
    initialBrandName: '',
  });

  const loadAgencies = useCallback(async () => {
    try {
      const res = await fetchAgencies();
      setAgencies(res.agencies ?? []);
    } catch {
      // Fallback empty
    }
  }, []);

  useEffect(() => {
    void loadAgencies();
  }, [loadAgencies]);

  const [onboardingBrands, setOnboardingBrands] = useState<
    { brandId: string; businessName: string; category: string; track: string; status: string }[]
  >([]);
  useEffect(() => {
    void import('@/data/acquisitionStore').then((store) => {
      setOnboardingBrands(
        store.listOnboardings().map((o) => ({
          brandId: o.brandId,
          businessName: o.businessName,
          category: o.category,
          track: o.track,
          status: o.status,
        }))
      );
    });
  }, []);

  const handleAgencyLogin = async (agencyId: string) => {
    setAuthBanner(null);
    const res = await activateAgencyAdmin(agencyId, 'agency_admin');
    if (!res.ok) {
      setAuthBanner({ tone: 'error', message: res.error || 'Agency tenant cannot be entered yet.' });
    }
  };

  const handleTalentLogin = async (tal: AgencyTalentDto) => {
    setAuthBanner(null);
    const res = await activateTalentPartner(tal.id);
    if (!res.ok) {
      setAuthBanner({
        tone: 'error',
        message:
          res.error ||
          `${tal.name} requires Talent Dashboard access activation by their Agency Admin first.`,
      });
    }
  };

  const handleApprovePendingAgency = async (agencyId: string) => {
    setAuthBanner(null);
    try {
      await establishServerSession('Super Admin', 'talent_commerce');
      await activateAgency(agencyId);
      clearServerBearerToken();
      await loadAgencies();
      setAuthBanner({
        tone: 'info',
        message: 'Agency approved and activated by Super Admin. They can now manage staff and provision Talent portals.',
      });
    } catch (err) {
      setAuthBanner({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to activate agency.',
      });
    }
  };

  const handleAgencyOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardSubmitting(true);
    setAuthBanner(null);
    try {
      const res = await onboardAgency(agencyForm);
      setShowAgencyOnboardModal(false);
      setAgencyForm({
        name: '',
        shortCode: '',
        region: 'United Kingdom & Europe',
        headquarters: 'London, UK',
        customLogoUrl: '',
        leadContactName: '',
        leadContactEmail: '',
        authorizedSignatory: '',
        initialTalentName: '',
        initialBrandName: '',
      });
      await loadAgencies();
      setAuthBanner({
        tone: 'info',
        message: `${res.agency.name} onboarding submitted (Status: Pending Super Admin Approval).`,
      });
    } catch (err) {
      setAuthBanner({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Failed to submit agency onboarding.',
      });
    } finally {
      setOnboardSubmitting(false);
    }
  };

  const [portalAgencyFilter, setPortalAgencyFilter] = useState<string>('all');

  const activeAgencies = agencies.filter((a) => a.onboardingStatus === 'active');
  const pendingAgencies = agencies.filter((a) => a.onboardingStatus !== 'active');
  const totalPortfolioTalents = agencies.reduce((sum, ag) => sum + ag.talents.length, 0);
  const rosterCards = agencies.flatMap((ag) =>
    ag.talents
      .filter((tal) => tal.portalAccessStatus === 'active')
      .map((tal) => ({ ag, tal }))
  );
  const filteredRosterCards =
    portalAgencyFilter === 'all'
      ? rosterCards
      : rosterCards.filter(({ ag }) => ag.id === portalAgencyFilter);

  const demoSubset = DEMO_LOGIN_BRAND_IDS;
  const allBrands = [
    ...(isDemo
      ? ALL_DEMO_BRANDS.filter((b) => demoSubset.includes(b.id)).map((b) => ({
          id: b.id,
          name: b.name,
          nation: b.nation,
          category: b.category,
          signatory: b.signatory,
          track: b.track,
          contractStatus: b.contractStatus,
          fromApp: false as const,
        }))
      : []),
    ...approvedApplicationBrands.map((b) => ({
      id: b.id,
      name: b.name,
      nation: b.country,
      category: b.category,
      signatory: b.signatory,
      track: b.track,
      contractStatus: 'active' as const,
      fromApp: true as const,
    })),
  ];

  const canonicalFor = (id: string) => onboardingBrands.find((b) => b.brandId === id);

  const portalCards = [
    ...allBrands.map((b) => {
      const canonical = canonicalFor(b.id);
      return {
        id: b.id,
        name: b.name,
        nation: b.nation,
        category: b.category,
        signatory: b.signatory,
        track: b.track,
        contractStatus: b.contractStatus,
        canonical: !!canonical,
        onboardingStatus: canonical?.status,
      };
    }),
    ...onboardingBrands
      .filter((b) => !allBrands.some((a) => a.id === b.brandId))
      .map((b) => ({
        id: b.brandId,
        name: b.businessName,
        nation: '',
        category: b.category,
        signatory: '',
        track: b.track,
        contractStatus: 'pending',
        canonical: true,
        onboardingStatus: b.status,
      })),
  ];

  /* §DEMO LOGINS ARE DEMO-ONLY (2026-12-13, OWNER INSTRUCTION) — the one-click demo cards include a
     "Super Admin", so they must NEVER be reachable on the live hosts. They render only on the demo
     mirror; on `app` (and any other address) the secure email + password form is shown, whatever the
     mode says. This is belt-and-braces: `authMode` is already `real` on `app`, but a mode that ever
     resolved differently must not be able to expose a role-picker. */
  if (authMode === 'real' || !isDemoHost()) {
    return <RealSignIn />;
  }

  if (appSubmitted) {
    return (
      <ApplicationReceived
        onBack={() => {
          setAppSubmitted(false);
          setShowForm(false);
        }}
      />
    );
  }

  if (showForm) {
    return (
      <PartnerApplicationForm
        onBack={() => setShowForm(false)}
        onSubmitted={() => setAppSubmitted(true)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F8] dark:bg-black text-zinc-900 dark:text-zinc-100 flex flex-col">
      {/* Top Header */}
      <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#050506] px-4 lg:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLockup
            className="h-9 sm:h-10 w-auto"
            alt={`${BRAND_NAME} — Global Brands. UK Distribution. Smarter Growth.`}
          />
        </div>

        <div className="flex items-center gap-2">
          {/* §DEMO (2026-12-03) — the website is the marketing homepage; the login
              screen is the platform entry. A link lets visitors see the public site
              without signing in. */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setEnvironment('home');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-[#FF6A00] hover:text-[#FF6A00] bg-zinc-50 dark:bg-zinc-900 transition-colors cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>View the website</span>
          </a>
          <button
            type="button"
            onClick={() => setTheme(shellMode === 'dark' ? 'brand-light' : 'brand-dark')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600 bg-zinc-50 dark:bg-zinc-900 transition-colors cursor-pointer"
          >
            {shellMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#FF6A00]" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-black" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 lg:px-8 py-10 space-y-10">
        {/* Intro */}
        <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1.5">
              {COMPANY_LEGAL_NAME_UPPER} · AMAZON UK 1P PLATFORM
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-black dark:text-white">
              Unified Platform, Agency Studios &amp; Partner Portals
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
              Operate Mercenta across Core Wholesale, BWS, and Global Talent Agencies — with strict agency onboarding, team management, and tenant-pinned brand isolation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAgencyOnboardModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#FF6A00] bg-white dark:bg-[#0B0B0D] text-black dark:text-white hover:bg-[#FF6A00] hover:text-black transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Onboard Talent Agency</span>
            </button>
          </div>
        </div>

        {authBanner && (
          <div
            className={`p-3.5 border text-xs flex items-center justify-between gap-3 ${
              authBanner.tone === 'error'
                ? 'border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300'
                : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {authBanner.tone === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{authBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthBanner(null)}
              className="font-mono text-[11px] underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Unified Super Admin & Staff Console */}
        <section aria-labelledby="core-ops-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Lock className="w-3.5 h-3.5 text-[#FF6A00]" />
              <h2 id="core-ops-heading">Mercenta Operations Console (All Verticals)</h2>
            </div>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Core · BWS · Multi-Agency Talent
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {OPS_LOGINS.map((login) => {
              const Icon = login.icon;
              return (
                <button
                  key={login.label}
                  type="button"
                  onClick={() => signIn(login.environment, login.role, 'core')}
                  className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] p-5 text-left transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#FF6A00]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-black dark:text-white">
                        {login.label}
                      </h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                        {login.description}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#FF6A00] transition-colors shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Global Talent Agency Admin Studios */}
        <section aria-labelledby="agency-admin-heading" className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6A00]" />
              <h2 id="agency-admin-heading">
                Global Talent Agency Admin Portals ({activeAgencies.length} Active Agencies)
              </h2>
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Agencies manage talent onboarding, design &amp; marketing teams, Amazon UK stores &amp; merch
            </span>
          </div>

          {pendingAgencies.length > 0 && (
            <div className="space-y-2">
              {pendingAgencies.map((ag) => (
                <div
                  key={ag.id}
                  className="bg-amber-500/5 border border-amber-500/40 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <AgencyLogo
                      variant={ag.logoVariant}
                      shortCode={ag.shortCode}
                      agencyName={ag.name}
                      customLogoUrl={ag.customLogoUrl}
                      accentHex={ag.accentHex}
                      size="sm"
                    />
                    <div>
                      <div className="text-xs font-semibold text-black dark:text-white">
                        {ag.name} — Awaiting Mercenta Onboarding Activation
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        HQ: {ag.headquarters} · Lead: {ag.leadContactName}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleAgencyLogin(ag.id)}
                      className="px-2.5 py-1.5 text-[11px] border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 cursor-pointer"
                    >
                      Test Lock
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleApprovePendingAgency(ag.id)}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] cursor-pointer"
                    >
                      Approve &amp; Activate Agency (Super Admin)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeAgencies.map((ag) => (
              <button
                key={ag.id}
                type="button"
                onClick={() => void handleAgencyLogin(ag.id)}
                className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00] p-4 text-left transition-colors group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <AgencyLogo
                      variant={ag.logoVariant}
                      shortCode={ag.shortCode}
                      agencyName={ag.name}
                      customLogoUrl={ag.customLogoUrl}
                      accentHex={ag.accentHex}
                      size="sm"
                    />
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                      Agency Admin
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-black dark:text-white leading-snug">
                    {ag.name}
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {ag.headquarters}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2">
                    {ag.talents.length} Portfolio Talents ({ag.talents.filter((t) => t.portalAccessStatus === 'active').length} Active Portals) · {ag.teamMembers.length} Staff
                  </p>
                </div>
                <div className="flex items-center gap-1 mt-3 text-xs text-[#FF6A00] font-semibold">
                  <span>Enter {ag.shortCode} Agency Studio</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Talent Partner Portals (Provisioned by Agencies) */}
        <section aria-labelledby="talent-partners-heading" className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Users className="w-3.5 h-3.5 text-[#FF6A00]" />
              <h2 id="talent-partners-heading">
                Active Talent Partner Portals ({rosterCards.length} Live Portals · {totalPortfolioTalents} Total Roster Talents)
              </h2>
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={portalAgencyFilter}
                onChange={(e) => setPortalAgencyFilter(e.target.value)}
                aria-label="Filter Talent Partner Portals by Agency"
                className="px-2.5 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-zinc-900 dark:text-white"
              >
                <option value="all">All Agencies ({rosterCards.length} active portals)</option>
                {agencies.map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.shortCode} — {ag.name} ({ag.talents.length} portfolio)
                  </option>
                ))}
              </select>
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="w-3 h-3" />
                Access Provisioned Exclusively by Talent Agency
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredRosterCards.map(({ ag, tal }) => {
              const active = tal.portalAccessStatus === 'active' && ag.onboardingStatus === 'active';
              const initials =
                tal.name
                  .replace(/[^a-zA-Z0-9\s]/g, '')
                  .trim()
                  .split(/\s+/)
                  .map((w) => w[0] ?? '')
                  .join('')
                  .slice(0, 2)
                  .toUpperCase() || 'T';
              return (
                <button
                  key={tal.id}
                  type="button"
                  onClick={() => void handleTalentLogin(tal)}
                  className={`bg-white dark:bg-[#0B0B0D] border p-4 text-left transition-colors group cursor-pointer ${
                    active
                      ? 'border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00]'
                      : 'border-zinc-200/80 dark:border-zinc-800/80 opacity-85 hover:border-amber-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TalentAvatar
                        talent={{
                          id: tal.id,
                          name: tal.name,
                          portraitUrl: tal.portraitUrl || undefined,
                          monogramInitials: initials,
                          monogramAccent: active ? '#FF6A00' : '#27272A',
                        }}
                        size="sm"
                        className="rounded-full"
                      />
                      <AgencyLogo
                        variant={ag.logoVariant}
                        shortCode={ag.shortCode}
                        agencyName={ag.name}
                        customLogoUrl={ag.customLogoUrl}
                        accentHex={ag.accentHex}
                        size="sm"
                      />
                    </div>
                    <span
                      className={`text-[10px] font-mono uppercase px-1.5 py-0.5 border shrink-0 ${
                        active
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {active ? 'Active Access' : 'Awaiting Agency Grant'}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-black dark:text-white leading-snug">
                    {tal.name}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {tal.brandNames.join(' · ')}
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1.5">
                    {tal.vertical} · {tal.ukOpportunityType}
                  </p>
                  <div className="flex items-center gap-1 mt-3 text-xs text-[#FF6A00] font-semibold">
                    <span>{active ? 'Open Talent Store & Approvals' : 'Verify Agency Grant'}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* BWS Partner Portals — §OWNER RULE (2026-12-05): THIS LIST IS SAMPLE
            DATA, so it obeys the ONE data-mode switch (src/config/environment.ts):
            it renders on the DEMO address and is NEVER shown on the live platform
            (app.mercenta.co.uk) — exactly as the Core brand list drops to zero in
            live. Before this it was rendered unconditionally, so the live platform
            listed three "demo tenants". */}
        {isDemo && (
        <section aria-labelledby="bws-partners-heading" className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-8">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Wine className="w-3.5 h-3.5 text-[#FF6A00]" />
              <h2 id="bws-partners-heading">BWS Partner Portals (3 Demo Tenants)</h2>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Globe2 className="w-3 h-3" />
              Tenant-Pinned BWS Portal
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {BWS_DEMO_PARTNERS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => activateBwsPartner(b.id)}
                className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00] p-4 text-left transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">{nationFlag(b.nation)}</span>
                  <span className="text-[11px] font-mono font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider truncate">
                    {b.category}
                  </span>
                  <span className="ml-auto text-[11px] font-mono text-[#FF6A00]">
                    {b.vendorCode}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-black dark:text-white leading-snug">
                  {b.name}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {b.nation} · BWS Partner Portal
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2">
                  {b.pathway}
                </p>
                <div className="flex items-center gap-1 mt-3 text-xs text-[#FF6A00] font-semibold">
                  Enter BWS Partner Portal
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </section>
        )}

        {/* Core Brand Partner Portals */}
        <section aria-label="Core Brand Partner Portals" className="space-y-4 border-t border-zinc-200 dark:border-zinc-800 pt-8">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Building2 className="w-3.5 h-3.5 text-[#FF6A00]" />
              Core Brand Partner Portals ({portalCards.length} tenants)
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Globe2 className="w-3 h-3" />
              Tenant-Pinned Core Portal
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {portalCards.map((brand) => (
              <button
                key={brand.id}
                type="button"
                onClick={() =>
                  brand.canonical
                    ? activateOnboardingBrand(brand.id)
                    : activateDemoBrand(brand.id)
                }
                className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 hover:border-[#FF6A00] p-4 text-left transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xl">{nationFlag(brand.nation)}</span>
                  <span className="text-[11px] font-mono font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider truncate">
                    {brand.category}
                  </span>
                  {brand.canonical && (
                    <span className="ml-auto text-[11px] font-mono font-medium text-[#FF6A00] uppercase tracking-wider">
                      Onboarding
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-black dark:text-white leading-snug">
                  {brand.name}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {[brand.nation, brand.signatory].filter(Boolean).join(' · ') || 'Details pending'}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed capitalize">
                  {brand.canonical
                    ? `${brand.onboardingStatus?.replace(/_/g, ' ')} · onboarding record`
                    : `${brand.track.replace(/_/g, ' ')} · contract ${brand.contractStatus.replace(/_/g, ' ')}`}
                </p>
                <div className="flex items-center gap-1 mt-3 text-xs text-[#FF6A00] font-semibold">
                  Enter Core Brand Portal
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Internal Vertical Ops Studios + Partner Application */}
        <section className="border-t border-zinc-200 dark:border-zinc-800 pt-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => signIn('admin', 'Super Admin', 'bws')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] text-xs font-semibold text-black dark:text-white cursor-pointer"
            >
              <Wine className="w-3.5 h-3.5 text-[#FF6A00]" />
              <span>BWS Ops Studio (22 Modules)</span>
            </button>
            <button
              type="button"
              onClick={() => signIn('admin', 'Super Admin', 'talent_commerce')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] hover:border-[#FF6A00] text-xs font-semibold text-black dark:text-white cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#FF6A00]" />
              <span>Talent Ops Studio (Super Admin)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white text-xs font-semibold px-5 py-2.5 transition-colors cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            Request Brand Partner Access
          </button>
        </section>
      </main>

      {/* Agency-First Onboarding Modal */}
      {showAgencyOnboardModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleAgencyOnboardSubmit(e)}
            className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                  AGENCY-FIRST TALENT COMMERCE ONBOARDING
                </div>
                <h3 className="text-lg font-bold text-black dark:text-white mt-0.5">
                  Onboard Your Talent Agency to Mercenta
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Talent agencies onboard directly to manage design &amp; marketing teams and grant Talent Dashboard access to signed artists/creators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAgencyOnboardModal(false)}
                className="p-1 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Agency Legal Name *</label>
                <input
                  required
                  value={agencyForm.name}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Endeavor / IMG UK"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Agency Code *</label>
                <input
                  required
                  value={agencyForm.shortCode}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, shortCode: e.target.value.toUpperCase() }))}
                  placeholder="e.g. IMG"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Region</label>
                <select
                  value={agencyForm.region}
                  onChange={(e) =>
                    setAgencyForm((f) => ({ ...f, region: e.target.value as TalentAgencyDto['region'] }))
                  }
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                >
                  <option value="United Kingdom & Europe">United Kingdom &amp; Europe</option>
                  <option value="North America">North America</option>
                  <option value="Africa">Africa</option>
                  <option value="Asia-Pacific">Asia-Pacific</option>
                  <option value="Global">Global</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Headquarters *</label>
                <input
                  required
                  value={agencyForm.headquarters}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, headquarters: e.target.value }))}
                  placeholder="e.g. London · Chiswick Park"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Agency Admin Lead Name *</label>
                <input
                  required
                  value={agencyForm.leadContactName}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, leadContactName: e.target.value }))}
                  placeholder="Commercial Director name"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Agency Admin Email *</label>
                <input
                  type="email"
                  required
                  value={agencyForm.leadContactEmail}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, leadContactEmail: e.target.value }))}
                  placeholder="commercial@agency.com"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Agency Logo Image URL (Optional — uses vector wordmark if blank)
                </label>
                <input
                  value={agencyForm.customLogoUrl}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, customLogoUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Initial Roster Talent</label>
                <input
                  value={agencyForm.initialTalentName}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, initialTalentName: e.target.value }))}
                  placeholder="e.g. Emma Raducanu"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Initial UK Brand / Store</label>
                <input
                  value={agencyForm.initialBrandName}
                  onChange={(e) => setAgencyForm((f) => ({ ...f, initialBrandName: e.target.value }))}
                  placeholder="e.g. Raducanu Studio"
                  className="w-full px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setShowAgencyOnboardModal(false)}
                className="px-4 py-2 text-xs border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={onboardSubmitting}
                className="px-5 py-2 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] disabled:opacity-50 cursor-pointer"
              >
                {onboardSubmitting ? 'Submitting Application...' : 'Submit Agency Onboarding'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

