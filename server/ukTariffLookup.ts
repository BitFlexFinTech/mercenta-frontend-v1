/**
 * §P7 (2026-12-11) — THE LIVE UK GLOBAL TARIFF READER. SERVER-SIDE ONLY.
 *
 * WHY IT LIVES UNDER `server/`. It makes a real network call to HMRC's UK Trade
 * Tariff API. Keeping it here means the browser bundle contains no path that can
 * reach the publisher at all — a brand's session can never trigger a customs
 * lookup, and demo mode cannot make one by accident.
 *
 * WHY IT IS NOT THE PRIMARY SOURCE. The engine (`src/lib/shipping/dutyEngine.ts`)
 * answers from the pinned, cited snapshot in `src/config/ukGlobalTariff.ts`; this
 * reader is the seam that lets a caller confirm or refresh a figure against the
 * publisher. It NEVER guesses: if the publisher's own record cannot be turned into
 * a rate, it returns a failure with the reason, and the caller reports that the
 * duty could not be read — it does not substitute a number.
 *
 * THE EXTRACTION, measured against the publisher's real responses (2026-12-11):
 *   · `?include=import_measures.duty_expression,import_measures.geographical_area,import_measures.measure_type`
 *   · the ERGA OMNES **"Third country duty"** measure is the UK Global Tariff MFN
 *     rate — the rate that applies unless a preference is claimed;
 *   · `Tariff preference` measures are the preferential rates, keyed by the
 *     publisher's own geographical-area name;
 *   · a duty expression reads like `"6.00 %"` and is parsed as a percentage.
 */
import {
  UK_GLOBAL_TARIFF_API_BASE,
  normaliseHsCode,
  HS_CODE_SUBHEADING_DIGITS,
  type UkGlobalTariffRate,
} from '../src/config/ukGlobalTariff.ts';

interface TariffJsonApiResource {
  id: string;
  type: string;
  attributes?: Record<string, unknown>;
  relationships?: Record<string, { data?: { id?: string; type?: string } | Array<{ id?: string }> | null }>;
}

export interface LiveTariffReadResult {
  ok: boolean;
  /** Present only when `ok`. The publisher's own rate for the code. */
  row: UkGlobalTariffRate | null;
  /** The reason a read failed. Present only when NOT `ok`. */
  reason: string | null;
  httpStatus: number | null;
}

/** Parse the publisher's duty expression (e.g. `"6.00 %"`) into a percentage. */
export function parseDutyExpressionBase(base: unknown): number | null {
  const s = String(base ?? '').trim();
  if (!s) return null;
  const m = s.match(/^([0-9]+(?:\.[0-9]+)?)\s*%$/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

/**
 * Read one commodity's real rates from HMRC's UK Trade Tariff API.
 *
 * A failure is a failure: an unreadable record, an unreachable publisher or a
 * record with no Third country duty measure all return `ok: false` WITH the
 * reason. There is no code path that returns a rate the publisher did not state.
 */
export async function readLiveUkGlobalTariffRate(
  rawHsCode: string,
  fetchImpl: typeof fetch = fetch
): Promise<LiveTariffReadResult> {
  const code = normaliseHsCode(rawHsCode);
  if (code.length < HS_CODE_SUBHEADING_DIGITS) {
    return {
      ok: false,
      row: null,
      reason:
        `the code supplied identifies only a ${code.length}-digit level; the publisher's commodity ` +
        'record requires at least the 8-digit subheading',
      httpStatus: null,
    };
  }

  const url =
    `${UK_GLOBAL_TARIFF_API_BASE}/commodities/${code}` +
    '?include=import_measures.duty_expression,import_measures.geographical_area,import_measures.measure_type';

  let json: { data?: TariffJsonApiResource; included?: TariffJsonApiResource[] };
  try {
    const res = await fetchImpl(url);
    if (!res.ok) {
      return { ok: false, row: null, reason: `the publisher answered HTTP ${res.status} for ${code}`, httpStatus: res.status };
    }
    json = (await res.json()) as typeof json;
  } catch (e) {
    return {
      ok: false,
      row: null,
      reason: `the publisher could not be reached (${String(e).slice(0, 120)})`,
      httpStatus: null,
    };
  }

  const data = json?.data;
  if (!data) return { ok: false, row: null, reason: `the publisher returned no commodity record for ${code}`, httpStatus: 200 };

  const included = json.included ?? [];
  const byId = new Map(included.map((x) => [`${x.type}:${x.id}`, x] as const));
  const measureRefs = (data.relationships?.import_measures?.data ?? []) as Array<{ id?: string }>;

  let thirdCountryDutyPct: number | null = null;
  const preferenceDutyPct: Record<string, number> = {};

  for (const ref of measureRefs) {
    if (!ref?.id) continue;
    const measure = byId.get(`measure:${ref.id}`);
    if (!measure) continue;
    const typeId = measure.relationships?.measure_type?.data as { id?: string } | undefined;
    const geoId = measure.relationships?.geographical_area?.data as { id?: string } | undefined;
    const dutyId = measure.relationships?.duty_expression?.data as { id?: string } | undefined;
    const type = byId.get(`measure_type:${typeId?.id}`)?.attributes?.description;
    const geo = byId.get(`geographical_area:${geoId?.id}`)?.attributes?.description;
    const duty = parseDutyExpressionBase(byId.get(`duty_expression:${dutyId?.id}`)?.attributes?.base);

    if (type === 'Third country duty' && geo === 'ERGA OMNES' && duty !== null) {
      thirdCountryDutyPct = duty;
    }
    if (type === 'Tariff preference' && typeof geo === 'string' && duty !== null) {
      preferenceDutyPct[geo] = duty;
    }
  }

  if (thirdCountryDutyPct === null) {
    return {
      ok: false,
      row: null,
      reason:
        `the publisher's record for ${code} states no ERGA OMNES Third country duty, so the UK Global ` +
        'Tariff rate for this code could not be read',
      httpStatus: 200,
    };
  }

  const attrs = data.attributes ?? {};
  return {
    ok: true,
    httpStatus: 200,
    reason: null,
    row: {
      commodityCode: code,
      commodityDescription: String(attrs.formatted_description ?? attrs.description ?? '(description not published)'),
      category: null,
      thirdCountryDutyPct,
      preferenceDutyPct,
    },
  };
}
