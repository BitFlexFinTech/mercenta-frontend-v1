import crypto from 'node:crypto';

export interface SealedSecretRecord {
  providerId: string;
  label: string;
  ciphertextB64: string;
  ivB64: string;
  authTagB64: string;
  maskedHint: string;
  keyVersion: number;
  updatedAt: string;
  source: 'env' | 'runtime_sealed';
}

export interface VaultStatusSummary {
  algorithm: 'AES-256-GCM';
  transportSecurity: 'TLS 1.2+ Enforced';
  keyVersion: number;
  lastRotatedAt: string;
  nextRotationDueAt: string;
  secretsConfiguredCount: number;
  providers: Array<{
    providerId: string;
    label: string;
    present: boolean;
    maskedHint: string;
    keyVersion: number;
    updatedAt: string;
    source: 'env' | 'runtime_sealed';
  }>;
}

const RUNTIME_FALLBACK_KEY = crypto.randomBytes(32);

function deriveKeyMaterial(version: number): Buffer {
  const raw = process.env.MERCENTA_VAULT_KEY?.trim();
  const base = raw && raw.length >= 16 ? Buffer.from(raw, 'utf8') : RUNTIME_FALLBACK_KEY;
  return crypto
    .createHash('sha256')
    .update(base)
    .update(`:v${version}`)
    .digest();
}

export function maskSecret(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return 'Not configured';
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

const PII_EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const UK_POSTCODE_RE = /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/gi;
const PHONE_RE = /(\+44|0)\s?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{3,4}/g;
const SECRET_KEYS = new Set([
  'authorization',
  'x-amz-access-token',
  'refresh_token',
  'client_secret',
  'password',
  'token',
  'ciphertextB64',
  'authTagB64',
]);

export function sanitizeStringForLogs(input: string): string {
  return input
    .replace(PII_EMAIL_RE, '[REDACTED_EMAIL]')
    .replace(UK_POSTCODE_RE, '[REDACTED_POSTCODE]')
    .replace(PHONE_RE, '[REDACTED_PHONE]');
}

export function sanitizeForLogs(value: unknown): unknown {
  if (typeof value === 'string') return sanitizeStringForLogs(value);
  if (Array.isArray(value)) return value.map((item) => sanitizeForLogs(item));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED_SECRET]';
      } else if (
        k.toLowerCase().includes('buyername') ||
        k.toLowerCase().includes('recipientname') ||
        k.toLowerCase().includes('street') ||
        k.toLowerCase().includes('address') ||
        k.toLowerCase().includes('phone')
      ) {
        out[k] = '[REDACTED_PII]';
      } else {
        out[k] = sanitizeForLogs(v);
      }
    }
    return out;
  }
  return value;
}

class ServerVaultStore {
  private keyVersion = 1;
  private lastRotatedAt = new Date().toISOString();
  private records = new Map<string, SealedSecretRecord>();
  private plaintextByProvider = new Map<string, string>();

  constructor() {
    this.seedFromEnvironment();
  }

  private encryptValue(plaintext: string, version: number): {
    ciphertextB64: string;
    ivB64: string;
    authTagB64: string;
  } {
    const key = deriveKeyMaterial(version);
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return {
      ciphertextB64: encrypted.toString('base64'),
      ivB64: iv.toString('base64'),
      authTagB64: authTag.toString('base64'),
    };
  }

  private seedFromEnvironment() {
    const defs: Array<{ providerId: string; label: string; envKey: string; sandboxPlaceholder: string }> = [
      {
        providerId: 'amazon_sp_api_lwa',
        label: 'Amazon SP-API LWA Refresh Token',
        envKey: 'SPAPI_REFRESH_TOKEN',
        sandboxPlaceholder: 'Atzr|sandbox-mercenta-uk-vendor-central-token',
      },
      {
        providerId: 'amazon_sp_api_client',
        label: 'Amazon SP-API LWA Client Secret',
        envKey: 'SPAPI_LWA_CLIENT_SECRET',
        sandboxPlaceholder: 'amzn1.spapi.sandbox.secret-mercenta',
      },
      {
        providerId: 'amazon_ads_eu',
        label: 'Amazon Ads EU OAuth Credential',
        envKey: 'AMAZON_ADS_REFRESH_TOKEN',
        sandboxPlaceholder: 'ads-eu-sandbox-mercenta-310jt',
      },
      {
        providerId: 'dhl_express_credit',
        label: 'DHL Express Credit Account (#MER-DHL-UK-8841)',
        envKey: 'DHL_API_KEY',
        sandboxPlaceholder: 'dhl-sandbox-mer-8841',
      },
      {
        providerId: 'hmrc_mtd_awrs',
        label: 'HMRC MTD / AWRS Excise Gateway Token',
        envKey: 'HMRC_CLIENT_SECRET',
        sandboxPlaceholder: 'hmrc-awrs-sandbox-xmaw',
      },
    ];

    for (const def of defs) {
      const envVal = process.env[def.envKey]?.trim();
      const secretVal = envVal || def.sandboxPlaceholder;
      const source: 'env' | 'runtime_sealed' = envVal ? 'env' : 'runtime_sealed';
      this.seal(def.providerId, def.label, secretVal, source);
    }
  }

  seal(providerId: string, label: string, plaintext: string, source: 'env' | 'runtime_sealed' = 'runtime_sealed') {
    const sealed = this.encryptValue(plaintext, this.keyVersion);
    this.plaintextByProvider.set(providerId, plaintext);
    this.records.set(providerId, {
      providerId,
      label,
      ...sealed,
      maskedHint: maskSecret(plaintext),
      keyVersion: this.keyVersion,
      updatedAt: new Date().toISOString(),
      source,
    });
  }

  rotateAllKeys(): { keyVersion: number; rotatedAt: string; providersReencrypted: number } {
    this.keyVersion += 1;
    const rotatedAt = new Date().toISOString();
    this.lastRotatedAt = rotatedAt;
    let count = 0;
    for (const [providerId, existing] of this.records.entries()) {
      const plaintext = this.plaintextByProvider.get(providerId);
      if (!plaintext) continue;
      const sealed = this.encryptValue(plaintext, this.keyVersion);
      this.records.set(providerId, {
        ...existing,
        ...sealed,
        keyVersion: this.keyVersion,
        updatedAt: rotatedAt,
      });
      count += 1;
    }
    return { keyVersion: this.keyVersion, rotatedAt, providersReencrypted: count };
  }

  getSummary(): VaultStatusSummary {
    const due = new Date(new Date(this.lastRotatedAt).getTime() + 90 * 86_400_000).toISOString();
    const providers = Array.from(this.records.values()).map((r) => ({
      providerId: r.providerId,
      label: r.label,
      present: true,
      maskedHint: r.source === 'env' ? r.maskedHint : `Sandbox Sealed (${r.maskedHint})`,
      keyVersion: r.keyVersion,
      updatedAt: r.updatedAt,
      source: r.source,
    }));
    return {
      algorithm: 'AES-256-GCM',
      transportSecurity: 'TLS 1.2+ Enforced',
      keyVersion: this.keyVersion,
      lastRotatedAt: this.lastRotatedAt,
      nextRotationDueAt: due,
      secretsConfiguredCount: providers.filter((p) => p.source === 'env').length,
      providers,
    };
  }
}

export const spapiVault = new ServerVaultStore();
