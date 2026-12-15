import type { PlatformAccountRow } from '@/lib/api/platformClient';
import {
  ConsoleTable,
  EmptyStateBlock,
  ErrorStateBlock,
  InlineStatus,
  LoadingRows,
  MetricStrip,
  PageHeader,
  type ConsoleColumn,
} from '@/next/components/ConsolePrimitives';
import { SectionCard } from '@/next/components/ConsoleCharts';

export type AccountFilter = 'all' | 'awaiting' | 'approved';

export interface AdminAccountsViewProps {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** The Supabase project this list really comes from (stated, never assumed). */
  projectRef: string | null;
  rows: PlatformAccountRow[];
  totalAccounts: number;
  query: string;
  onQueryChange: (next: string) => void;
  filter: AccountFilter;
  onFilterChange: (next: AccountFilter) => void;
  /** The account whose decision is being saved right now (its buttons are disabled). */
  busyUserId: string | null;
  /** The account the operator has chosen to decide on, and which decision. */
  pendingUserId: string | null;
  pendingApprove: boolean;
  reason: string;
  onReasonChange: (next: string) => void;
  onStartDecision: (userId: string, approve: boolean) => void;
  onCancelDecision: () => void;
  onConfirmDecision: () => void;
  /** The honest outcome of the last decision, including a partial one. */
  notice: string | null;
}

const MIN_REASON_LENGTH = 4;

export function AdminAccountsView({
  loading,
  error,
  onRetry,
  projectRef,
  rows,
  totalAccounts,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  busyUserId,
  pendingUserId,
  pendingApprove,
  reason,
  onReasonChange,
  onStartDecision,
  onCancelDecision,
  onConfirmDecision,
  notice,
}: AdminAccountsViewProps) {
  const approvedCount = rows.filter((r) => r.approved).length;
  const awaitingCount = rows.length - approvedCount;
  const brandCount = new Set(rows.map((r) => r.tenantId).filter(Boolean)).size;

  const columns: ConsoleColumn<PlatformAccountRow>[] = [
    {
      key: 'email',
      header: 'Account',
      mobilePrimary: true,
      render: (row) => (
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-zinc-950 truncate">
            {row.email ?? '(no e-mail on the account)'}
          </div>
          <div className="font-mono text-[11px] text-zinc-500 truncate">{row.id}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Access',
      render: (row) => (
        <div className="min-w-0">
          <InlineStatus label={row.role} tone="info" />
          <div className="font-mono text-[11px] text-zinc-500 truncate">
            {row.tenantId ?? 'no brand binding'}
          </div>
        </div>
      ),
    },
    {
      key: 'approved',
      header: 'Status',
      render: (row) =>
        row.approved ? (
          <InlineStatus label="Approved" tone="success" dataStatus="approved" />
        ) : (
          <InlineStatus label="Awaiting approval" tone="warning" dataStatus="awaiting" />
        ),
    },
    {
      key: 'lastSignInAt',
      header: 'Last sign-in',
      render: (row) => (
        <span className="font-mono text-[12px] text-zinc-600 whitespace-nowrap">
          {row.lastSignInAt ? new Date(row.lastSignInAt).toLocaleString() : 'Never'}
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'Decision',
      render: (row) => {
        const busy = busyUserId === row.id;
        const pending = pendingUserId === row.id;
        if (pending) {
          return (
            <div className="flex flex-col gap-2 min-w-[220px]">
              <label className="text-[11px] text-zinc-600" htmlFor={`account-reason-${row.id}`}>
                Reason ({pendingApprove ? 'approving' : 'revoking'}) — recorded in the audit log
              </label>
              <input
                id={`account-reason-${row.id}`}
                type="text"
                value={reason}
                onChange={(e) => onReasonChange(e.target.value)}
                placeholder="e.g. verified brand contact"
                className="w-full border border-zinc-300 bg-white px-2.5 py-1.5 text-[12px] text-zinc-950"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onConfirmDecision}
                  disabled={busy || reason.trim().length < MIN_REASON_LENGTH}
                  className={
                    pendingApprove
                      ? 'px-3 py-1.5 bg-zinc-950 text-white text-[12px] font-medium hover:bg-zinc-800 disabled:opacity-40'
                      : 'px-3 py-1.5 border border-red-200 text-red-700 text-[12px] font-medium hover:bg-red-50 disabled:opacity-40'
                  }
                >
                  {busy ? 'Saving…' : pendingApprove ? 'Confirm approval' : 'Confirm revocation'}
                </button>
                <button
                  type="button"
                  onClick={onCancelDecision}
                  disabled={busy}
                  className="px-3 py-1.5 border border-zinc-300 text-[12px] disabled:opacity-40"
                >
                  Cancel
                </button>
              </div>
            </div>
          );
        }
        return row.approved ? (
          <button
            type="button"
            onClick={() => onStartDecision(row.id, false)}
            disabled={busy}
            className="px-3 py-1.5 border border-red-200 text-red-700 text-[12px] font-medium hover:bg-red-50 disabled:opacity-40"
          >
            Revoke access
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartDecision(row.id, true)}
            disabled={busy}
            className="px-3 py-1.5 bg-zinc-950 text-white text-[12px] font-medium hover:bg-zinc-800 disabled:opacity-40"
          >
            Approve
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts & Access"
        description="Who may enter the Mercenta platform. App access is restricted to approved accounts only: an account without approval is refused at sign-in, not merely hidden. Every approval and revocation is recorded in the audit log with its reason."
        meta={
          <>
            <span>{loading ? 'Loading accounts…' : `${totalAccounts} accounts`}</span>
            <span>{approvedCount} approved · {awaitingCount} awaiting</span>
            {projectRef && <span className="font-mono">project {projectRef}</span>}
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search e-mail, role, brand…"
              aria-label="Search accounts"
              className="w-60 px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px] text-zinc-950"
            />
            <select
              value={filter}
              onChange={(e) => onFilterChange(e.target.value as AccountFilter)}
              aria-label="Filter by approval state"
              className="px-2.5 py-1.5 border border-zinc-300 bg-white text-[12px] text-zinc-950"
            >
              <option value="all">All accounts</option>
              <option value="awaiting">Awaiting approval</option>
              <option value="approved">Approved</option>
            </select>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className="px-3 py-1.5 border border-zinc-300 text-[12px] disabled:opacity-40"
            >
              Refresh
            </button>
          </div>
        }
      />

      {error && <ErrorStateBlock message={error} onRetry={onRetry} />}

      {notice && (
        <div
          role="status"
          className="border border-zinc-300 bg-zinc-50 px-3 py-2 text-[12px] text-zinc-800"
        >
          {notice}
        </div>
      )}

      <MetricStrip
        loading={loading}
        columns={4}
        items={[
          {
            id: 'accounts-total',
            label: 'Accounts',
            value: String(totalAccounts),
            context: 'In this project',
            active: filter === 'all',
            onClick: () => onFilterChange('all'),
          },
          {
            id: 'accounts-approved',
            label: 'Approved',
            value: String(approvedCount),
            context: 'May sign in',
            active: filter === 'approved',
            onClick: () => onFilterChange(filter === 'approved' ? 'all' : 'approved'),
          },
          {
            id: 'accounts-awaiting',
            label: 'Awaiting approval',
            value: String(awaitingCount),
            context: awaitingCount > 0 ? 'Refused at sign-in until approved' : 'Nothing waiting',
            active: filter === 'awaiting',
            onClick: () => onFilterChange(filter === 'awaiting' ? 'all' : 'awaiting'),
          },
          {
            id: 'accounts-brands',
            label: 'Brand bindings',
            value: String(brandCount),
            context: 'Accounts tied to one brand',
            onClick: () => onFilterChange('all'),
          },
        ]}
      />

      <SectionCard
        title="Platform accounts"
        description={`Showing ${rows.length} of ${totalAccounts} accounts. An approval or revocation needs a reason and writes one audit entry.`}
      >
        {loading ? (
          <LoadingRows rows={6} label="Loading accounts…" />
        ) : rows.length === 0 ? (
          <EmptyStateBlock
            title="No accounts match"
            description="Clear the search or the approval filter to see every account in this project."
            actionLabel="Reset filters"
            onAction={() => {
              onQueryChange('');
              onFilterChange('all');
            }}
          />
        ) : (
          <ConsoleTable
            rows={rows}
            columns={columns}
            rowKey={(row) => row.id}
            testId="admin-accounts-table"
          />
        )}
      </SectionCard>
    </div>
  );
}

