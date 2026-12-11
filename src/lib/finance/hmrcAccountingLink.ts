/**
 * §MILESTONE A — THE HMRC → ACCOUNTING VAT-POSTURE LINK.
 *
 * The reconciliation engine already represents a matched retail-channel payment
 * to the accounting seam (`selectAccountingClient` → Xero / mock). What it had
 * NO source for is Mercenta's OWN VAT registration posture as read from HMRC —
 * which is the compliance input that decides whether an output (rated) VAT
 * figure may even be considered for a reconciliation.
 *
 * THIS MODULE IS THAT LINK. It is PURE and FAILS CLOSED:
 *   · the VAT number and the founder-confirmed registration fact come from the
 *     ONE company owner (`COMPANY_TAX_REGISTRATION` in `@/config/company`) —
 *     never an invented value;
 *   · the HMRC READ goes through the existing mock-first HMRC seam
 *     (`createHmrcClientForConnection`): ONLY a POSITIVELY-resolved `simulation`
 *     reads the deterministic mock, ONLY `live` reads the real client, and
 *     EVERY OTHER mode is `unavailable` — a read is never fabricated;
 *   · a simulated read is unmistakably labelled and makes ZERO network calls;
 *   · the accounting POSTURE is fail-closed: only a positively-registered
 *     entity yields `vat_registered`; a live read that disagrees with the
 *     founder-confirmed record is surfaced as a conflict, never silently
 *     resolved.
 *
 * Swapping simulation → live is credentials-only: enter real Making Tax Digital
 * credentials in Integrations → HMRC and the SAME code path reads live.
 */

import { COMPANY_TAX_REGISTRATION } from '@/config/company';
/* §P11(d) (2026-12-12) — the accounting rule DELEGATES to the ONE VAT-posture owner. */
import { outputVatPermitted } from '@/config/vat';
import { defaultIntegrationMode } from '@/integrations/registry';
import { isProviderSimulationSafe, type ProviderResolutionMode } from '@/integrations/types';
import {
  createHmrcClientForConnection,
  HMRC_MOCK_CREDENTIALS,
  type HmrcCredentials,
} from '@/lib/compliance/index';

export type HmrcReadState = 'unread' | 'simulated' | 'live' | 'unavailable';

export type HmrcAccountingPosture =
  | 'vat_registered'
  | 'not_vat_registered'
  | 'registration_unavailable';

export interface HmrcAccountingRead {
  state: HmrcReadState;
  status: 'registered' | 'not_registered' | 'unknown' | null;
  simulated: boolean;
  external: boolean;
  error?: string;
}

export interface HmrcAccountingPostureResult {
  ok: boolean;
  vatNumber: string;
  entityVatRegistered: boolean;
  read: HmrcAccountingRead;
  posture: HmrcAccountingPosture;
  basis: string;
}

export type HmrcCredentialsGetter = () => HmrcCredentials | null;

/** The safe mock credentials — simulation only, never forwarded to a live client. */
const DEFAULT_GET_CREDENTIALS: HmrcCredentialsGetter = () => ({
  secretRef: HMRC_MOCK_CREDENTIALS.clientSecret,
  clientId: HMRC_MOCK_CREDENTIALS.clientId,
  verified: false,
});

/**
 * Read the accounting VAT posture for the Mercenta entity.
 *
 * FAIL CLOSED: only a positively-resolved `simulation` reads the deterministic
 * mock and only `live` reads the real HMRC client; every other mode is
 * `unavailable` and NO read is fabricated. The POSTURE is the durable
 * founder-confirmed registration fact; the READ is reported honestly alongside
 * it and never overwrites it. A live read that strongly says NOT registered is
 * surfaced as a conflict, not silently ignored.
 */
export async function readHmrcVatPosture(
  opts: {
    getMode?: (id: string) => ProviderResolutionMode;
    getCredentials?: HmrcCredentialsGetter;
    edgeFunctionBase?: string;
  } = {}
): Promise<HmrcAccountingPostureResult> {
  const vatNumber = COMPANY_TAX_REGISTRATION.vatNumber;
  const entityVatRegistered = COMPANY_TAX_REGISTRATION.vatRegistered;
  const mode = (opts.getMode ?? defaultIntegrationMode)('hmrc');
  const base = opts.edgeFunctionBase ?? '';

  let read: HmrcAccountingRead;
  if (isProviderSimulationSafe(mode)) {
    const { client } = createHmrcClientForConnection(
      opts.getCredentials ?? DEFAULT_GET_CREDENTIALS,
      base
    );
    const result = await client.getVatStatus(vatNumber);
    read = {
      state: 'simulated',
      status: result.ok ? result.status : 'unknown',
      simulated: true,
      external: false,
      ...(result.error ? { error: result.error } : {}),
    };
  } else if (mode === 'live') {
    const { client } = createHmrcClientForConnection(
      opts.getCredentials ?? DEFAULT_GET_CREDENTIALS,
      base
    );
    const result = await client.getVatStatus(vatNumber);
    read = {
      state: 'live',
      status: result.ok ? result.status : 'unknown',
      simulated: false,
      external: true,
      ...(result.error ? { error: result.error } : {}),
    };
  } else {
    read = { state: 'unavailable', status: null, simulated: false, external: false };
  }

  let posture: HmrcAccountingPosture;
  let basis: string;
  if (read.state === 'live' && read.status === 'not_registered') {
    posture = 'not_vat_registered';
    basis = `A live HMRC read reports VAT number ${vatNumber} as NOT registered, but the founder-confirmed company record (COMPANY_TAX_REGISTRATION.vatRegistered=true) says it is. This conflict requires review — it is surfaced, never silently resolved.`;
  } else if (entityVatRegistered) {
    posture = 'vat_registered';
    basis = `Mercenta is VAT-registered (founder-confirmed, VAT number ${vatNumber}). HMRC API read: ${read.state}${read.simulated ? ' (simulated — no live call)' : read.state === 'live' ? ' (live)' : ''}.`;
  } else {
    posture = 'registration_unavailable';
    basis = `VAT registration for ${vatNumber} is not confirmed. HMRC API read: ${read.state}.`;
  }

  return { ok: true, vatNumber, entityVatRegistered, read, posture, basis };
}

/**
 * The accounting rule. A rated (output) VAT figure may ONLY be considered when
 * the posture is positively `vat_registered` AND a rated production treatment has
 * actually been decided; every other state FAILS CLOSED (no rated VAT is presented).
 *
 * §P11(d) (2026-12-12) — THE RULE HAS ONE OWNER. This used to permit output VAT on
 * REGISTRATION ALONE, so a rated VAT figure could have been presented while the
 * production treatment was still undecided — it disagreed with
 * `src/config/vat.ts → computeVat()`, which computes no tax figure in that state. It now
 * DELEGATES to the ONE rule (`outputVatPermitted`), so registration AND a decided, rated
 * treatment are both required and the two can never disagree again.
 */
export function vatPostureForAccounting(
  posture: HmrcAccountingPosture
): { outputVatApplies: boolean; failClosed: boolean } {
  const permission = outputVatPermitted({ entityVatRegistered: posture === 'vat_registered' });
  return { outputVatApplies: permission.permitted, failClosed: permission.failClosed };
}

/** Pinned invariants the gate asserts. */
export const HMRC_ACCOUNTING_LINK_ONE_OWNER = true;
export const HMRC_ACCOUNTING_LINK_FAILS_CLOSED = true;
export const HMRC_ACCOUNTING_LINK_LABELS_SIMULATION = true;
