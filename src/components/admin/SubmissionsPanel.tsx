/**
 * §STAGE 2 (2026-12-07, OWNER INSTRUCTION) — THE PUBLIC SUBMISSIONS, IN THE PLATFORM.
 *
 * The public shop-front collects TWO kinds of submission:
 *   · a brand's "Request Partner Access" application  → the `applications` table;
 *   · an "Explore UK Market Fit" pre-audit assessment  → the `preaudit_assessments` table.
 *
 * This panel shows the SECOND of those (the pre-audit assessments) as REAL rows read from Supabase
 * through the staff-only `platform-submissions` function. The FIRST (the partner applications) is
 * shown by the Applications tab itself, which is now fed the same real rows — so the two are never
 * shown twice.
 *
 * It is HONEST about its state: while loading it says so; on a failed read it says so; with no
 * submissions it says so. It never renders a fabricated row.
 */
import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck, RefreshCw } from 'lucide-react';
import { NoticeBanner, SectionCard } from '@/next/components/ConsoleCharts';
import { LoadingRows } from '@/next/components/ConsolePrimitives';
import { fetchSubmissions, type SubmissionPreAuditRow } from '@/lib/api/platformClient';

function when(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function PreAuditRow({ row }: { row: SubmissionPreAuditRow }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
      <div className="space-y-0.5">
        <div className="text-[13px] font-semibold text-zinc-950">{row.id}</div>
        <div className="text-[11px] text-zinc-600">
          Tenant <span className="font-mono">{row.tenant_id}</span>
          {row.brand_id ? <> · Brand <span className="font-mono">{row.brand_id}</span></> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-medium text-zinc-700">
          {row.status ?? 'unknown'}
        </span>
        <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-zinc-600">
          {row.qualification ?? '—'}
        </span>
        <span className="text-zinc-500">{when(row.created_at)}</span>
      </div>
    </div>
  );
}

export function SubmissionsPanel({ compact = false }: { compact?: boolean }) {
  const query = useQuery({
    queryKey: ['platform-submissions'],
    queryFn: fetchSubmissions,
    staleTime: 30_000,
  });

  const preAudit = query.data?.preauditAssessments ?? [];

  return (
    <SectionCard
      title={`Explore UK Market Fit — Pre-Audit Submissions (${preAudit.length})`}
      description="Assessments started by visitors on the public shop-front, read live from the database."
      actions={
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      }
    >
      {query.isLoading ? (
        <LoadingRows rows={compact ? 2 : 4} label="Loading pre-audit submissions…" />
      ) : query.isError ? (
        <NoticeBanner
          tone="danger"
          message="The submissions could not be read just now. Nothing is being shown rather than showing an incomplete list — try Refresh."
        />
      ) : preAudit.length === 0 ? (
        <div className="flex items-center gap-2 text-[13px] text-zinc-600 py-4">
          <ClipboardCheck className="w-4 h-4 text-zinc-400" />
          <span>No pre-audit submissions yet.</span>
        </div>
      ) : (
        <div className="space-y-2">
          {preAudit.slice(0, compact ? 3 : 25).map((row) => (
            <PreAuditRow key={row.id} row={row} />
          ))}
        </div>
      )}
    </SectionCard>
  );
}
