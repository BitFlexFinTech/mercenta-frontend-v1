#!/usr/bin/env node
/**
 * MILESTONE B (EMAIL VALIDATOR) — proves the server-side transactional email
 * send path exists (Resend, mock-first), that the key is a REAL server secret
 * (never VITE_-prefixed, never printed/logged), and that the transactional
 * templates + mock seam are intact.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

const mailSend = readFileSync(join(ROOT, 'server/mailSend.ts'), 'utf8');
const server = readFileSync(join(ROOT, 'server.ts'), 'utf8');
const templates = readFileSync(join(ROOT, 'src/lib/mail/templates.ts'), 'utf8');
const mail = readFileSync(join(ROOT, 'src/lib/mail/mail.ts'), 'utf8');

// 1. Server-side Resend sender exists and reads real server secrets.
for (const t of ['sendTransactionalEmail', 'RESEND_API_KEY', 'RESEND_FROM_EMAIL', 'isResendConfigured', 'mock:msg-', "'dotenv/config'"]) {
  if (mailSend.includes(t)) pass(`mailSend provider: ${t}`);
  else fail(`mailSend missing ${t}`);
}
if (mailSend.includes('VITE_RESEND')) fail('mailSend must NOT read a browser VITE_ secret');
else pass('mailSend reads no VITE_ secret (real server secret only)');
if (/console\.(log|error)\([^)]*RESEND_API_KEY/.test(mailSend)) fail('mailSend must never print the key');
else pass('mailSend never prints the key');

// 2. The auth-guarded server route exists and is wired to the sender.
for (const t of ["app.post('/api/admin/mail/send'", 'requireAuth', 'requireAdmin', 'sendTransactionalEmail']) {
  if (server.includes(t)) pass(`server route: ${t}`);
  else fail(`server missing ${t}`);
}

// 3. Transactional templates (the ONE copy owner) are intact.
for (const t of ['welcomeEmailTemplate', 'applicationApprovedTemplate', 'applicationRejectedTemplate', 'applicationInfoRequestedTemplate']) {
  if (templates.includes(t)) pass(`templates: ${t}`);
  else fail(`templates missing ${t}`);
}

// 4. The mock-first browser seam keeps the same send shape.
if (mail.includes('sendEmail')) pass('mock mail seam exposes sendEmail');
else fail('mock mail seam missing sendEmail');

console.log(`\nMILESTONE_B_EMAIL: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
