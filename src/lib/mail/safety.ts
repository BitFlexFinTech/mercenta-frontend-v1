/**
 * §EM-B3 (2026-12-15) — THE ONE EMAIL SAFETY OWNER.
 *
 * Implements §EM-5 of `docs/EMAIL_AUDIT_AND_PLAN.md`. Every send path must pass
 * through these functions, so the rules are enforced in ONE place:
 *
 *   · In DEMO, email may go ONLY to the allowlist (the owner's safe inboxes).
 *     Anything else is REFUSED with a stated reason — never sent.
 *   · A malformed address is refused (never handed to a provider).
 *   · A link must point at the correct environment for the mode.
 *   · One idempotency key per event, so a retry cannot double-send.
 *   · Every send attempt produces ONE log record (sent | refused | failed);
 *     a failure is NEVER recorded as delivered.
 *
 * NOTHING HERE SENDS ANYTHING. This is the policy; the transport is `mail.ts`.
 * Guarded by `scripts/validate-email-safety.mjs`.
 */

export type EmailEnvironmentMode = 'demo' | 'live';

/**
 * THE ONE ALLOWLIST OWNER (owner's safe inboxes, 2026-12-13/15). In demo, an email
 * may be sent ONLY to one of these. Adding an address here is the ONLY way to widen it.
 */
export const DEMO_EMAIL_ALLOWLIST: readonly string[] = [
  'mercentapartners@gmail.com',
  'mercentapartners+pecans@gmail.com',
  'mercentapartners+brandb@gmail.com',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface RecipientDecision {
  ok: boolean;
  /** The address to send to, normalised, or null when refused. */
  to: string | null;
  reason: string;
}

/** The ONE answer to "may this address receive this email, in this mode?". */
export function resolveRecipient(mode: EmailEnvironmentMode, to: string): RecipientDecision {
  const addr = (to ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(addr)) {
    return { ok: false, to: null, reason: `"${to}" is not a valid email address — refused.` };
  }
  if (mode === 'demo') {
    const allowed = DEMO_EMAIL_ALLOWLIST.map((a) => a.toLowerCase());
    if (!allowed.includes(addr)) {
      return {
        ok: false,
        to: null,
        reason: `DEMO_EMAIL_RECIPIENT_NOT_ALLOWLISTED: "${to}" — in demo, email may go only to the allowlist.`,
      };
    }
  }
  return { ok: true, to: addr, reason: 'allowed' };
}

/** Every link in an email must point at the platform origin for the current mode. */
export function linkMatchesEnvironment(
  mode: EmailEnvironmentMode,
  url: string,
  expectedOrigin: string
): { ok: boolean; reason: string } {
  if (!url.startsWith(expectedOrigin)) {
    return {
      ok: false,
      reason: `EMAIL_LINK_WRONG_ENVIRONMENT: "${url}" does not start with "${expectedOrigin}" for mode "${mode}".`,
    };
  }
  return { ok: true, reason: 'ok' };
}

/**
 * ONE idempotency key per event, so a retry of the same event cannot double-send.
 * The caller supplies a stable `eventId` (e.g. the application id, or the PO id).
 */
export function emailIdempotencyKey(parts: {
  templateId: string;
  to: string;
  eventId: string;
}): string {
  return `email:${parts.templateId}:${parts.to.trim().toLowerCase()}:${parts.eventId}`;
}

export type EmailSendOutcome = 'sent' | 'refused' | 'failed';

export interface EmailSendLogEntry {
  idempotencyKey: string;
  templateId: string;
  to: string | null;
  environment: EmailEnvironmentMode;
  outcome: EmailSendOutcome;
  /** The provider's own id when sent; null otherwise. Never invented. */
  providerMessageId: string | null;
  /** Why it was refused or how it failed; null on success. */
  reason: string | null;
  at: string;
}

/** Builds ONE log record. A failure can never be recorded as delivered. */
export function buildSendLogEntry(input: {
  idempotencyKey: string;
  templateId: string;
  to: string | null;
  environment: EmailEnvironmentMode;
  outcome: EmailSendOutcome;
  providerMessageId?: string | null;
  reason?: string | null;
  at?: string;
}): EmailSendLogEntry {
  return {
    idempotencyKey: input.idempotencyKey,
    templateId: input.templateId,
    to: input.to,
    environment: input.environment,
    outcome: input.outcome,
    providerMessageId: input.outcome === 'sent' ? input.providerMessageId ?? null : null,
    reason: input.outcome === 'sent' ? null : input.reason ?? 'unspecified',
    at: input.at ?? new Date().toISOString(),
  };
}
