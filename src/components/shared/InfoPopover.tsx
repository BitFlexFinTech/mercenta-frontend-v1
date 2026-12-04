/**
 * §MILESTONE A — INLINE INFO POPOVER (`?`) — the ONE accessible explainer.
 *
 * A quiet `?` button beside a field that opens a floating explanation card.
 * Activated by click AND keyboard focus; closes on Escape / outside click.
 * Uses the existing platform look (zinc surface, hairline border, mono label)
 * — no new design language.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

export interface InfoPopoverProps {
  /** The explanation text shown in the popover. */
  text: string;
  /** Optional small heading (e.g. "Why we ask this"). */
  heading?: string;
  /** Accessible label for the trigger button (default "More information"). */
  label?: string;
  /** Optional footer note (e.g. "Optional — does not block onboarding"). */
  footnote?: string;
  className?: string;
}

export function InfoPopover({
  text,
  heading,
  label = 'More information',
  footnote,
  className = '',
}: InfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  return (
    <span className={`relative inline-flex align-middle ${className}`} ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-zinc-300 dark:border-zinc-600 text-zinc-500 dark:text-zinc-400 hover:border-[#FF6A00] hover:text-[#FF6A00] bg-white dark:bg-[#0B0B0D] cursor-pointer shrink-0"
      >
        <HelpCircle className="w-2.5 h-2.5" aria-hidden="true" />
      </button>
      {open && (
        <span
          id={popoverId}
          role="tooltip"
          className="absolute left-0 top-5 z-50 w-64 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0B0B0D] shadow-lg p-3 text-left"
        >
          {heading && (
            <span className="block text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold mb-1">
              {heading}
            </span>
          )}
          <span className="block text-[12px] leading-relaxed text-zinc-800 dark:text-zinc-200">
            {text}
          </span>
          {footnote && (
            <span className="block mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              {footnote}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
