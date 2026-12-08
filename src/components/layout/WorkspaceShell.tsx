import React, { type ComponentProps, type ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { cn } from '@/utils/cn';

/**
 * §STAGE 4 — THE ONE SHARED WORKSPACE SHELL.
 *
 * Before this file existed, every operating channel wired its OWN copy of the
 * same layout: the outer flex container, the navigation rail (`Sidebar`), the
 * right-hand column holding the header (`TopBar`), an optional full-width
 * banner row, and the scrolling content area. That identical wiring existed
 * SIX times — `CoreWorkspace`, `BwsPartnerShell`, `BwsOpsWorkspaceInner`,
 * `TalentPartnerShell`, `TalentShellInner` — and could drift independently.
 *
 * This component is the single implementation. Each channel passes its own
 * `sidebar` / `topBar` props, its own optional `banner`, and its own views as
 * `children`.
 *
 * §REPOINTED — NO view, menu, role, route, demo datum or permission changed
 * when the channels were repointed here; only the duplicated layout wiring was
 * removed:
 *   - `src/components/core/CoreWorkspace.tsx`
 *   - `src/components/bws/BwsWorkspace.tsx`   (both shells)
 *   - `src/components/talent/TalentWorkspace.tsx`   (both shells)
 * Guarded by `scripts/validate-workspace-shell.mjs`, which fails if any channel
 * wires `Sidebar`/`TopBar` directly again.
 */
export interface WorkspaceShellProps {
  /** Props forwarded verbatim to the navigation rail. */
  sidebar: ComponentProps<typeof Sidebar>;
  /** Props forwarded verbatim to the workspace header. */
  topBar: ComponentProps<typeof TopBar>;
  /** Optional full-width row rendered between the header and the content. */
  banner?: ReactNode;
  /**
   * Optional overlay rendered as the LAST child of the outer container — the
   * position a modal must keep so channel-scoped CSS (e.g.
   * `.dark .talent-workspace …` in `src/index.css`) still applies to it.
   */
  overlay?: ReactNode;
  /** Extra class names for the outer container (a channel namespace). */
  className?: string;
  children: ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  sidebar,
  topBar,
  banner,
  overlay,
  className,
  children,
}) => (
  <div
    className={cn(
      className,
      'min-h-screen flex bg-[#F7F7F8] dark:bg-black text-zinc-900 dark:text-zinc-100 transition-colors'
    )}
  >
    <Sidebar {...sidebar} />

    <div className="flex-1 min-w-0 flex flex-col">
      <TopBar {...topBar} />

      {banner}

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
    </div>

    {overlay}
  </div>
);
