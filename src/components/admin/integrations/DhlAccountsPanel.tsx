/**
 * §P2 (2026-12-10) — THE DHL ACCOUNTS PANEL. SUPER ADMIN ONLY.
 *
 * WHY IT LIVES HERE. It shows carrier ACCOUNT NUMBERS, so it must never be
 * reachable by a brand. It is deliberately NOT part of the shared carrier portal
 * (which a brand screen mounts) — that was the false green closed in §P3.
 *
 * It renders from the ONE owner (`dhlAccountsSummary`) and saves through the SAME
 * server route that validates the number, so the rule that an import can never
 * use the outbound account cannot be bypassed by the UI.
 */
import { useCallback, useEffect, useState } from 'react';
import { Card, Button, Badge } from '@/components/ui';
import { dhlAccountsSummary, DHL_MYBILL, DHL_OUTBOUND_ACCOUNT } from '@/config/dhlAccounts';
import { fetchDhlAccountsConfig, updateDhlAccountsConfig } from '@/lib/api/platformClient';

export function DhlAccountsPanel() {
  const [importNumber, setImportNumber] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchDhlAccountsConfig();
      setImportNumber(res.importAccountNumber || '');
    } catch {
      setError('Could not read the DHL account configuration.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await updateDhlAccountsConfig({ importAccountNumber: importNumber });
      setImportNumber(res.config.importAccountNumber || '');
      setNotice('Saved. The import account now takes effect with no code change.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The DHL account configuration was refused.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">DHL accounts</span>
          <Badge>Super Admin only</Badge>
        </div>
        <p className="text-xs text-zinc-500">{dhlAccountsSummary()}</p>
        <label className="block text-xs">
          <span className="text-zinc-500">Import account number (pending, awaiting DHL)</span>
          <input
            className="mt-1 w-full rounded border px-2 py-1 text-sm"
            value={importNumber}
            placeholder="Enter it when DHL issues it"
            onChange={(e) => setImportNumber(e.target.value)}
          />
        </label>
        <div className="flex items-center gap-2">
          <Button onClick={save} disabled={busy}>{busy ? 'Saving' : 'Save import account'}</Button>
          <span className="text-[11px] text-zinc-500">Outbound account in use: {DHL_OUTBOUND_ACCOUNT}</span>
        </div>
        {notice && <p className="text-xs text-emerald-600">{notice}</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}
        <p className="text-[11px] text-zinc-500">MyBill: {DHL_MYBILL.url} · Support: {DHL_MYBILL.support}</p>
      </div>
    </Card>
  );
}
