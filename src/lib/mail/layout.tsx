/**
 * §EM-B2 (2026-12-15) — THE ONE EMAIL LAYOUT (React Email, MIT).
 *
 * Every email renders through THIS component. It is the only place the header,
 * the card, the legal footer and the unsubscribe line are defined, so no email
 * can have its own layout (§EM-3 of `docs/EMAIL_AUDIT_AND_PLAN.md`).
 *
 * COLOURS come from `./emailTheme` (the ONE owner) — never typed by hand here.
 * COMPANY DETAILS come from the ONE company owner (`@/config/company`) — never
 * retyped — so the footer cannot drift from the registered facts.
 * NO EXTERNAL TRACKING: no pixels, no third-party scripts, no external font.
 */
import type { ReactNode } from 'react';
import { Body, Container, Head, Hr, Html, Preview, Section, Text } from '@react-email/components';
import { EMAIL_THEME as T } from './emailTheme';
import { COMPANY_REGISTRATION, COMPANY_REGISTERED_OFFICE } from '@/config/company';

export interface EmailLayoutProps {
  /** The short line an inbox shows next to the subject (hidden inside the email). */
  preview: string;
  children: ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: T.pageBg, fontFamily: T.fontFamily, margin: 0, padding: '24px 12px' }}>
        <Container
          style={{
            backgroundColor: T.white,
            maxWidth: T.maxWidth,
            width: '100%',
            margin: '0 auto',
            borderRadius: T.radius,
            overflow: 'hidden',
          }}
        >
          <Section style={{ backgroundColor: T.black, padding: '20px 28px' }}>
            <Text style={{ color: T.white, fontSize: 18, fontWeight: 700, margin: 0, letterSpacing: '0.02em' }}>
              Mercenta<span style={{ color: T.orange }}>Partners</span>
            </Text>
          </Section>
          <Section style={{ padding: '28px' }}>{children}</Section>
          <Hr style={{ borderColor: T.line, margin: 0 }} />
          <Section style={{ padding: '20px 28px' }}>
            <Text style={{ color: T.muted, fontSize: 12, lineHeight: '18px', margin: 0 }}>
              {COMPANY_REGISTRATION.legalName}
              {COMPANY_REGISTERED_OFFICE ? ', ' + COMPANY_REGISTERED_OFFICE : ''}
            </Text>
            <Text style={{ color: T.muted, fontSize: 12, lineHeight: '18px', margin: '8px 0 0' }}>
              You received this email because you applied to, or work with, Mercenta Partners. To stop
              receiving these emails, reply to this message with the word unsubscribe.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** A body paragraph, at the mobile-safe size. */
export function EmailParagraph({ children }: { children: ReactNode }) {
  return (
    <Text style={{ color: T.ink, fontSize: T.bodyPx, lineHeight: '24px', margin: '0 0 16px' }}>
      {children}
    </Text>
  );
}

/** A heading inside the card. */
export function EmailHeading({ children }: { children: ReactNode }) {
  return (
    <Text style={{ color: T.black, fontSize: 20, fontWeight: 700, lineHeight: '28px', margin: '0 0 16px' }}>
      {children}
    </Text>
  );
}

/** The ONE full-width call-to-action button. */
export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={{ margin: '8px 0 20px' }}>
      <a
        href={href}
        style={{
          backgroundColor: T.orange,
          color: T.white,
          borderRadius: T.radius,
          padding: '12px 20px',
          fontSize: T.bodyPx,
          fontWeight: 600,
          textDecoration: 'none',
          display: 'inline-block',
        }}
      >
        {children}
      </a>
    </Section>
  );
}
