/**
 * §R8-M3 — THE ONE OWNER OF "STORE A BRAND'S IMAGE" (2026-12-12).
 *
 * WHY THIS EXISTS. Before this module there was NO way to upload an image anywhere in the platform:
 * the only image path was the READ proxy (`platform-cdn-img`, a passthrough to Printful's public
 * CDN), and the sole "upload" helper in the app was a `FileReader` that produced an in-memory data
 * URL nothing ever stored. "Upload SKUs and images" — part of the bare-basics brand loop — could not
 * be done at all. This is the write path.
 *
 * ONE OWNER, ONE SEAM. Every surface that stores a brand image calls `storeProductImage`. The bytes
 * go to Supabase Storage (the platform's single back-end) through the `platform-media` Edge
 * Function, which holds the service key, verifies the caller's signature and scopes the object to
 * the caller's OWN tenant. **The browser never writes Storage directly** — the same rule
 * `src/data/api.ts` applies to platform tables.
 *
 * FAIL-CLOSED, AND HONEST ABOUT IT. The rules are enforced HERE first (type, size, tenant, SKU) and
 * again on the server. When the platform's function back-end is not reachable on this address,
 * `storeProductImage` returns `mode: 'unavailable'` — it NEVER returns a fake success and NEVER
 * invents a URL. `ProductThumb` renders the returned https URL with no change.
 */
import { apiRequest, supabaseFunctionsBase } from '@/lib/api/platformClient';

/** The accepted image types — the SAME list the `platform-media` function enforces. */
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** The byte cap — the SAME cap the `platform-media` function enforces. */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export type StoreImageMode = 'stored' | 'unavailable' | 'refused';

export interface StoreImageResult {
  ok: boolean;
  mode: StoreImageMode;
  /** The durable object path inside the bucket — the image's identity. */
  path?: string;
  /** The durable https URL to render. */
  url?: string;
  error?: string;
}

/** The local, fail-closed check. Returns the refusal reason, or null when the file is acceptable. */
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return `IMAGE_TYPE_NOT_ALLOWED — use JPEG, PNG or WebP (got "${file.type || 'unknown'}").`;
  }
  if (file.size <= 0) return 'IMAGE_EMPTY — the file has no bytes.';
  if (file.size > MAX_IMAGE_BYTES) {
    return `IMAGE_TOO_LARGE — the limit is ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB.`;
  }
  return null;
}

/** Read a File as a base64 data URL — the wire format the function accepts. */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('IMAGE_READ_FAILED'));
    reader.onerror = () => reject(new Error('IMAGE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

/**
 * Store ONE image for a brand's product. The caller supplies the OWN tenant id and the SKU; the
 * server re-derives the tenant from the verified session, so a caller cannot write into another
 * brand's prefix even if it lies here.
 */
export async function storeProductImage(
  file: File,
  opts: { tenantId: string; sku: string; slot?: string }
): Promise<StoreImageResult> {
  const invalid = validateImageFile(file);
  if (invalid) return { ok: false, mode: 'refused', error: invalid };

  const sku = String(opts.sku ?? '').trim();
  if (!opts.tenantId || !sku) {
    return { ok: false, mode: 'refused', error: 'IMAGE_TENANT_AND_SKU_REQUIRED — add the SKU first.' };
  }

  const base = supabaseFunctionsBase();
  if (!base) {
    return {
      ok: false,
      mode: 'unavailable',
      error: 'MEDIA_UNAVAILABLE — image storage is not reachable on this address.',
    };
  }

  let dataBase64: string;
  try {
    dataBase64 = await readFileAsDataUrl(file);
  } catch {
    return { ok: false, mode: 'refused', error: 'IMAGE_READ_FAILED' };
  }

  try {
    const body = await apiRequest<{ ok?: boolean; path?: string; url?: string; error?: string }>(
      `${base}/platform-media`,
      {
        method: 'POST',
        body: JSON.stringify({ sku, slot: opts.slot ?? 'main', mimeType: file.type, dataBase64 }),
      }
    );
    if (!body?.ok || !body.url) {
      return { ok: false, mode: 'refused', error: body?.error ?? 'MEDIA_WRITE_FAILED' };
    }
    return { ok: true, mode: 'stored', path: body.path, url: body.url };
  } catch (err) {
    return {
      ok: false,
      mode: 'refused',
      error: err instanceof Error ? err.message : 'MEDIA_WRITE_FAILED',
    };
  }
}
