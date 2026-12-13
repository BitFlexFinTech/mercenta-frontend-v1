/**
 * §SIGN-IN REDESIGN (2026-12-13, owner instruction) — THE REAL SIGN-IN PAGE.
 *
 * THE DESIGN (owner's brief + mockup): a split screen.
 *   · LEFT  (60%) — the owner's supplied cover artwork `Sign in Page Cover 1.png`, used UNMODIFIED and
 *                   with NO overlay. It carries its own headline and mark, so nothing is added over it.
 *                   Served as AVIF with a JPEG fallback (2.9 MB master → 33 KB AVIF / 213 KB JPEG,
 *                   produced with the built-in `sips` tool — no new dependency).
 *   · RIGHT (40%) — the sign-in form on PURE BLACK (`#000000`), the brand's own `--mr-bg-deep`.
 *                   Hidden below `lg`, where a compact banner of the artwork sits above the form.
 *
 * EVERY COLOUR COMES FROM THE ONE THEME OWNER (`src/config/themes.ts`), never a literal: the page
 * applies the `brand-dark` theme's own CSS variables to its subtree, so the sign-in is always the
 * brand's black/white/orange page (owner decision D1-A: always dark) while the rest of the app keeps
 * the user's chosen appearance.
 *
 * §PASSWORD RESET (2026-12-13, owner decision D2-B) — REUSE, NOT REBUILD. The reset email and the
 * token handling are Supabase Auth's own (GoTrue, open source, already installed as
 * `@supabase/supabase-js`): `resetPasswordForEmail()` sends the link, the client's default
 * `detectSessionInUrl` turns the returned `type=recovery` link into a PASSWORD_RECOVERY event, and
 * `updateUser()` sets the new password. No custom email layer is involved.
 *
 * The `data-testid` hooks (`real-sign-in`, `sign-in-email`, `sign-in-password`, `sign-in-submit`,
 * `sign-in-error`) are KEPT — the deployed click-through specs select on them.
 */
import { useEffect, useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, Lock } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useApp } from '@/context/GlobalStateContext';
import { supabase } from '@/lib/supabase';
import { THEMES } from '@/config/themes';
import { CORPORATE_HOST } from '@/config/activeHost';
import { BRAND_NAME } from '@/config/brand';
import lockupWhite from '@/assets/mercenta-logo-lockup-white.svg';

/** §SIGN-IN REDESIGN — the ONE owner of the cover artwork, its sizes and its alternative text. */
const COVER = {
  jpg: '/imagery/signin-cover-1.jpg',
  avif: '/imagery/signin-cover-1.avif',
  bannerJpg: '/imagery/signin-cover-1-banner.jpg',
  bannerAvif: '/imagery/signin-cover-1-banner.avif',
  alt: 'A Mercenta partner carrying a large parcel on the brand orange, beside the words Your UK operation. In one place.',
};

/** The public marketing site — the ONE owner of the address is `activeHost.ts`. */
const MARKETING_ORIGIN = `https://${CORPORATE_HOST}`;

/** §R43 (2026-12-13) — THE APPROVED WHITE LOCKUP, USED UNALTERED. Pinned by
 *  `scripts/validate-signin-lockup.mjs`: the file is the brand pack's own `transparent-dark` master
 *  (white artwork for a dark background), byte-identical, with its own white fill doing the work. */
function SignInLockup({ className }: { className?: string }) {
  return <img src={lockupWhite} alt={BRAND_NAME} className={`w-auto ${className ?? ''}`} />;
}

type Mode = 'signin' | 'request-reset' | 'set-password';

/** §PASSWORD RESET — read the recovery marker at MODULE LOAD, before the Supabase client
 *  (`detectSessionInUrl`) can consume and clear the URL hash. This is the reliable signal; the
 *  PASSWORD_RECOVERY event below covers the case where the token arrives later. */
const RECOVERY_IN_URL =
  typeof window !== 'undefined' && /type=recovery/.test(window.location.hash);

/** The shared classes for the two inline notices and the accent controls. */
const NOTICE_ERROR =
  'border border-state-danger/40 bg-state-danger/10 px-3 py-2 text-sm text-state-danger';
const NOTICE_OK =
  'border border-[var(--mr-accent)]/40 bg-[var(--mr-accent)]/10 px-3 py-2 text-sm text-white/85';
const ACCENT_BUTTON =
  'w-full bg-[var(--mr-accent)] text-black hover:bg-[var(--mr-accent-600)] motion-reduce:transition-none';
const QUIET_LINK =
  'inline-flex items-center gap-1.5 rounded-sm text-sm text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mr-accent)] motion-reduce:transition-none';
const REVEAL_BUTTON =
  'absolute bottom-0 right-2 flex h-11 w-9 items-center justify-center rounded-md text-white/50 transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mr-accent)] motion-reduce:transition-none';

export function RealSignIn() {
  const { signInWithCredentials } = useApp();

  const [mode, setMode] = useState<Mode>(RECOVERY_IN_URL ? 'set-password' : 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /* §PASSWORD RESET — Supabase's recovery link carries `type=recovery` in the URL hash. The client
     (`src/lib/supabase.ts`) processes it by default (`detectSessionInUrl`) and also emits
     PASSWORD_RECOVERY. We check the hash immediately AND subscribe, so the set-password screen
     appears whether the event fires before or after this component mounts. */
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('set-password');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  function clearMessages() {
    setError(null);
    setNotice(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    clearMessages();
    const result = await signInWithCredentials(email, password);
    if (!result.ok) {
      setError(result.error ?? 'Sign-in failed.');
      setBusy(false);
    }
    /* On success the provider switches the environment and this screen unmounts, so `busy` is
       deliberately left set — the button must not flicker back to an enabled state. */
  }

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !email.trim()) return;
    setBusy(true);
    clearMessages();
    if (!supabase) {
      setError('Password reset is not available in this environment.');
      setBusy(false);
      return;
    }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    });
    setBusy(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    /* The same message whether or not the address has an account — never reveal which. */
    setNotice('If that email address has an account, a reset link is on its way.');
  }

  async function saveNewPassword(e: React.FormEvent) {
    e.preventDefault();
    if (busy || newPassword.length < 8) return;
    setBusy(true);
    clearMessages();
    if (!supabase) {
      setError('Password reset is not available in this environment.');
      setBusy(false);
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    /* The recovery token is spent; clear it from the address bar and return to sign-in. */
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setPassword('');
    setNewPassword('');
    setMode('signin');
    setNotice('Your password has been updated. Sign in with your new password.');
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
      <div className="grid min-h-screen lg:grid-cols-[64fr_36fr]">
        {/* ── LEFT — the supplied cover artwork, UNMODIFIED, with no overlay ──────────────── */}
        <div className="relative hidden overflow-hidden lg:block">
          <picture>
            <source srcSet={COVER.avif} type="image/avif" />
            <img
              src={COVER.jpg}
              alt={COVER.alt}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </picture>
        </div>

        {/* ── RIGHT — the black authentication panel ───────────────────────────────────────── */}
        <div className="relative flex flex-col justify-center px-6 py-14 sm:px-12 lg:px-14">
          {/* Mobile/tablet: a compact banner of the artwork above the form. The asset is a purpose-made
              wide crop (1200×506) so the framing is correct at every width, never a thin slice. */}
          <div className="relative mx-auto mb-8 aspect-[1200/506] w-full max-w-lg overflow-hidden rounded-xl lg:hidden">
            <picture>
              <source srcSet={COVER.bannerAvif} type="image/avif" />
              <img src={COVER.bannerJpg} alt={COVER.alt} className="h-full w-full object-cover" />
            </picture>
          </div>

          <div className="mx-auto w-full max-w-sm">
            <SignInLockup className="mb-8 h-11 lg:h-12" />

            {mode === 'signin' && (
              <>
                <h1 className="text-3xl font-semibold tracking-tight text-white">Welcome back.</h1>
                <p className="mt-2 text-sm text-white/70">Sign in to your Mercenta workspace.</p>

                <form onSubmit={submit} className="mt-8 space-y-5" data-testid="real-sign-in">
                  {/* §PHASE B — no `ariaLabel`: the visible label IS the accessible name (WCAG 2.5.3). */}
                  <Input
                    label="Email address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    dataTestid="sign-in-email"
                  />
                  <div className="relative">
                    <Input
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      dataTestid="sign-in-password"
                      className="[&_input]:pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className={REVEAL_BUTTON}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="flex justify-start">
                    <button
                      type="button"
                      onClick={() => {
                        clearMessages();
                        setMode('request-reset');
                      }}
                      className="text-sm text-[var(--mr-accent)] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mr-accent)]"
                    >
                      Forgot password?
                    </button>
                  </div>

                  {error && (
                    <p id="sign-in-error" role="alert" data-testid="sign-in-error" className={NOTICE_ERROR}>
                      {error}
                    </p>
                  )}
                  {notice && (
                    <p role="status" className={NOTICE_OK}>
                      {notice}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className={ACCENT_BUTTON}
                    disabled={busy || !email.trim() || !password}
                    loading={busy}
                    data-testid="sign-in-submit"
                  >
                    {busy ? 'Signing in…' : 'Sign in'}
                  </Button>
                </form>
              </>
            )}

            {mode === 'request-reset' && (
              <>
                <h1 className="text-3xl font-semibold tracking-tight text-white">Reset your password.</h1>
                <p className="mt-2 text-sm text-white/70">
                  Enter your email address and we&rsquo;ll send you a reset link.
                </p>

                <form onSubmit={requestReset} className="mt-8 space-y-5">
                  <Input
                    label="Email address"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    dataTestid="reset-email"
                  />
                  {error && (
                    <p role="alert" className={NOTICE_ERROR}>
                      {error}
                    </p>
                  )}
                  {notice && (
                    <p role="status" className={NOTICE_OK}>
                      {notice}
                    </p>
                  )}
                  <Button
                    type="submit"
                    size="lg"
                    className={ACCENT_BUTTON}
                    disabled={busy || !email.trim()}
                    loading={busy}
                    data-testid="reset-submit"
                  >
                    {busy ? 'Sending…' : 'Send reset link'}
                  </Button>
                </form>

                <button
                  type="button"
                  onClick={() => {
                    clearMessages();
                    setMode('signin');
                  }}
                  className={`mt-6 ${QUIET_LINK}`}
                >
                  Back to sign in
                </button>
              </>
            )}

            {mode === 'set-password' && (
              <>
                <h1 className="text-3xl font-semibold tracking-tight text-white">Set a new password.</h1>
                <p className="mt-2 text-sm text-white/70">
                  Choose a new password for your Mercenta workspace.
                </p>

                <form onSubmit={saveNewPassword} className="mt-8 space-y-5">
                  <div className="relative">
                    <Input
                      label="New password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      required
                      dataTestid="new-password"
                      className="[&_input]:pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showNewPassword}
                      className={REVEAL_BUTTON}
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-white/50">At least 8 characters.</p>

                  {error && (
                    <p role="alert" className={NOTICE_ERROR}>
                      {error}
                    </p>
                  )}
                  {notice && (
                    <p role="status" className={NOTICE_OK}>
                      {notice}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className={ACCENT_BUTTON}
                    disabled={busy || newPassword.length < 8}
                    loading={busy}
                    data-testid="new-password-submit"
                  >
                    {busy ? 'Updating…' : 'Update password'}
                  </Button>
                </form>
              </>
            )}

            {/* VISIBLE — this link is for users, so it is NOT hidden (owner instruction). */}
            <a href={MARKETING_ORIGIN} className={`mt-8 ${QUIET_LINK}`}>
              Back to {CORPORATE_HOST}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <p className="mt-4 flex items-center gap-2 text-xs text-white/50">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Secure connection
            </p>
          </div>

          {/* The Admin entrance — a tiny lock, no words, labelled for assistive technology. */}
          <button
            type="button"
            onClick={focusSignIn}
            aria-label="Admin login"
            title="Admin login"
            className="absolute bottom-5 right-5 rounded-md p-2 text-white/30 transition-colors hover:text-[var(--mr-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mr-accent)] motion-reduce:transition-none"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
