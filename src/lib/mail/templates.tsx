/**
 * §EM-B2 (2026-12-15) — THE SIX TRANSACTIONAL EMAILS (React Email, MIT), ONE OWNER.
 *
 * This is the HTML/design layer of the email set specified in
 * `docs/EMAIL_AUDIT_AND_PLAN.md` §EM-2 (E1–E6). Every template renders through the
 * ONE layout (`./layout`) and takes its colours from the ONE theme (`./emailTheme`).
 *
 * LINKS ARE NEVER INVENTED. A link is either built from the ONE host owner
 * (`resolvePlatformOrigin()`, so demo links to demo and app to app — §EM-5), or it is
 * an action URL handed in by the caller (Supabase Auth mints activation/reset links;
 * we render the URL we are given). The safety owner (`./safety`) refuses a send whose
 * link points at the wrong environment.
 *
 * NOTHING HERE SENDS ANYTHING. This module produces subject + preview + element; the
 * renderer (`renderEmail`) turns that into HTML and plain text. No trigger is wired.
 */
import type { ReactElement } from 'react';
import { EmailButton, EmailHeading, EmailLayout, EmailParagraph } from './layout';
import { resolvePlatformOrigin } from '@/config/activeHost';

export type EmailTemplateId =
  | 'application_received'
  | 'new_application_notice'
  | 'approved'
  | 'password_reset'
  | 'more_info_needed'
  | 'not_taken_forward';

export interface EmailTemplateDef<P> {
  id: EmailTemplateId;
  /** Internal label (never shown to a recipient). */
  label: string;
  subject: (props: P) => string;
  preview: (props: P) => string;
  element: (props: P) => ReactElement;
}

/* ── E1 · Application received — to the brand ─────────────────────────────── */
export interface ApplicationReceivedProps {
  contactName: string;
  companyName: string;
}
export const applicationReceived: EmailTemplateDef<ApplicationReceivedProps> = {
  id: 'application_received',
  label: 'Application received (to the brand)',
  subject: () => "We've received your application — Mercenta Partners",
  preview: (p) => `We have your application for ${p.companyName} and our team is reviewing it.`,
  element: (p) => (
    <EmailLayout preview={`We have your application for ${p.companyName} and our team is reviewing it.`}>
      <EmailHeading>Thank you for applying</EmailHeading>
      <EmailParagraph>Hi {p.contactName},</EmailParagraph>
      <EmailParagraph>
        Thank you for applying to work with Mercenta Partners. We have your application for{' '}
        {p.companyName} and our team is reviewing it. We will come back to you within two working days.
      </EmailParagraph>
      <EmailParagraph>If anything changes in the meantime, just reply to this email.</EmailParagraph>
      <EmailParagraph>— Mercenta Partners</EmailParagraph>
    </EmailLayout>
  ),
};

/* ── E2 · New application notice — to Mercenta ────────────────────────────── */
export interface NewApplicationNoticeProps {
  companyName: string;
  contactName: string;
  email: string;
  country: string;
  category: string;
  receivedDate: string;
}
export const newApplicationNotice: EmailTemplateDef<NewApplicationNoticeProps> = {
  id: 'new_application_notice',
  label: 'New application notice (to Mercenta)',
  subject: (p) => `New partner application: ${p.companyName}`,
  preview: (p) => `A new application has arrived from ${p.companyName}.`,
  element: (p) => (
    <EmailLayout preview={`A new application has arrived from ${p.companyName}.`}>
      <EmailHeading>A new application has arrived</EmailHeading>
      <EmailParagraph>Company: {p.companyName}</EmailParagraph>
      <EmailParagraph>Contact: {p.contactName}</EmailParagraph>
      <EmailParagraph>Email: {p.email}</EmailParagraph>
      <EmailParagraph>Country: {p.country}</EmailParagraph>
      <EmailParagraph>Category: {p.category}</EmailParagraph>
      <EmailParagraph>Received: {p.receivedDate}</EmailParagraph>
      <EmailButton href={resolvePlatformOrigin() + '/admin/applications'}>
        Review it in the platform
      </EmailButton>
    </EmailLayout>
  ),
};

/* ── E3 · Approved — welcome and activation ───────────────────────────────── */
export interface ApprovedProps {
  contactName: string;
  companyName: string;
  /** Minted by Supabase Auth — we render the URL we are given, never our own. */
  activationUrl: string;
}
export const approved: EmailTemplateDef<ApprovedProps> = {
  id: 'approved',
  label: 'Approved — welcome and activation',
  subject: () => "You're approved — welcome to Mercenta Partners",
  preview: (p) => `${p.companyName} has been approved. Set your password to get started.`,
  element: (p) => (
    <EmailLayout preview={`${p.companyName} has been approved. Set your password to get started.`}>
      <EmailHeading>Good news — you're approved</EmailHeading>
      <EmailParagraph>Hi {p.contactName},</EmailParagraph>
      <EmailParagraph>Good news — {p.companyName} has been approved.</EmailParagraph>
      <EmailParagraph>
        To get started, set your password using the button below. For your security the link expires in
        24 hours.
      </EmailParagraph>
      <EmailButton href={p.activationUrl}>Set your password</EmailButton>
      <EmailParagraph>
        Once you're in, the platform will walk you through your onboarding step by step. If the link has
        expired, you can ask for a new one from the sign-in screen.
      </EmailParagraph>
      <EmailParagraph>Welcome aboard.</EmailParagraph>
      <EmailParagraph>— Mercenta Partners</EmailParagraph>
    </EmailLayout>
  ),
};

/* ── E4 · Password reset ──────────────────────────────────────────────────── */
export interface PasswordResetProps {
  name: string;
  /** Minted by Supabase Auth — we render the URL we are given. */
  resetUrl: string;
}
export const passwordReset: EmailTemplateDef<PasswordResetProps> = {
  id: 'password_reset',
  label: 'Password reset',
  subject: () => 'Reset your Mercenta Partners password',
  preview: () => 'Use the button below to choose a new password. The link expires in 1 hour.',
  element: (p) => (
    <EmailLayout preview="Use the button below to choose a new password. The link expires in 1 hour.">
      <EmailHeading>Reset your password</EmailHeading>
      <EmailParagraph>Hi {p.name},</EmailParagraph>
      <EmailParagraph>
        We received a request to reset your Mercenta Partners password.
      </EmailParagraph>
      <EmailParagraph>
        Use the button below to choose a new one. For your security the link expires in 1 hour.
      </EmailParagraph>
      <EmailButton href={p.resetUrl}>Choose a new password</EmailButton>
      <EmailParagraph>
        If you didn't ask for this, you can ignore this email — your password will not change.
      </EmailParagraph>
      <EmailParagraph>— Mercenta Partners</EmailParagraph>
    </EmailLayout>
  ),
};

/* ── E5 · More information needed ─────────────────────────────────────────── */
export interface MoreInfoProps {
  contactName: string;
  companyName: string;
  whatWeNeed: string;
}
export const moreInfoNeeded: EmailTemplateDef<MoreInfoProps> = {
  id: 'more_info_needed',
  label: 'More information needed',
  subject: () => 'A quick question about your Mercenta Partners application',
  preview: (p) => `Before we can take ${p.companyName} further, we need one thing.`,
  element: (p) => (
    <EmailLayout preview={`Before we can take ${p.companyName} further, we need one thing.`}>
      <EmailHeading>A quick question</EmailHeading>
      <EmailParagraph>Hi {p.contactName},</EmailParagraph>
      <EmailParagraph>
        Thank you for your application for {p.companyName}. Before we can take it further we need one
        thing:
      </EmailParagraph>
      <EmailParagraph>{p.whatWeNeed}</EmailParagraph>
      <EmailParagraph>Just reply to this email and we'll pick it up from there.</EmailParagraph>
      <EmailParagraph>— Mercenta Partners</EmailParagraph>
    </EmailLayout>
  ),
};

/* ── E6 · Not taken forward ───────────────────────────────────────────────── */
export interface NotTakenForwardProps {
  contactName: string;
  companyName: string;
}
export const notTakenForward: EmailTemplateDef<NotTakenForwardProps> = {
  id: 'not_taken_forward',
  label: 'Not taken forward',
  subject: () => 'Your Mercenta Partners application',
  preview: () => 'An update on your Mercenta Partners application.',
  element: (p) => (
    <EmailLayout preview="An update on your Mercenta Partners application.">
      <EmailHeading>An update on your application</EmailHeading>
      <EmailParagraph>Hi {p.contactName},</EmailParagraph>
      <EmailParagraph>Thank you for taking the time to apply for {p.companyName}.</EmailParagraph>
      <EmailParagraph>
        We're not able to take this forward at the moment — our approved categories and capacity are
        limited, and this isn't a reflection of your business.
      </EmailParagraph>
      <EmailParagraph>We'd be glad to hear from you again in future.</EmailParagraph>
      <EmailParagraph>— Mercenta Partners</EmailParagraph>
    </EmailLayout>
  ),
};

/* ── The registry (one place every id maps to its template) ───────────────── */
export const EMAIL_TEMPLATES = {
  application_received: applicationReceived,
  new_application_notice: newApplicationNotice,
  approved,
  password_reset: passwordReset,
  more_info_needed: moreInfoNeeded,
  not_taken_forward: notTakenForward,
} as const;

/* ── The renderer: element → HTML + plain text, from the SAME source ──────── */
import { render } from '@react-email/render';

export interface RenderedEmail {
  id: EmailTemplateId;
  label: string;
  subject: string;
  html: string;
  text: string;
}

export async function renderEmail<P>(
  def: EmailTemplateDef<P>,
  props: P
): Promise<{ subject: string; html: string; text: string }> {
  const element = def.element(props);
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  return { subject: def.subject(props), html, text };
}

/**
 * Renders EVERY template with unmistakably-fake sample data, for the previews the
 * owner approves (§EM-6). The sample data is deliberately NOT a real brand.
 */
export async function renderAllEmailPreviews(): Promise<RenderedEmail[]> {
  const platform = resolvePlatformOrigin();
  const wrap = async <P,>(def: EmailTemplateDef<P>, props: P): Promise<RenderedEmail> => {
    const r = await renderEmail(def, props);
    return { id: def.id, label: def.label, subject: r.subject, html: r.html, text: r.text };
  };
  return [
    await wrap(applicationReceived, { contactName: 'Preview Contact', companyName: 'Example Brand Ltd' }),
    await wrap(newApplicationNotice, {
      companyName: 'Example Brand Ltd',
      contactName: 'Preview Contact',
      email: 'preview@example.com',
      country: 'United Kingdom',
      category: 'Grocery',
      receivedDate: '2026-12-15',
    }),
    await wrap(approved, {
      contactName: 'Preview Contact',
      companyName: 'Example Brand Ltd',
      activationUrl: platform + '/auth/activate?token=PREVIEW-TOKEN-NOT-REAL',
    }),
    await wrap(passwordReset, {
      name: 'Preview Contact',
      resetUrl: platform + '/auth/reset?token=PREVIEW-TOKEN-NOT-REAL',
    }),
    await wrap(moreInfoNeeded, {
      contactName: 'Preview Contact',
      companyName: 'Example Brand Ltd',
      whatWeNeed: 'A copy of your latest product compliance certificate.',
    }),
    await wrap(notTakenForward, { contactName: 'Preview Contact', companyName: 'Example Brand Ltd' }),
  ];
}


