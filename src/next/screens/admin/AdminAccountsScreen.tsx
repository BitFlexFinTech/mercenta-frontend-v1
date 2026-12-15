import { useEffect, useMemo, useState } from 'react';
import {
  fetchPlatformAccounts,
  setPlatformAccountApproval,
  type PlatformAccountRow,
} from '@/lib/api/platformClient';
import { AdminAccountsView, type AccountFilter } from './AdminAccountsView';

/**
 * §R37 (2026-12-15) — the Super Admin screen that GRANTS the approval.
 *
 * The enforcement (`R34`/`R35`) already refuses every unapproved account at sign-in. This screen is the
 * surface that sets the marker: it lists the accounts of the project this address really uses, and
 * approves or revokes one WITH a reason. Nothing is assumed about the outcome — the server reads the
 * account back, and a change that could not be audited is reported as exactly that.
 */
export function AdminAccountsScreen() {
  const [rows, setRows] = useState<PlatformAccountRow[] | null>(null);
  const [projectRef, setProjectRef] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AccountFilter>('all');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [pending, setPending] = useState<{ userId: string; approve: boolean } | null>(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    fetchPlatformAccounts()
      .then((res) => {
        if (cancelled) return;
        setRows(res.rows ?? []);
        setProjectRef(res.projectRef ?? null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load the platform accounts'
        );
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const filtered = useMemo(() => {
    const all = rows ?? [];
    const q = query.trim().toLowerCase();
    return all.filter((row) => {
      if (filter === 'approved' && !row.approved) return false;
      if (filter === 'awaiting' && row.approved) return false;
      if (q === '') return true;
      return (
        (row.email ?? '').toLowerCase().includes(q) ||
        row.role.toLowerCase().includes(q) ||
        (row.tenantId ?? '').toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q)
      );
    });
  }, [rows, query, filter]);

  const startDecision = (userId: string, approve: boolean) => {
    setPending({ userId, approve });
    setReason('');
    setNotice(null);
  };

  const confirmDecision = async () => {
    if (!pending) return;
    const target = (rows ?? []).find((row) => row.id === pending.userId);
    const label = target?.email ?? pending.userId;
    const verb = pending.approve ? 'approved' : 'revoked';
    setBusyUserId(pending.userId);
    setNotice(null);
    try {
      const res = await setPlatformAccountApproval(
        pending.userId,
        pending.approve,
        reason.trim()
      );
      setNotice(
        res?.auditRecorded === false
          ? `${label}: the change WAS applied but the audit entry could not be written — record it by hand and check the account.`
          : `${label} is now ${verb} — recorded in the audit log.`
      );
      setPending(null);
      setReason('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'The change failed.';
      setNotice(
        message.includes('ACCOUNT_AUDIT')
          ? `${label}: the change WAS applied but the audit entry could not be written — record it by hand and check the account.`
          : `Could not change ${label}: ${message}`
      );
    } finally {
      setBusyUserId(null);
      setReloadTick((tick) => tick + 1);
    }
  };

  return (
    <AdminAccountsView
      loading={rows === null && !loadError}
      error={loadError}
      onRetry={() => setReloadTick((tick) => tick + 1)}
      projectRef={projectRef}
      rows={filtered}
      totalAccounts={(rows ?? []).length}
      query={query}
      onQueryChange={setQuery}
      filter={filter}
      onFilterChange={setFilter}
      busyUserId={busyUserId}
      pendingUserId={pending?.userId ?? null}
      pendingApprove={pending?.approve ?? false}
      reason={reason}
      onReasonChange={setReason}
      onStartDecision={startDecision}
      onCancelDecision={() => {
        setPending(null);
        setReason('');
      }}
      onConfirmDecision={confirmDecision}
      notice={notice}
    />
  );
}
