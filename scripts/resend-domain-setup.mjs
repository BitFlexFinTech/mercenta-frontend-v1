#!/usr/bin/env node
/**
 * §Milestone A — Resend domain registration (Block #1 resolution).
 *
 * Registers mercenta.co.uk with Resend using RESEND_API_KEY from .env.local,
 * then PRINTS the exact DNS records to paste into Namecheap Advanced DNS:
 *   · DKIM          — TXT  resend._domainkey
 *   · Return-path   — MX   send
 *   · SPF (if any)  — TXT  (Resend returns it when applicable)
 *
 * The API key is NEVER printed. Only the domain's public DNS records are shown.
 *
 * Usage:
 *   node scripts/resend-domain-setup.mjs            # register (or fetch existing) + print records
 *   node scripts/resend-domain-setup.mjs --verify   # also trigger Resend verification
 *
 * These records are SUBDOMAIN-level (resend._domainkey / send) — they do NOT
 * touch the root cPanel mail MX records for mercenta.co.uk.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RESEND_API = 'https://api.resend.com';

function readEnvLocal() {
  const path = join(ROOT, '.env.local');
  if (!existsSync(path)) {
    console.error('ERROR: .env.local not found — create it first (see .env.example).');
    process.exit(2);
  }
  const out = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

async function api(path, init) {
  const env = readEnvLocal();
  const key = env.RESEND_API_KEY;
  if (!key) {
    console.error('ERROR: RESEND_API_KEY is not set in .env.local');
    process.exit(2);
  }
  const res = await fetch(`${RESEND_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

function printRecords(domain) {
  console.log('\n============================================================');
  console.log('NAME CHEAP ADVANCED DNS — PASTE THESE RECORDS');
  console.log('============================================================');
  console.log(`Domain: ${domain.name} (id: ${domain.id})`);
  console.log(`Status: ${domain.status}`);
  if (!Array.isArray(domain.records) || domain.records.length === 0) {
    console.log('(no records returned yet)');
    return;
  }
  console.log('\nHost | Type | Value');
  console.log('-------------------');
  for (const r of domain.records) {
    console.log(`${r.name ?? '(root)'}  |  ${r.type}  |  ${r.value ?? ''}`);
  }
  console.log('\nNOTE: these are subdomain-level records (resend._domainkey / send).');
  console.log('They do NOT modify the root cPanel mail MX records for mercenta.co.uk.');
  console.log('============================================================\n');
}

const [, , arg] = process.argv;
const doVerify = arg === '--verify';

const reg = await api('/domains', {
  method: 'POST',
  body: JSON.stringify({ name: 'mercenta.co.uk' }),
});

let domain = null;
if (reg.status === 200 || reg.status === 201) {
  domain = reg.body;
  console.log(`Registered mercenta.co.uk with Resend (id: ${domain.id}, status: ${domain.status}).`);
} else if (reg.status === 403 || reg.status === 409 || reg.status === 422) {
  // Already registered under this account — fetch the existing domain.
  const list = await api('/domains');
  const existing = (list.body.data ?? []).find((d) => d.name === 'mercenta.co.uk');
  if (existing) {
    // The list endpoint omits the DNS records — fetch the detail endpoint.
    const detail = await api(`/domains/${existing.id}`);
    domain = detail.status === 200 ? detail.body : existing;
    console.log(`mercenta.co.uk already registered with Resend (id: ${domain.id}, status: ${domain.status}).`);
  } else {
    console.error(`Registration not possible: ${reg.status} — ${JSON.stringify(reg.body)}`);
    process.exit(1);
  }
} else {
  console.error(`Resend register failed: HTTP ${reg.status}`);
  console.error(JSON.stringify(reg.body, null, 2));
  process.exit(1);
}

printRecords(domain);

if (doVerify) {
  const v = await api(`/domains/${domain.id}/verify`, { method: 'POST' });
  console.log(`Verify response: HTTP ${v.status} — ${JSON.stringify(v.body)}`);
}
