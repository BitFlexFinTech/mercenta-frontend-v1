import { X } from "lucide-react";
import { DOORS_NOTICE } from "@/config/doors";

interface DoorsNoticeProps {
  onClose?: () => void;
}

/**
 * §DOORS (2026-12-03) — the notice shown when a platform entry is gated on the
 * corporate host. With onClose it is a dismissible overlay; without it, it fills
 * the viewport (deep-link guard).
 */
export function DoorsNotice({ onClose }: DoorsNoticeProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-6">
      <div className="w-full max-w-md border border-hairline bg-surface p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[var(--mr-text-strong)]">
            The platform opens soon
          </h2>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close notice"
              className="text-[var(--mr-text-muted)] hover:text-[var(--mr-text-strong)]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--mr-text-muted)]">{DOORS_NOTICE}</p>
        <div className="mt-6 flex flex-col gap-3">
          <a
            href="https://demo.mercenta.co.uk"
            className="inline-flex items-center justify-center bg-[var(--mr-accent)] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            Explore the live demo
          </a>
          {onClose && (
            <button onClick={onClose} className="text-sm text-[var(--mr-text-muted)] underline">
              Continue browsing the site
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
