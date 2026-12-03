import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Globe2,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import {
  addAgencyTalent,
  addAgencyTeamMember,
  setTalentPortalAccess,
  updateAgencyTeamMember,
  type AgencyTalentDto,
  type TalentAgencyDto,
} from '@/lib/api/platformClient';
import type { AgencyTeamRole } from '@/lib/auth/rbac';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';
import { TalentAvatar } from '@/components/talent/common/TalentAvatar';
import { Modal } from '@/components/talent/common/Modal';

interface AgencyTeamAccessViewProps {
  activeAgency: TalentAgencyDto | null;
  allAgencies: TalentAgencyDto[];
  isSuperAdmin: boolean;
  onSelectAgencyId?: (agencyId: string) => void;
  onAgenciesUpdated: () => Promise<void>;
}

const TEAM_ROLE_LABELS: Record<AgencyTeamRole, string> = {
  agency_admin: 'Agency Admin',
  design_team: 'Design Team',
  marketing_team: 'Marketing Team',
  talent_manager: 'Talent Manager',
};

const PORTAL_STATUS_STYLE: Record<AgencyTalentDto['portalAccessStatus'], string> = {
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  invited: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  unprovisioned: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700',
  revoked: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
};

export const AgencyTeamAccessView: React.FC<AgencyTeamAccessViewProps> = ({
  activeAgency,
  allAgencies,
  isSuperAdmin,
  onSelectAgencyId,
  onAgenciesUpdated,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add Team Member Form
  const [memberOpen, setMemberOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<AgencyTeamRole>('design_team');
  const [memberDept, setMemberDept] = useState('Merchandise & Brand Design');

  // Add Talent to Roster Form
  const [talentOpen, setTalentOpen] = useState(false);
  const [talentName, setTalentName] = useState('');
  const [talentBrand, setTalentBrand] = useState('');
  const [talentVertical, setTalentVertical] = useState<AgencyTalentDto['vertical']>('Digital Creators');
  const [talentMarket, setTalentMarket] = useState('United Kingdom');
  const [talentRoleSummary, setTalentRoleSummary] = useState('');
  const [talentOppSummary, setTalentOppSummary] = useState('');
  const [grantNow, setGrantNow] = useState(true);

  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterStatusFilter, setRosterStatusFilter] = useState<'all' | 'active' | 'unprovisioned'>('all');

  const activeAgenciesList = useMemo(
    () => allAgencies.filter((a) => a.onboardingStatus === 'active'),
    [allAgencies]
  );

  const filteredRosterTalents = useMemo(() => {
    if (!activeAgency) return [];
    const q = rosterSearch.trim().toLowerCase();
    return activeAgency.talents.filter((t) => {
      const matchStatus =
        rosterStatusFilter === 'all' ||
        (rosterStatusFilter === 'active' && t.portalAccessStatus === 'active') ||
        (rosterStatusFilter === 'unprovisioned' && t.portalAccessStatus !== 'active');
      const matchQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.vertical.toLowerCase().includes(q) ||
        t.brandNames.some((b) => b.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [activeAgency, rosterSearch, rosterStatusFilter]);

  if (!activeAgency) {
    return (
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-8 text-center text-xs text-zinc-500">
        Loading active agency workspace…
      </div>
    );
  }

  const provisionedCount = activeAgency.talents.filter((t) => t.portalAccessStatus === 'active').length;

  const handleToggleTalentAccess = async (talent: AgencyTalentDto) => {
    const nextStatus = talent.portalAccessStatus === 'active' ? 'revoked' : 'active';
    setBusyId(talent.id);
    setError(null);
    setNotice(null);
    try {
      await setTalentPortalAccess(activeAgency.id, talent.id, nextStatus);
      await onAgenciesUpdated();
      setNotice(
        nextStatus === 'active'
          ? `Granted Talent Dashboard access to ${talent.name}. They can now sign in and review their Amazon UK store and merchandise.`
          : `Revoked Talent Dashboard access for ${talent.name}. Portal login is now gated.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update talent portal access');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleMemberStatus = async (memberId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    setBusyId(memberId);
    setError(null);
    try {
      await updateAgencyTeamMember(activeAgency.id, memberId, { status: nextStatus });
      await onAgenciesUpdated();
      setNotice(`Updated team member status to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update team member');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) return;
    setBusyId('add-member');
    setError(null);
    try {
      await addAgencyTeamMember(activeAgency.id, {
        fullName: memberName.trim(),
        email: memberEmail.trim(),
        teamRole: memberRole,
        department: memberDept.trim() || undefined,
      });
      await onAgenciesUpdated();
      setMemberName('');
      setMemberEmail('');
      setMemberOpen(false);
      setNotice(`Added ${memberName.trim()} (${TEAM_ROLE_LABELS[memberRole]}) to ${activeAgency.shortCode} team.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to invite team member');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddTalent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!talentName.trim() || !talentBrand.trim()) return;
    setBusyId('add-talent');
    setError(null);
    try {
      await addAgencyTalent(activeAgency.id, {
        name: talentName.trim(),
        brandName: talentBrand.trim(),
        vertical: talentVertical,
        primaryMarket: talentMarket.trim() || 'United Kingdom',
        roleSummary: talentRoleSummary.trim() || `${talentVertical} · Amazon UK Licensing`,
        ukOpportunitySummary:
          talentOppSummary.trim() ||
          `Direct-to-consumer Amazon.co.uk storefront expansion & Prime apparel capsule for ${talentBrand.trim()}.`,
        grantAccessNow: grantNow,
      });
      await onAgenciesUpdated();
      setTalentName('');
      setTalentBrand('');
      setTalentRoleSummary('');
      setTalentOppSummary('');
      setTalentOpen(false);
      setNotice(`Added ${talentName.trim()} to ${activeAgency.shortCode} roster.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add talent');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Optional Super Admin Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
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
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-sans uppercase tracking-wider text-[#FF6A00] font-semibold">
                {activeAgency.shortCode} Agency Admin Workspace
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                <span>· Powered by Mercenta</span>
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mt-0.5">
              Agency Team &amp; Talent Portal Access
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              {activeAgency.name} ({activeAgency.headquarters}) · Add internal Design/Marketing teams and explicitly provision Talent Dashboard access.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSuperAdmin && onSelectAgencyId && (
            <select
              value={activeAgency.id}
              onChange={(e) => onSelectAgencyId(e.target.value)}
              aria-label="Switch Active Agency Tenant"
              className="px-3 py-2 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] text-zinc-900 dark:text-white font-medium"
            >
              {activeAgenciesList.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.shortCode} — {ag.name} ({ag.talents.length} talents)
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setMemberOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-black hover:bg-[#FF6A00] dark:hover:bg-[#FF6A00] hover:text-white transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Agency Team Member</span>
          </button>
          <button
            type="button"
            onClick={() => setTalentOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#FF6A00] hover:bg-[#E55F00] text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Talent to Roster</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] font-mono underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-900 dark:text-red-200 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-[11px] font-mono underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Agency Scope & Onboarding Policy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-4">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-zinc-500">
            <span>Agency Roster</span>
            <Users className="w-3.5 h-3.5 text-[#FF6A00]" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white mt-1">
            {activeAgency.talents.length}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {provisionedCount} with active Talent Dashboard access
          </p>
        </div>

        <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 p-4">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase text-zinc-500">
            <span>Internal Agency Seats</span>
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A00]" />
          </div>
          <p className="text-2xl font-bold font-mono-tabular text-zinc-900 dark:text-white mt-1">
            {activeAgency.teamMembers.length}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Authorized Signatory: {activeAgency.authorizedSignatory}
          </p>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-700 dark:text-zinc-300 font-semibold">
            <Lock className="w-3.5 h-3.5 text-[#FF6A00]" />
            <span>Tenant &amp; Access Boundary</span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
            Talents do not self-onboard. {activeAgency.shortCode} controls which talents access the Talent Dashboard, while Mercenta wholesale pricing, commissions, and SP-API keys stay separated.
          </p>
        </div>
      </div>

      {/* Section 1: Talent Roster & Portal Access Provisioning */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Talent Roster &amp; Portal Access Grants ({activeAgency.talents.length})
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Grant or revoke a talent&apos;s ability to enter their live Amazon UK Storefront &amp; Concept Approval portal.
            </p>
          </div>
          <span className="text-[11px] font-mono text-zinc-500">
            {activeAgency.region} · {activeAgency.headquarters}
          </span>
        </div>

        <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              placeholder={`Filter ${activeAgency.talents.length} ${activeAgency.shortCode} talents by name, vertical, or brand...`}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${activeAgency.talents.length})` },
                { id: 'active', label: `Portal Active (${provisionedCount})` },
                { id: 'unprovisioned', label: `Roster Only (${activeAgency.talents.length - provisionedCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRosterStatusFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  rosterStatusFilter === f.id
                    ? 'bg-[#FF6A00] text-white'
                    : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[680px] overflow-y-auto">
          {filteredRosterTalents.map((talent) => {
            const isActiveAccess = talent.portalAccessStatus === 'active';
            const initials = talent.name
              .replace(/[^a-zA-Z0-9\s]/g, '')
              .trim()
              .split(/\s+/)
              .map((w) => w[0] ?? '')
              .join('')
              .slice(0, 2)
              .toUpperCase() || 'T';
            return (
              <div
                key={talent.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/30 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <TalentAvatar
                    talent={{
                      id: talent.id,
                      name: talent.name,
                      portraitUrl: talent.portraitUrl || undefined,
                      monogramInitials: initials,
                      monogramAccent: isActiveAccess ? '#FF6A00' : '#27272A',
                    }}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                        {talent.name}
                      </h3>
                      <span className="text-[11px] font-mono text-zinc-500">
                        {talent.vertical} · {talent.primaryMarket}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 border font-semibold ${PORTAL_STATUS_STYLE[talent.portalAccessStatus]}`}
                      >
                        {talent.portalAccessStatus === 'active'
                          ? 'Portal Active'
                          : talent.portalAccessStatus === 'revoked'
                            ? 'Access Revoked'
                            : 'Not Provisioned'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                      {talent.roleSummary}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3 h-3 text-[#FF6A00]" />
                        Brands: <strong className="text-zinc-800 dark:text-zinc-200">{talent.brandNames.join(', ')}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Globe2 className="w-3 h-3 text-zinc-400" />
                        {talent.ukOpportunityType}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === talent.id}
                    onClick={() => void handleToggleTalentAccess(talent)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                      isActiveAccess
                        ? 'bg-white dark:bg-zinc-950 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800 hover:bg-red-50'
                        : 'bg-[#FF6A00] text-white border-[#FF6A00] hover:bg-[#E55F00]'
                    }`}
                  >
                    {isActiveAccess ? (
                      <>
                        <UserX className="w-3.5 h-3.5" />
                        <span>Revoke Portal Access</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Grant Talent Dashboard Access</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: Internal Agency Team Members */}
      <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Internal Agency Team Roster ({activeAgency.teamMembers.length})
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Designers, marketing leads, and talent managers authorized to manage merchandise &amp; Amazon UK storefronts for {activeAgency.shortCode}.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-4">Team Member</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Agency Role</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {activeAgency.teamMembers.map((member) => (
                <tr key={member.id}>
                  <td className="py-3 px-4 font-semibold text-zinc-900 dark:text-white">
                    {member.fullName}
                  </td>
                  <td className="py-3 px-3 font-mono text-zinc-500">{member.email}</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-medium">
                      {TEAM_ROLE_LABELS[member.teamRole]}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-zinc-600 dark:text-zinc-400">{member.department}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-mono uppercase text-[11px] font-semibold ${
                        member.status === 'active'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-zinc-500'
                      }`}
                    >
                      {member.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      disabled={busyId === member.id}
                      onClick={() => void handleToggleMemberStatus(member.id, member.status)}
                      className="px-2.5 py-1 border border-zinc-300 dark:border-zinc-700 text-[11px] font-medium hover:border-[#FF6A00] cursor-pointer"
                    >
                      {member.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Team Member Modal */}
      <Modal
        open={memberOpen}
        onClose={() => setMemberOpen(false)}
        title={`Add ${activeAgency.shortCode} Team Member`}
        subtitle="Provision internal Creative Design, Brand Marketing, Talent Manager, or Agency Admin seat"
      >
        <form onSubmit={(e) => void handleAddTeamMember(e)} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="e.g. Hannah Reid"
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Work Email</label>
            <input
              type="email"
              required
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder={`name@${activeAgency.shortCode.toLowerCase()}.com`}
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Team Role</label>
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as AgencyTeamRole)}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              >
                <option value="design_team">Design Team</option>
                <option value="marketing_team">Marketing Team</option>
                <option value="talent_manager">Talent Manager</option>
                <option value="agency_admin">Agency Admin</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Department</label>
              <input
                type="text"
                value={memberDept}
                onChange={(e) => setMemberDept(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setMemberOpen(false)}
              className="px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'add-member'}
              className="px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold"
            >
              Add Team Member
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Talent to Agency Roster Modal */}
      <Modal
        open={talentOpen}
        onClose={() => setTalentOpen(false)}
        title={`Add Talent to ${activeAgency.shortCode} Roster`}
        subtitle="Creates the talent record, linked Amazon UK brand scope, and optional Talent Dashboard access grant"
      >
        <form onSubmit={(e) => void handleAddTalent(e)} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Talent Full Name</label>
              <input
                type="text"
                required
                value={talentName}
                onChange={(e) => setTalentName(e.target.value)}
                placeholder="e.g. Jude Bellingham"
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Brand / Line Name</label>
              <input
                type="text"
                required
                value={talentBrand}
                onChange={(e) => setTalentBrand(e.target.value)}
                placeholder="e.g. JB5 Official UK"
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Vertical</label>
              <select
                value={talentVertical}
                onChange={(e) => setTalentVertical(e.target.value as AgencyTalentDto['vertical'])}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              >
                <option value="Digital Creators">Digital Creators</option>
                <option value="Film & TV">Film &amp; TV</option>
                <option value="Sports">Sports</option>
                <option value="Music">Music</option>
                <option value="Podcasts & Media">Podcasts &amp; Media</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Primary Market</label>
              <input
                type="text"
                value={talentMarket}
                onChange={(e) => setTalentMarket(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">Role &amp; Franchise Summary</label>
            <input
              type="text"
              value={talentRoleSummary}
              onChange={(e) => setTalentRoleSummary(e.target.value)}
              placeholder="e.g. England International · Sportswear & Collector Merch"
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">UK Opportunity Summary</label>
            <textarea
              rows={2}
              value={talentOppSummary}
              onChange={(e) => setTalentOppSummary(e.target.value)}
              placeholder="Describe UK retail / Amazon.co.uk Brand Store expansion fit..."
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white"
            />
          </div>
          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={grantNow}
              onChange={(e) => setGrantNow(e.target.checked)}
              className="accent-[#FF6A00]"
            />
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">
              Grant Talent Dashboard access immediately upon creation
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setTalentOpen(false)}
              className="px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === 'add-talent'}
              className="px-4 py-2 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-semibold"
            >
              Add Talent to Roster
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
