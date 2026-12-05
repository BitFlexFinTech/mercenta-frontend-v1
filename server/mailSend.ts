/**
 * §MILESTONE B — THE SERVER-SIDE TRANSACTIONAL EMAIL SENDER (mock-first, Resend).
 *
 * The browser mail seam (`src/lib/mail/mail.ts`) is mock-first and targets an
 * Edge-Function send that does not exist in this Express repo. THIS is the real
 * send path: it runs server-side where RESEND_API_KEY / RESEND_FROM_EMAIL are
 * read from the server environment (dotenv), NEVER from the browser, NEVER
 * printed or logged, and never VITE_-prefixed (so nothing is inlined into the
 * published bundle).
 *
 * Mock-first: when no Resend key is configured it returns an unmistakable
 * `mock:msg-*****` id and `simulated:true`. It never fabricates a live id.
 */

import 'dotenv/config';

export interface ServerEmailInput {
  to: string;
  subject: string;
  text: string;
}

export interface ServerEmailResult {
  ok: boolean;
  messageId?: string;
  simulated?: boolean;
  error?: string;
}

let mockCounter = 0;

/** Resend configured on the server (key + from present, not a VITE_ key). */
export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  return !!key && !!from && !key.startsWith('VITE_');
}

/** THE server-side transactional send. Never prints or logs the key. */
export async function sendTransactionalEmail(
  input: ServerEmailInput
): Promise<ServerEmailResult> {
  const to = input.to.trim();
  const subject = input.subject.trim();
  const text = input.text.trim();
  if (!to || !subject || !text) return { ok: false, error: 'EMAIL_FIELDS_REQUIRED' };
  if (!isResendConfigured()) {
    mockCounter += 1;
    return {
      ok: true,
      messageId: `mock:msg-${String(mockCounter).padStart(5, '0')}`,
      simulated: true,
    };
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL,
      to,
      subject,
      text,
      ...(process.env.RESEND_REPLY_TO_EMAIL
        ? { reply_to: process.env.RESEND_REPLY_TO_EMAIL }
        : {}),
    }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };
  if (!res.ok) {
    return {
      ok: false,
      error:
        typeof body.message === 'string'
          ? body.message
          : `RESEND_HTTP_${res.status}`,
    };
  }
  return { ok: true, messageId: typeof body.id === 'string' ? body.id : undefined };
}

export function describeEmailSend(): {
  provider: string;
  mockFirst: boolean;
  keyConfigured: () => boolean;
} {
  return { provider: 'resend', mockFirst: true, keyConfigured: isResendConfigured };
}
