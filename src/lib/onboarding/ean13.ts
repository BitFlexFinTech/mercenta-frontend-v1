/**
 * §MILESTONE A — GS1 EAN-13 / GTIN-14 validation for onboarding Step 2.
 *
 * Reuses the EXISTING GS1 check-digit owner (`src/lib/catalog/productIdentity.ts`)
 * — never a second implementation of the modulo-10 rule. This module is the
 * onboarding-facing wrapper: it validates the exact EAN-13 shape (13 digits +
 * matching check digit) and also accepts GTIN-14 case-pack codes.
 */
import { isValidGs1CheckDigit } from '@/lib/catalog/productIdentity';

export interface Ean13Result {
  ok: boolean;
  /** Normalised 13-digit value (or 14-digit GTIN for case packs). */
  value: string;
  error?: string;
}

export const EAN13_ERRORS = {
  notDigits: 'EAN must contain only digits.',
  wrongLength: 'EAN-13 must be 13 digits; GTIN-14 (case pack) must be 14 digits.',
  badCheckDigit:
    'GS1 check digit does not match — re-check the barcode printed on the pack.',
} as const;

/** TRUE for a well-formed 13-digit EAN-13 or 14-digit GTIN-14 with a valid GS1 check digit. */
export function isValidEan13(value: string): boolean {
  const v = (value ?? '').trim();
  if (!/^\d{13}$/.test(v) && !/^\d{14}$/.test(v)) return false;
  return isValidGs1CheckDigit(v);
}

/** Validate and normalise; fail-closed with a reason. */
export function validateEan13(value: string): Ean13Result {
  const v = (value ?? '').trim();
  if (!/^\d+$/.test(v)) return { ok: false, value: v, error: EAN13_ERRORS.notDigits };
  if (v.length !== 13 && v.length !== 14) {
    return { ok: false, value: v, error: EAN13_ERRORS.wrongLength };
  }
  if (!isValidGs1CheckDigit(v)) {
    return { ok: false, value: v, error: EAN13_ERRORS.badCheckDigit };
  }
  return { ok: true, value: v };
}
