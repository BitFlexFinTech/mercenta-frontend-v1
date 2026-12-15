/**
 * §R55b — THE VISIBLE HONESTY: a chip per brand menu item and a banner per brand screen.
 * Both read the ONE owner (`screens/brand/brandViewStatus.ts`); a `live` view renders NOTHING,
 * so a working screen stays clean. Colours come only from the brand tokens (black, #FF6A00,
 * white, zinc greys) — no new palette.
 */
import { BRAND_STAGE_LABEL, brandViewStatusFor } from '@/next/screens/brand/brandViewStatus';

export function BrandViewStatusChip({ viewId }: { viewId: string }) {
  const entry = brandViewStatusFor(viewId);
  if (!entry || entry.stage === 'live') return null;
  const warm = entry.stage === 'awaiting_amazon' || entry.stage === 'awaiting_credentials';
  return (
    <span
      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-sans font-medium ${
        warm
          ? 'bg-[#FF6A00]/10 text-[#FF6A00] border border-[#FF6A00]/30'
          : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800'
      }`}
      title={entry.reason ?? BRAND_STAGE_LABEL[entry.stage]}
    >
      {BRAND_STAGE_LABEL[entry.stage]}
    </span>
  );
}

export function BrandViewStatusBanner({ viewId }: { viewId: string }) {
  const entry = brandViewStatusFor(viewId);
  if (!entry || entry.stage === 'live') return null;
  const warm = entry.stage === 'awaiting_amazon' || entry.stage === 'awaiting_credentials';
  return (
    <div
      role="status"
      className={`mb-4 flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm font-sans ${
        warm
          ? 'border-[#FF6A00]/40 bg-[#FF6A00]/5 text-black dark:text-white'
          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'
      }`}
    >
      <span className="font-semibold">{BRAND_STAGE_LABEL[entry.stage]}</span>
      <span className="opacity-80">{entry.reason ?? ''}</span>
    </div>
  );
}