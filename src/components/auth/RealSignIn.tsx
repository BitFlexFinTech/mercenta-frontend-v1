/**
 * §SIGN-IN REDESIGN (2026-12-13, owner instruction) — THE REAL SIGN-IN PAGE.
 *
 * WHY THIS WAS REBUILT. The owner: *"why is it a plain boring design this is unacceptable… why is the
 * image on top? come on, thats stupid."* The old surface was a bare grey panel with two inputs — never
 * designed, and it hardcoded hex (`#F7F7F8`, `#FF6A00`) instead of reading the brand tokens.
 *
 * WHAT IT IS NOW — the STANDARD split sign-in, in the brand's DARK identity:
 *   · LEFT  — the owner's own photograph (`public/imagery/signin-hero.png`) full-height with the brand
 *             orange laid over it, so it blends into the dark page. Hidden below `lg`.
 *   · RIGHT — the sign-in form on the brand's dark surface.
 *   · bottom-right — a TINY LOCK (no words; labelled for screen readers) = the Admin login entrance.
 *   · below the form — a VISIBLE link back to the marketing site (it is FOR users, so it is not hidden).
 *
 * EVERY COLOUR COMES FROM THE ONE THEME OWNER (`src/config/themes.ts → BRAND_PALETTE`), never a literal:
 * the page applies the `brand-dark` theme's own CSS variables to its subtree, so the sign-in is always
 * the brand's black/white/orange page while the rest of the app keeps the user's chosen appearance.
 *
 * The `data-testid` hooks (`real-sign-in`, `sign-in-email`, `sign-in-password`, `sign-in-submit`) are
 * KEPT — the deployed click-through spec and the auth tests select on them.
 */
import { useState } from 'react';
import { Lock, ArrowUpRight } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useApp } from '@/context/GlobalStateContext';
import { THEMES } from '@/config/themes';
import { CORPORATE_HOST } from '@/config/activeHost';
import { BRAND_NAME } from '@/config/brand';
import lockupWhite from '@/assets/mercenta-logo-lockup-white.svg';

/** §SIGN-IN REDESIGN — the ONE owner of the sign-in's picture and its alternative text. */
const SIGN_IN_HERO = {
  src: '/imagery/signin-hero.png',
  alt: 'A pallet of Mercenta-labelled boxes being wrapped on a loading dock, with a Mercenta truck at the bay',
};

/** The public marketing site — the ONE owner of the address is `activeHost.ts`. */
const MARKETING_ORIGIN = `https://${CORPORATE_HOST}`;

/** §R43 (2026-12-13, owner instruction) — THE APPROVED WHITE LOCKUP, USED UNALTERED.
 *
 * The owner asked for the supplied WHITE/REVERSED lockup to be used if one exists, and explicitly NOT
 * to recolour or redraw anything. It exists. In the brand pack, "dark" means artwork for a dark
 * background: `Mercenta-Logo-Master-transparent-dark.svg` is the WHITE wordmark lockup (fills #FFFFFF
 * + the orange full stop, transparent background). It is the SAME artwork as the app's existing
 * `mercenta-logo-lockup-light.svg`, with only the fill inverted — proved byte-level: the pack's
 * "light" master is byte-for-byte identical (46,560 B, identical path data) to the app's dark-on-light
 * lockup, so geometry is unchanged. The white file is copied here VERBATIM (sha256 61738be2…,
 * 59× #FFFFFF + 1× #FF6A00) and used as-is — nothing is recoloured; its own white fill does the work.
 * The previous composed lockup (white MARK + typed brand name) is therefore retired. */
function SignInLockup({ className }: { className?: string }) {
  return <img src={lockupWhite} alt={BRAND_NAME} className={`h-12 w-auto ${className ?? ''}`} />;
}

export function RealSignIn() {
  const { signInWithCredentials } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await signInWithCredentials(email, password);
    if (!result.ok) {
      setError(result.error ?? 'Sign-in failed.');
      setBusy(false);
    }
    /* On success the provider switches the environment and this screen unmounts,
       so`busy`is deliberately left set — the button must not flicker back to
       an enabled state while the portal is mounting. */
  }

  /** The Admin lock is a signpost to THIS form (the app derives the role from the account). */
  function focusSignIn() {
    document.querySelector<HTMLInputElement>('[data-testid="sign-in-email"]')?.focus();
  }

  const dark = THEMES['brand-dark'].vars;

  return (
    <div
      className="min-h-screen font-display text-white"
      style={{ ...dark, backgroundColor: dark['--mr-bg-deep'] }}
    >
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* ── LEFT — the owner's photograph, full height, with the brand orange over it ───────── */}
        <div className="relative hidden overflow-hidden lg:block">
          <img
            src={SIGN_IN_HERO.src}
            alt={SIGN_IN_HERO.alt}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ backgroundColor: 'color-mix(in srgb, var(--mr-accent) 22%, transparent)' }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/40"
          />
          <div className="absolute inset-x-0 bottom-0 p-10">
            <SignInLockup />
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/80">
              Global brands. UK distribution. One operational layer from origin to shelf.
            </p>
          </div>
        </div>

        {/* ── RIGHT — the form on the brand's dark surface ────────────────────────────────────── */}
        <div className="relative flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-16">
          <div className="relative mb-10 h-40 overflow-hidden rounded-xl lg:hidden">
            <img src={SIGN_IN_HERO.src} alt={SIGN_IN_HERO.alt} className="h-full w-full object-cover" />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{ backgroundColor: 'color-mix(in srgb, var(--mr-accent) 22%, transparent)' }}
            />
          </div>

          <div className="mx-auto w-full max-w-sm">
            <SignInLockup className="mb-8 flex lg:hidden" />

            <h1 className="text-3xl font-semibold tracking-tight text-white">Sign in</h1>
            <p className="mt-2 text-sm text-white/70">Use the account Mercenta set up for you.</p>

            <form onSubmit={submit} className="mt-8 space-y-5" data-testid="real-sign-in">
        {/* §PHASE B —`ariaLabel`is deliberately NOT passed.`Input`already
            renders a`<label htmlFor>`for its visible`label`, and an
            `aria-label`OVERRIDES that label as the accessible name — so passing
            both would mean the visible text and the announced name are two
            separate strings that can drift apart, which is exactly what
            WCAG 2.5.3 (Label in Name) forbids. The visible label is the name. */}
        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          dataTestid="sign-in-email"
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          required
          dataTestid="sign-in-password"
        />

        {error && (
          <p
            id="sign-in-error"
            role="alert"
            data-testid="sign-in-error"
            className="border border-state-danger/40 bg-state-danger/10 px-3 py-2 text-sm text-state-danger"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          /* §SIGN-IN REDESIGN — the CTA is the brand's signal orange. The `accent` variant painted NO
             background here (measured: `rgba(0,0,0,0)` — its `ds-btn-accent` utility is not in this
             project's CSS), so the orange is applied from the theme's OWN variable. `text-black` is the
             brand black: white on #FF6A00 fails WCAG contrast, which is why the palette declares black
             as the on-accent colour. */
          className="w-full bg-[var(--mr-accent)] text-black hover:bg-[var(--mr-accent-600)]"
          disabled={busy || !email.trim() || !password}
          loading={busy}
          data-testid="sign-in-submit"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

            {/* VISIBLE — this link is for users, so it is NOT hidden (owner instruction). */}
            <a
              href={MARKETING_ORIGIN}
              className="mt-8 inline-flex items-center gap-1.5 rounded-sm text-sm text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mr-accent)]"
            >
              Back to {CORPORATE_HOST}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {/* The Admin entrance — a tiny lock, no words, labelled for assistive technology. */}
          <button
            type="button"
            onClick={focusSignIn}
            aria-label="Admin login"
            title="Admin login"
            className="absolute bottom-5 right-5 rounded-md p-2 text-white/30 transition-colors hover:text-[var(--mr-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mr-accent)]"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
