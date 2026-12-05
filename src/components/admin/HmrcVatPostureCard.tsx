import { useState, useEffect } from 'react';
import { Card, StatusBadge } from '@/components/ui';
import { readHmrcVatPosture } from '@/lib/finance/hmrcAccountingLink';

/** §Milestone A — HMRC VAT posture in the Accounting panel (fail-closed).
 * The posture comes from the HMRC → accounting link; the read is honestly
 * labelled: simulation makes zero network calls and is unmistakably
 * (simulated). A rated production figure is never presented until the VAT
 * treatment is configured. */
export function HmrcVatPostureCard() {
  const [posture, setPosture] = useState<
    Awaited<ReturnType<typeof readHmrcVatPosture>> | null
  >(null);

  useEffect(() => {
    let active = true;
    void readHmrcVatPosture()
      .then((r) => { if (active) setPosture(r); })
      .catch(() => { if (active) setPosture(null); });
    return () => { active = false; };
  }, []);

  const postured = posture?.posture === 'vat_registered';
  return (
    <div data-testid="accounting-hmrc-posture">
      <Card title="HMRC VAT status" className="p-5">
        {posture ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge
                dataStatus={postured ? 'active' : 'inactive'}
                tone={postured ? 'success' : 'warning'}
              >
                {postured ? 'VAT-registered' : 'VAT not confirmed'}
              </StatusBadge>
              <span className="font-mono text-ds-micro text-muted">{posture.vatNumber}</span>
            </div>
            <p className="mt-2 text-xs text-muted">{posture.basis}</p>
            <p className="mt-1 text-ds-label text-muted">
              HMRC read: {posture.read.state}
              {posture.read.simulated ? ' (simulated)' : ''}
              {posture.read.external ? ' (live)' : ''}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted">HMRC VAT posture unavailable.</p>
        )}
        <p className="mt-2 text-ds-label text-muted">
          Output VAT is considered only when the posture is positively VAT-registered;
          a rated production figure is never presented until the VAT treatment is configured.
        </p>
      </Card>
    </div>
  );
}
