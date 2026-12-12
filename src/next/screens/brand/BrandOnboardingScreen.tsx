import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/GlobalStateContext';
import {
  acceptBrandAgreement,
  loadBrandOnboardingDraft,
  saveBrandOnboardingDraft,
} from '@/data/api';
import { BANKS_BY_COUNTRY } from '@/data/banksByCountry';
import { useBrandAgreements } from '@/data/queries';
import { AGREEMENT_VERSIONS, type BrandAgreementType } from '@/types';
import { BrandOnboardingView } from './BrandOnboardingView';

/** §R8-M1 — the REAL save state of the brand's onboarding answers. */
type DraftStatus = 'idle' | 'saving' | 'saved' | 'not-stored';

export function BrandOnboardingScreen({ onNavigateSettings }: { onNavigateSettings?: () => void }) {
  const { session, brandProfile, setBrandProfile, completeOnboarding, gateDocs } = useApp();
  const brandAgreements = useBrandAgreements().data?.data ?? [];
  const brandId = session?.tenantId ?? '';
  const logisticsSlaAccepted = brandAgreements.some(
    (a) => a.brandId === brandId && a.agreementType === 'logistics_sla'
  );
  const chargebackIndemnityAccepted = brandAgreements.some(
    (a) => a.brandId === brandId && a.agreementType === 'chargeback_indemnity'
  );
  const allGateDocsApproved = gateDocs.length > 0 && gateDocs.every((d) => d.status === 'approved');
  const banksForNation = brandProfile.nation ? BANKS_BY_COUNTRY[brandProfile.nation] ?? [] : [];

  /* ── §R8-M1 — THE ONBOARDING ANSWERS NOW SAVE ─────────────────────────────
   * Before this, `onUpdateProfile` → `setBrandProfile` was the ONLY record, so a
   * reload lost every answer. The two effects below are the ONE wiring: load the
   * saved draft once when a brand session is known, then save as the answers
   * change (debounced), so the surface can report the REAL state.
   */
  const [draftStatus, setDraftStatus] = useState<DraftStatus>('idle');
  const hydrated = useRef(false);
  const skipNextSave = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!brandId || hydrated.current) return;
    hydrated.current = true;
    void loadBrandOnboardingDraft(brandId).then((saved) => {
      if (!saved) return;
      // The load itself must not immediately re-save what was just read.
      skipNextSave.current = true;
      setBrandProfile({ ...saved });
      setDraftStatus('saved');
    });
  }, [brandId, setBrandProfile]);

  useEffect(() => {
    if (!brandId || !hydrated.current) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      setDraftStatus('saving');
      void saveBrandOnboardingDraft(brandProfile, brandId).then((r) =>
        setDraftStatus(r.ok ? 'saved' : 'not-stored')
      );
    }, 700);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [brandProfile, brandId]);

  return (
    <BrandOnboardingView
      profile={brandProfile}
      banksForNation={banksForNation}
      logisticsSlaAccepted={logisticsSlaAccepted}
      chargebackIndemnityAccepted={chargebackIndemnityAccepted}
      allGateDocsApproved={allGateDocsApproved}
      draftStatus={draftStatus}
      onUpdateProfile={(patch) => setBrandProfile({ ...brandProfile, ...patch })}
      onCompleteOnboarding={({ poRulesAcknowledged, logisticsSla, chargebackIndemnity }) => {
        const targetId = session?.tenantId || `brand-${Date.now()}`;
        if (logisticsSla) {
          acceptBrandAgreement(
            targetId,
            'logistics_sla' as BrandAgreementType,
            AGREEMENT_VERSIONS.logistics_sla
          );
        }
        if (chargebackIndemnity) {
          acceptBrandAgreement(
            targetId,
            'chargeback_indemnity' as BrandAgreementType,
            AGREEMENT_VERSIONS.chargeback_indemnity
          );
        }
        completeOnboarding({ poRulesAcknowledged });
      }}
      onNavigateSettings={onNavigateSettings}
    />
  );
}
export default BrandOnboardingScreen;
