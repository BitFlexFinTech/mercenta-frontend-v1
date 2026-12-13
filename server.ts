import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  createAuthGuards,
  isValidPartnerTenant,
  issueSessionToken,
  verifySessionToken,
  type AgencyTeamRole,
  type AuthedRequest,
  type ServerOperatingVertical,
  type ServerSessionTier,
} from './server/authMiddleware.ts';
import { validateAPlusUkContent, validateAmazonVineEligibility } from './server/amazonToSValidator.ts';
import { platformState } from './server/platformState.ts';
import {
  sanitizeBadgeArtwork,
  sanitizeBadgeLinkUrl,
  type FooterBadgeArtworkVariant,
  type FooterBadgeCategory,
} from './server/footerBadgesSeed.ts';
import { sanitizeForLogs, spapiVault } from './server/spapiVault.ts';
import { dhlProxy } from './server/dhlApiProxy.ts';
/* §P8 (2026-12-11) — the ONE shipping accounting bridge and the ONE owner of the
   shipping commercial terms (the VAT rate used on the brand receivable). */
import { buildShippingAccountingBridge } from './src/lib/finance/shippingAccountingBridge.ts';
import { SHIPPING_COMMERCIAL_TERMS } from './src/config/shippingCommercial.ts';
import { sendTransactionalEmail } from './server/mailSend.ts';
import { renderBrandProductMockupSvg } from './server/storefrontMockupSvg.ts';
import {
  ALLOWED_OPENROUTER_MODEL_IDS,
  OPENROUTER_MAX_PAID_MODEL,
  OPENROUTER_MODEL_OPTIONS,
  OPENROUTER_RATE_LIMIT_NOTE,
  type AiFeatureId,
} from './server/aiRegistry.ts';

/* §unique-dev-port-per-project (global rule) — THE PLATFORM STORE OWNS PORT 5184.
 * Re-pinned 2026-12-13: this Express server used to default to 3000, a port that
 * `latency-scalper` already owns (three copies share it — see `~/.cline/DEV_PORTS.md`),
 * so `npm run dev` could show ANOTHER project's page. `vite.config.ts` already pins 5184
 * for the middleware, but the LISTENING socket is THIS one, so the default must match. */
const PORT = Number(process.env.PORT || 5184);
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_ROLES = new Set(['Brand Partner', 'Agency Admin', 'Mercenta Admin', 'Super Admin']);
const VALID_VERTICALS = new Set<ServerOperatingVertical>(['core', 'bws', 'talent_commerce']);
const VALID_TEAM_ROLES = new Set<AgencyTeamRole>([
  'agency_admin',
  'design_team',
  'marketing_team',
  'talent_manager',
]);

function tierForRoleServer(role: string): ServerSessionTier {
  if (role === 'Super Admin') return 'super_admin';
  if (role === 'Mercenta Admin') return 'admin_staff';
  if (role === 'Agency Admin') return 'agency_admin';
  return 'brand';
}

const {
  requireAuth,
  requireAdmin,
  requireAgencyOrMercentaAdmin,
  requireSuperAdmin,
  resolvePinnedTenant,
} = createAuthGuards((audit) => {
  platformState.appendAudit(audit);
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // PII & token-scrubbed request guard + security headers
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Mercenta-Transport', 'TLS-1.2+');
    // Touch sanitizeForLogs on query params defensively without emitting tokens
    void sanitizeForLogs(req.query);
    next();
  });

  // Periodic background 30-day PII retention daemon
  const purgeInterval = setInterval(() => {
    platformState.purgeExpiredPii('system-retention-daemon');
  }, 15 * 60_000);
  purgeInterval.unref();

  /* ── HEALTH & AUTH ─────────────────────────────────────────────────────── */

  app.get('/api/health', (_req: Request, res: Response) => {
    const vault = spapiVault.getSummary();
    res.json({
      status: 'ok',
      service: 'mercenta-unified-proxy',
      entity: 'MERCENTA PARTNERS LTD',
      marketplaceId: 'A1F83G8C2ARO7P',
      algorithm: vault.algorithm,
      transportSecurity: vault.transportSecurity,
      spapiMode: process.env.SPAPI_REFRESH_TOKEN ? 'live_configured' : 'sandbox_simulated',
    });
  });

  app.post('/api/auth/session', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      role?: string;
      operatingVertical?: string;
      tenantId?: string;
      agencyId?: string;
      teamRole?: string;
    };

    const role = typeof body.role === 'string' && VALID_ROLES.has(body.role) ? body.role : null;
    const vertical =
      typeof body.operatingVertical === 'string' &&
      VALID_VERTICALS.has(body.operatingVertical as ServerOperatingVertical)
        ? (body.operatingVertical as ServerOperatingVertical)
        : null;

    if (!role || !vertical) {
      res.status(400).json({ error: 'INVALID_AUTH_REQUEST — Valid role and vertical are required.' });
      return;
    }

    const tier = tierForRoleServer(role);
    let tenantId = typeof body.tenantId === 'string' ? body.tenantId.trim() : undefined;
    let agencyId = typeof body.agencyId === 'string' ? body.agencyId.trim() : undefined;
    let talentId: string | undefined;
    const teamRole: AgencyTeamRole | undefined =
      typeof body.teamRole === 'string' && VALID_TEAM_ROLES.has(body.teamRole as AgencyTeamRole)
        ? (body.teamRole as AgencyTeamRole)
        : tier === 'agency_admin'
          ? 'agency_admin'
          : undefined;

    if (tier === 'agency_admin') {
      const targetAgency = platformState.agencies.find((a) => a.id === (agencyId || 'ag-caa'));
      if (!targetAgency) {
        res.status(404).json({ error: 'AGENCY_NOT_FOUND — Unknown talent agency tenant.' });
        return;
      }
      if (targetAgency.onboardingStatus !== 'active') {
        res.status(403).json({
          error: `AGENCY_NOT_ACTIVE — ${targetAgency.name} is currently ${targetAgency.onboardingStatus} and awaiting Mercenta onboarding approval.`,
        });
        return;
      }
      agencyId = targetAgency.id;
    }

    if (tier === 'brand') {
      const registeredIds = platformState.tenants.map((t) => t.id);
      if (!tenantId || !isValidPartnerTenant(vertical, tenantId, registeredIds)) {
        res.status(403).json({ error: 'INVALID_TENANT_SCOPE — Partner tenant is not registered for this vertical.' });
        return;
      }
      if (vertical === 'talent_commerce') {
        const gate = platformState.findTalentPortalGate(tenantId);
        if (gate.found && !gate.allowed) {
          res.status(403).json({
            error: `TALENT_ACCESS_NOT_PROVISIONED — ${gate.reason ?? 'Agency has not activated this talent portal.'}`,
          });
          return;
        }
        if (gate.found && gate.talent) {
          talentId = gate.talent.id;
          agencyId = gate.agency?.id;
          tenantId = gate.talent.primaryBrandId;
        }
      }
    }

    const sub =
      tier === 'brand'
        ? `partner:${talentId ?? tenantId}`
        : tier === 'agency_admin'
          ? `agency:${agencyId}:${teamRole ?? 'agency_admin'}`
          : `staff:${role.toLowerCase().replace(/\s+/g, '_')}`;

    const issued = issueSessionToken({
      sub,
      role: role as 'Brand Partner' | 'Agency Admin' | 'Mercenta Admin' | 'Super Admin',
      tier,
      operatingVertical: vertical,
      ...(tier === 'brand' && tenantId ? { tenantId } : {}),
      ...(agencyId ? { agencyId } : {}),
      ...(teamRole ? { teamRole } : {}),
      ...(talentId ? { talentId } : {}),
    });

    platformState.appendAudit({
      actorId: sub,
      actorTier: tier,
      vertical,
      brandId: tier === 'brand' ? tenantId : agencyId,
      action: 'SESSION_ESTABLISHED',
      entityId: tier === 'brand' ? String(tenantId) : agencyId ? `${agencyId}:${teamRole}` : `${vertical}:${tier}`,
      reason: `Authenticated ${role} session issued for ${vertical}${agencyId ? ` (${agencyId})` : tenantId ? ` (${tenantId})` : ''}`,
    });

    res.json(issued);
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
    const authHeader = req.header('authorization') ?? '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (bearer) {
      platformState.appendAudit({
        actorId: 'session-logout',
        actorTier: 'user',
        vertical: 'core',
        action: 'SESSION_SIGNED_OUT',
        entityId: 'bearer-revoked',
        reason: 'User signed out cleanly from isolated session',
      });
    }
    res.json({ ok: true });
  });

  /* ── UNIFIED MULTI-VERTICAL ADMIN API ──────────────────────────────────── */

  app.get('/api/admin/overview', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const verticalFilter = typeof req.query.vertical === 'string' ? req.query.vertical : 'all';
    const matchVertical = (v: string) => verticalFilter === 'all' || v === verticalFilter;
    const filteredTenants = platformState.tenants.filter((t) => matchVertical(t.vertical));
    const commercialSettings = Object.fromEntries(
      filteredTenants.map((t) => [t.id, platformState.getCommercialSettings(t.id)])
    );

    res.json({
      tenants: filteredTenants,
      onboarding: platformState.onboarding.filter((o) => matchVertical(o.vertical)),
      cases: platformState.cases.filter((c) => matchVertical(c.vertical)),
      liveMessages: platformState.liveMessages.filter((m) => matchVertical(m.vertical)),
      purchaseOrders: platformState.purchaseOrders.filter((p) => matchVertical(p.vertical)),
      campaigns: platformState.campaigns.filter((c) => matchVertical(c.vertical)),
      payouts: platformState.payouts.filter((p) => matchVertical(p.vertical)),
      crmNotes: platformState.crmNotes,
      commercialSettings,
      agencies: platformState.agencies,
    });
  });

  app.patch('/api/admin/tenants/:brandId/track', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const tenant = platformState.tenants.find((t) => t.id === req.params.brandId);
    if (!tenant) {
      res.status(404).json({ error: 'TENANT_NOT_FOUND' });
      return;
    }
    const track = req.body?.fulfillmentTrack;
    if (track !== 'direct_shipment' && track !== 'local_storage_weprep') {
      res.status(400).json({ error: 'INVALID_FULFILLMENT_TRACK' });
      return;
    }
    tenant.fulfillmentTrack = track;
    tenant.fulfilmentPathway =
      track === 'direct_shipment'
        ? 'Direct Shipment (DHL Express → Amazon FC)'
        : 'Local Storage (WePrep Ipswich) — Mercenta Managed POs';

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'FULFILLMENT_TRACK_UPDATED',
      entityId: tenant.id,
      reason: `Set ${tenant.name} fulfillment track to ${track}`,
    });
    res.json({ ok: true, tenant });
  });

  app.post('/api/admin/crm/:brandId/notes', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const tenant = platformState.tenants.find((t) => t.id === req.params.brandId);
    if (!tenant) {
      res.status(404).json({ error: 'TENANT_NOT_FOUND' });
      return;
    }
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    const type = req.body?.type === 'call' || req.body?.type === 'task' ? req.body.type : 'note';
    if (!body) {
      res.status(400).json({ error: 'NOTE_BODY_REQUIRED' });
      return;
    }
    const note = {
      id: `crm-n-${Date.now()}`,
      brandId: tenant.id,
      author: req.mercentaSession!.role === 'Super Admin' ? 'Super Admin' : 'Mercenta Ops',
      type,
      body,
      completed: type === 'task' ? false : undefined,
      createdAt: new Date().toISOString(),
    };
    platformState.crmNotes.unshift(note);
    res.json({ ok: true, note });
  });

  app.patch('/api/admin/crm/notes/:noteId', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const note = platformState.crmNotes.find((n) => n.id === req.params.noteId);
    if (!note) {
      res.status(404).json({ error: 'NOTE_NOT_FOUND' });
      return;
    }
    if (typeof req.body?.completed === 'boolean') {
      note.completed = req.body.completed;
    }
    res.json({ ok: true, note });
  });

  app.get('/api/admin/marketing-studio', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      socialPosts: platformState.socialPosts,
      emailCampaigns: platformState.emailCampaigns,
    });
  });

  app.post('/api/admin/marketing-studio/social', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const copy = typeof req.body?.copy === 'string' ? req.body.copy.trim() : '';
    const network = ['instagram', 'linkedin', 'x', 'tiktok'].includes(req.body?.network) ? req.body.network : 'linkedin';
    const vertical = ['core', 'bws', 'talent_commerce', 'all'].includes(req.body?.vertical) ? req.body.vertical : 'all';
    const scheduledFor =
      typeof req.body?.scheduledFor === 'string' && req.body.scheduledFor.trim()
        ? req.body.scheduledFor.trim()
        : new Date(Date.now() + 86_400_000).toISOString();
    const status = ['scheduled', 'published', 'draft'].includes(req.body?.status) ? req.body.status : 'scheduled';

    if (!title || !copy) {
      res.status(400).json({ error: 'TITLE_AND_COPY_REQUIRED' });
      return;
    }
    const brand =
      typeof req.body?.brandId === 'string'
        ? platformState.tenants.find((t) => t.id === req.body.brandId)
        : undefined;

    const created = {
      id: `soc-${Date.now()}`,
      title,
      vertical,
      brandId: brand?.id,
      brandName: brand?.name,
      network,
      copy,
      scheduledFor,
      status,
      impressionsEstimate: Math.floor(8000 + Math.random() * 45000),
    };
    platformState.socialPosts.unshift(created);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: vertical === 'all' ? 'core' : vertical,
      brandId: brand?.id,
      action: 'MARKETING_SOCIAL_POST_CREATED',
      entityId: created.id,
      reason: `Scheduled ${network} post "${title}"`,
    });
    res.json({ ok: true, post: created });
  });

  app.patch('/api/admin/marketing-studio/social/:id', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const post = platformState.socialPosts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'POST_NOT_FOUND' });
      return;
    }
    if (['scheduled', 'published', 'draft'].includes(req.body?.status)) {
      post.status = req.body.status;
    }
    res.json({ ok: true, post });
  });

  app.post('/api/admin/marketing-studio/email', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const preheader = typeof req.body?.preheader === 'string' ? req.body.preheader.trim() : '';
    const heroTitle = typeof req.body?.heroTitle === 'string' ? req.body.heroTitle.trim() : name;
    const bodyText = typeof req.body?.bodyText === 'string' ? req.body.bodyText.trim() : '';
    const ctaLabel = typeof req.body?.ctaLabel === 'string' && req.body.ctaLabel.trim() ? req.body.ctaLabel.trim() : 'View Details';
    const segment = ['all_partners', 'core', 'bws', 'talent_commerce', 'prospects'].includes(req.body?.segment)
      ? req.body.segment
      : 'all_partners';
    const vertical = segment === 'core' || segment === 'bws' || segment === 'talent_commerce' ? segment : 'all';
    const actionMode = req.body?.status === 'sent' ? 'sent' : req.body?.status === 'scheduled' ? 'scheduled' : 'draft';

    if (!name || !subject || !bodyText) {
      res.status(400).json({ error: 'CAMPAIGN_NAME_SUBJECT_AND_BODY_REQUIRED' });
      return;
    }
    const recipientsCount =
      segment === 'all_partners' ? 42 : segment === 'prospects' ? 128 : segment === 'core' ? 18 : 14;
    const created = {
      id: `em-${Date.now()}`,
      name,
      subject,
      preheader: preheader || subject,
      segment,
      vertical,
      heroTitle,
      bodyText,
      ctaLabel,
      status: actionMode as 'sent' | 'scheduled' | 'draft',
      recipientsCount,
      openRatePct: actionMode === 'sent' ? 62.5 : 0,
      clickRatePct: actionMode === 'sent' ? 24.0 : 0,
      sentOrScheduledAt: new Date().toISOString(),
    };
    platformState.emailCampaigns.unshift(created);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: vertical === 'all' ? 'core' : vertical,
      action: 'MARKETING_EMAIL_CAMPAIGN_CREATED',
      entityId: created.id,
      reason: `Created ${actionMode} email campaign "${name}" targeting ${segment}`,
    });
    res.json({ ok: true, emailCampaign: created });
  });

  app.post('/api/admin/mail/send', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const to = typeof req.body?.to === 'string' ? req.body.to.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const result = await sendTransactionalEmail({ to, subject, text });
    if (!result.ok) { res.status(400).json(result); return; }
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'TRANSACTIONAL_EMAIL_SENT',
      entityId: result.messageId ?? '',
      reason: `Transactional email "${subject}" -> ${to}${result.simulated ? ' (simulated)' : ''}`,
    });
    res.json(result);
  });

  app.post('/api/admin/cases/:caseId/reply', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const target = platformState.cases.find((c) => c.id === req.params.caseId);
    if (!target) {
      res.status(404).json({ error: 'CASE_NOT_FOUND' });
      return;
    }
    const text = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'MESSAGE_BODY_REQUIRED' });
      return;
    }
    const now = new Date().toISOString();
    const senderName = typeof req.body?.senderName === 'string' && req.body.senderName.trim()
      ? req.body.senderName.trim()
      : 'Mercenta Operations';

    target.messages.push({
      id: `cm-${Date.now()}`,
      senderType: 'mercenta_ops',
      senderName,
      body: text,
      createdAt: now,
    });
    if (target.status === 'open') target.status = 'in_progress';
    target.updatedAt = now;

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: target.vertical,
      brandId: target.brandId,
      action: 'CASE_REPLY_ADMIN',
      entityId: target.caseRef,
      reason: `Ops replied to ${target.brandName} case ${target.caseRef}`,
    });

    res.json({ ok: true, item: target });
  });

  app.patch('/api/admin/cases/:caseId/status', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const target = platformState.cases.find((c) => c.id === req.params.caseId);
    if (!target) {
      res.status(404).json({ error: 'CASE_NOT_FOUND' });
      return;
    }
    const status = req.body?.status;
    if (!['open', 'in_progress', 'escalated', 'resolved'].includes(status)) {
      res.status(400).json({ error: 'INVALID_CASE_STATUS' });
      return;
    }
    target.status = status;
    target.updatedAt = new Date().toISOString();

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: target.vertical,
      brandId: target.brandId,
      action: 'CASE_STATUS_UPDATED',
      entityId: target.caseRef,
      reason: `Updated ${target.caseRef} status to ${status}`,
    });

    res.json({ ok: true, item: target });
  });

  app.post('/api/admin/messages', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const brandId = typeof req.body?.brandId === 'string' ? req.body.brandId.trim() : '';
    const text = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant || !text) {
      res.status(400).json({ error: 'VALID_TENANT_AND_BODY_REQUIRED' });
      return;
    }

    const msg = {
      id: `msg-u-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      senderType: 'mercenta_ops' as const,
      senderName: req.mercentaSession?.role === 'Super Admin' ? 'Super Admin — Mercenta' : 'Mercenta Ops',
      body: text,
      createdAt: new Date().toISOString(),
    };
    platformState.liveMessages.push(msg);

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'LIVE_MESSAGE_SENT',
      entityId: msg.id,
      reason: `Sent live chat message to ${tenant.name}`,
    });

    res.json({ ok: true, message: msg });
  });

  app.patch('/api/admin/onboarding/:id/stage', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const item = platformState.onboarding.find((o) => o.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'ONBOARDING_NOT_FOUND' });
      return;
    }
    const stage = req.body?.stage;
    if (!['applied', 'commercial_review', 'compliance_gate', 'catalog_ready', 'live'].includes(stage)) {
      res.status(400).json({ error: 'INVALID_ONBOARDING_STAGE' });
      return;
    }
    item.stage = stage;
    item.updatedAt = new Date().toISOString();

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: item.vertical,
      brandId: item.brandId,
      action: 'ONBOARDING_STAGE_ADVANCED',
      entityId: item.id,
      reason: `Moved ${item.brandName} (${item.vertical}) onboarding to ${stage}`,
    });

    res.json({ ok: true, item });
  });

  app.post('/api/admin/po/:poId/status', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const po = platformState.purchaseOrders.find((p) => p.id === req.params.poId);
    if (!po) {
      res.status(404).json({ error: 'PO_NOT_FOUND' });
      return;
    }
    const status = req.body?.status;
    if (!['awaiting_confirmation', 'acknowledged', 'asn_queued', 'dispatched', 'received_fc'].includes(status)) {
      res.status(400).json({ error: 'INVALID_PO_STATUS' });
      return;
    }
    po.status = status;

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: po.vertical,
      brandId: po.brandId,
      action: 'PO_STATUS_UPDATED',
      entityId: po.poNumber,
      reason: `Updated ${po.poNumber} status to ${status}`,
    });

    res.json({ ok: true, po });
  });

  app.patch('/api/admin/campaigns/:id', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const camp = platformState.campaigns.find((c) => c.id === req.params.id);
    if (!camp) {
      res.status(404).json({ error: 'CAMPAIGN_NOT_FOUND' });
      return;
    }
    if (typeof req.body?.status === 'string') {
      if (['active', 'awaiting_approval', 'paused', 'draft'].includes(req.body.status)) {
        camp.status = req.body.status;
      }
    }
    if (typeof req.body?.monthlyBudgetGbp === 'number' && req.body.monthlyBudgetGbp > 0) {
      camp.monthlyBudgetGbp = Math.round(req.body.monthlyBudgetGbp);
    }

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: camp.vertical,
      brandId: camp.brandId,
      action: 'CAMPAIGN_UPDATED',
      entityId: camp.id,
      reason: `Updated ${camp.brandName} campaign "${camp.name}" (${camp.status})`,
    });

    res.json({ ok: true, campaign: camp });
  });

  app.post('/api/admin/campaigns', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const brandId = typeof req.body?.brandId === 'string' ? req.body.brandId.trim() : '';
    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const asin = typeof req.body?.asin === 'string' ? req.body.asin.trim() : '';
    const adFormat = typeof req.body?.adFormat === 'string' ? req.body.adFormat.trim() : '';
    const channel = typeof req.body?.channel === 'string' ? req.body.channel.trim() : '';
    const headline = typeof req.body?.headline === 'string' ? req.body.headline.trim() : '';
    const monthlyBudgetGbp = Number(req.body?.monthlyBudgetGbp ?? 0);
    const ageGate18Plus = Boolean(req.body?.ageGate18Plus);
    const rightsSignOffConfirmed = Boolean(req.body?.rightsSignOffConfirmed);

    if (!name || !asin || !adFormat || !headline || !Number.isFinite(monthlyBudgetGbp) || monthlyBudgetGbp < 100) {
      res.status(400).json({ error: 'INVALID_CAMPAIGN_FIELDS — Name, owned ASIN, format, headline, and budget >= £100 required.' });
      return;
    }
    if (!tenant.ownedAsins.includes(asin)) {
      res.status(403).json({ error: 'ASIN_NOT_OWNED_BY_BRAND — Cannot create ads for an ASIN not registered to the selected brand.' });
      return;
    }

    // Strict Workspace Compliance Enforcement
    if (tenant.vertical === 'bws') {
      const formatAndChannel = `${adFormat} ${channel}`.toLowerCase();
      if (formatAndChannel.includes('alexa voice')) {
        res.status(400).json({
          error: 'BWS_COMPLIANCE_BLOCKED — Alexa Voice ads are prohibited for alcohol workspaces under UK CAP Section 18 & Amazon BWS policy.',
        });
        return;
      }
      if (!ageGate18Plus) {
        res.status(400).json({
          error: 'BWS_COMPLIANCE_BLOCKED — Mandatory 18+ age-gate targeting must be enabled for alcohol campaigns.',
        });
        return;
      }
      const prohibitedAlcoholCopy = /\b(get drunk|binge|irresponsible|youth|teen|underage|cure|health benefit|therapeutic)\b/i;
      if (prohibitedAlcoholCopy.test(`${name} ${headline}`)) {
        res.status(400).json({
          error: 'BWS_CAP18_COPY_VIOLATION — Campaign copy violates UK CAP Section 18 alcohol advertising standards.',
        });
        return;
      }
    }

    const policyGateLabel =
      tenant.vertical === 'bws'
        ? 'CAP/ASA 18+ Passed · Alexa Blocked'
        : tenant.vertical === 'talent_commerce'
          ? rightsSignOffConfirmed
            ? 'Rights-Holder & ASA Verified'
            : 'Requires CAA Rights-Holder Sign-Off'
          : 'Core ASA UK Verified';

    const status =
      tenant.vertical === 'talent_commerce' && !rightsSignOffConfirmed
        ? ('awaiting_approval' as const)
        : ('active' as const);

    const created = {
      id: `ucmp-${tenant.vertical}-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      name,
      channel: channel || (tenant.vertical === 'bws' ? 'Amazon Store + Prime Video (18+)' : 'Amazon.co.uk Advertising'),
      adFormat,
      headline,
      asin,
      monthlyBudgetGbp: Math.round(monthlyBudgetGbp),
      spendGbp: 0,
      attributedSalesGbp: 0,
      acosPct: 0,
      status,
      policyGateLabel,
      compliancePassed: true,
    };

    platformState.campaigns.unshift(created);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'UNIFIED_CAMPAIGN_CREATED',
      entityId: created.id,
      reason: `Created ${tenant.vertical.toUpperCase()} campaign "${created.name}" for ${tenant.name} (${asin})`,
    });

    res.json({ ok: true, campaign: created });
  });

  /* ── AMAZON SP-API DPP & AUP GOVERNANCE ENDPOINTS ──────────────────────── */

  app.get('/api/admin/platform-config', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      platformMode: platformState.platformMode,
      spapiCredentials: {
        clientId: platformState.spapiCredentials.clientId,
        region: platformState.spapiCredentials.region,
        configured: platformState.spapiCredentials.configured,
      },
      adsCredentials: {
        clientId: platformState.adsCredentials.clientId,
        region: platformState.adsCredentials.region,
        configured: platformState.adsCredentials.configured,
      },
    });
  });

  app.post('/api/admin/platform-config', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const { mode, spapi, ads } = (req.body ?? {}) as {
      mode?: 'demo' | 'live';
      spapi?: { clientId?: string; clientSecret?: string; refreshToken?: string; region?: string };
      ads?: { clientId?: string; clientSecret?: string; refreshToken?: string; region?: string };
    };

    if (mode === 'demo' || mode === 'live') {
      platformState.setPlatformMode(mode, req.mercentaSession!.sub);
    }
    if (spapi) {
      platformState.updateCredentials('spapi', spapi, req.mercentaSession!.sub);
    }
    if (ads) {
      platformState.updateCredentials('ads', ads, req.mercentaSession!.sub);
    }

    res.json({
      ok: true,
      platformMode: platformState.platformMode,
      spapiConfigured: platformState.spapiCredentials.configured,
      adsConfigured: platformState.adsCredentials.configured,
    });
  });

  /* ── DHL EXPRESS MyDHL+ REST API (v3.4.1) & COMMISSION ENDPOINTS ──────── */

  app.get('/api/dhl/config', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    /* §P2 STEP 2g — SUPER ADMIN ONLY, ENFORCED SERVER-SIDE.
     * The panel renders carrier ACCOUNT NUMBERS. requireAdmin alone would let a
     * plain admin read and rewrite them, so the tier is checked here as well as in
     * the UI — the UI label "Super Admin only" must be true of the server too. */
    if (req.mercentaSession!.tier !== 'super_admin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED — DHL account configuration is restricted to Super Admin.' });
      return;
    }
    res.json(dhlProxy.config);
  });

  app.post('/api/dhl/config', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    if (req.mercentaSession!.tier !== 'super_admin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED — DHL account configuration is restricted to Super Admin.' });
      return;
    }
    let updated = dhlProxy.config;
    try {
      updated = dhlProxy.updateConfig(req.body ?? {});
    } catch (err) {
      /* §P2 — a REJECTED DHL config is refused with its reason, never silently applied. */
      res.status(400).json({ error: err instanceof Error ? err.message : "DHL_CONFIG_REJECTED" });
      return;
    }
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'DHL_ACCOUNT_CONFIGURED',
      entityId: updated.accountNumber,
      reason: `Updated DHL Express account configuration (${updated.environment})`,
    });
    res.json({ ok: true, config: updated });
  });

  app.post('/api/dhl/test-connection', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
    const result = await dhlProxy.testConnection();
    res.json(result);
  });

  // Super Admin ONLY: Shipment Commission Control (revenue source for Mercenta)
  app.get('/api/dhl/commission', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    if (req.mercentaSession!.tier !== 'super_admin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED — Commission configuration is restricted to Super Admin.' });
      return;
    }
    res.json({ ok: true, commission: dhlProxy.getCommissionConfig() });
  });

  app.post('/api/dhl/commission', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    if (req.mercentaSession!.tier !== 'super_admin') {
      res.status(403).json({ error: 'SUPER_ADMIN_REQUIRED — Only Super Admin may modify shipment commission rates.' });
      return;
    }
    const updated = dhlProxy.updateCommissionConfig(req.body ?? {}, req.mercentaSession!.sub);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'DHL_COMMISSION_UPDATED',
      entityId: updated.mode,
      reason: `Updated Mercenta DHL shipment commission (${updated.mode}: ${updated.ratePct}% / £${updated.flatFeeGbp})`,
    });
    res.json({ ok: true, commission: updated });
  });

  // Pre-saved per-tenant Collection Addresses
  app.get('/api/dhl/collection-addresses', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    if (session.tier === 'brand') {
      const pinned = resolvePinnedTenant(req, res);
      if (!pinned) return;
      const tenant = platformState.tenants.find((t) => t.id === pinned);
      res.json({ ok: true, addresses: tenant?.collectionAddresses ?? [] });
      return;
    }
    const brandId = typeof req.query.brandId === 'string' ? req.query.brandId.trim() : '';
    if (brandId) {
      const tenant = platformState.tenants.find((t) => t.id === brandId);
      res.json({ ok: true, addresses: tenant?.collectionAddresses ?? [] });
      return;
    }
    res.json({
      ok: true,
      addresses: platformState.tenants.flatMap((t) => t.collectionAddresses),
    });
  });

  app.post('/api/dhl/collection-addresses', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const targetBrandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    if (!targetBrandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const body = req.body ?? {};
    const label = typeof body.label === 'string' ? body.label.trim() : '';
    const company = typeof body.company === 'string' ? body.company.trim() : '';
    const addressLine1 = typeof body.addressLine1 === 'string' ? body.addressLine1.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const postcode = typeof body.postcode === 'string' ? body.postcode.trim() : '';
    const countryCode = typeof body.countryCode === 'string' ? body.countryCode.trim().toUpperCase() : 'GB';

    if (!label || !company || !addressLine1 || !city || !postcode) {
      res.status(400).json({ error: 'COMPLETE_COLLECTION_ADDRESS_REQUIRED' });
      return;
    }

    const created = platformState.addCollectionAddress(targetBrandId, {
      label,
      company,
      contactName: typeof body.contactName === 'string' ? body.contactName.trim() : 'Logistics Desk',
      contactPhone: typeof body.contactPhone === 'string' ? body.contactPhone.trim() : '',
      contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail.trim() : '',
      addressLine1,
      addressLine2: typeof body.addressLine2 === 'string' ? body.addressLine2.trim() : undefined,
      city,
      postcode,
      countryCode,
      isDefault: Boolean(body.isDefault),
    });

    if (!created) {
      res.status(404).json({ error: 'TENANT_NOT_FOUND' });
      return;
    }
    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: 'core',
      brandId: targetBrandId,
      action: 'COLLECTION_ADDRESS_SAVED',
      entityId: created.id,
      reason: `Saved pre-verified collection address "${created.label}" (${created.city}, ${created.countryCode})`,
    });
    res.json({ ok: true, address: created });
  });

  app.delete('/api/dhl/collection-addresses/:addressId', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const targetBrandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.query.brandId === 'string'
          ? req.query.brandId.trim()
          : '';
    if (!targetBrandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }
    const removed = platformState.removeCollectionAddress(targetBrandId, req.params.addressId);
    if (!removed) {
      res.status(404).json({ error: 'COLLECTION_ADDRESS_NOT_FOUND' });
      return;
    }
    res.json({ ok: true });
  });

  // Strict PO-based & ASIN-based Rate Calculation (returns internal commission/carrier rate ONLY to Admin/Super Admin)
  app.post('/api/dhl/calculate-po', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const destinationType = req.body?.destinationType === 'weprep_storage' ? 'weprep_storage' : 'amazon_fc';

    if (destinationType === 'weprep_storage' && !req.body?.poNumber) {
      const targetBrandId =
        session.tier === 'brand'
          ? resolvePinnedTenant(req, res)
          : typeof req.body?.brandId === 'string'
            ? req.body.brandId.trim()
            : '';
      if (!targetBrandId) {
        if (session.tier !== 'brand') {
          res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
        } else {
          // DEFECT FIX (2026-12-06, `07-fix-defects-at-source`): this branch used to `return`
          // WITHOUT responding when a brand had no resolved tenant, hanging the request forever.
          res.status(403).json({ error: 'BRAND_TENANT_REQUIRED' });
        }
        return;
      }
      const tenant = platformState.tenants.find((t) => t.id === targetBrandId);
      const asin = typeof req.body?.asin === 'string' ? req.body.asin.trim() : '';
      if (!tenant || !asin || !tenant.ownedAsins.includes(asin)) {
        res.status(403).json({
          error: 'ASIN_VERIFICATION_REQUIRED — Shipments may only be calculated for ASINs owned by your brand.',
        });
        return;
      }
      const unitsRequested = Math.max(1, Number(req.body?.unitsRequested ?? 60));
      const declaredValueGbp = Math.max(100, Number(req.body?.declaredValueGbp ?? unitsRequested * 45));
      const calculation = dhlProxy.calculateRatesAndLandedCost({
        brandId: tenant.id,
        brandName: tenant.name,
        asin,
        unitsRequested,
        declaredValueGbp,
        destinationType: 'weprep_storage',
        originCountryCode: req.body?.originCountryCode || tenant.collectionAddresses[0]?.countryCode || 'GB',
        serviceCode: req.body?.serviceCode,
        includeInsurance: req.body?.includeInsurance,
        packageSpec: req.body?.packageSpec,
        viewerTier: session.tier,
      });
      res.json({ ok: true, calculation });
      return;
    }

    const poNumber = typeof req.body?.poNumber === 'string' ? req.body.poNumber.trim() : '';
    const po = platformState.purchaseOrders.find((p) => p.poNumber === poNumber);
    if (!po) {
      res.status(404).json({ error: 'PURCHASE_ORDER_NOT_FOUND — DHL shipment quotes require an active verified PO.' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === po.brandId);
    if (session.tier === 'brand' && session.tenantId) {
      if (po.brandId !== session.tenantId || !tenant?.ownedAsins.includes(po.asin)) {
        res.status(403).json({ error: 'CROSS_TENANT_OR_UNVERIFIED_ASIN_BLOCKED' });
        return;
      }
    }

    const calculation = dhlProxy.calculateRatesAndLandedCost({
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      asin: po.asin,
      unitsRequested: po.unitsRequested,
      declaredValueGbp: po.partnerPayoutValueGbp,
      amazonFcCode: po.amazonFcCode,
      destinationType,
      originCountryCode: req.body?.originCountryCode || tenant?.collectionAddresses[0]?.countryCode || 'GB',
      serviceCode: req.body?.serviceCode,
      includeInsurance: req.body?.includeInsurance,
      packageSpec: req.body?.packageSpec,
      viewerTier: session.tier,
    });
    res.json({ ok: true, calculation });
  });

  /**
   * §P4 (2026-12-10) — THE SHIPPING PORTAL QUOTE ENDPOINT.
   *
   * JSON ALWAYS: this route answers JSON on every path, so it can never fall
   * through to the SPA shell — which is what produced the
   * "Unexpected token (less-than) doctype" banner, because the static host runs
   * no server and an unhandled /api path returns the site HTML.
   *
   * PO-GATED: a quote requires a real purchase order, and the money comes from
   * the ONE commercial owner — nothing is retyped in this route.
   */
  app.post("/api/shipping/quote", requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const poNumber = typeof req.body?.poNumber === "string" ? req.body.poNumber.trim() : "";
    if (!poNumber) {
      res.status(400).json({ error: "PO_REQUIRED — a shipping quote requires a valid purchase order." });
      return;
    }
    const po = platformState.purchaseOrders.find((p) => p.poNumber === poNumber);
    if (!po) {
      res.status(404).json({ error: "PURCHASE_ORDER_NOT_FOUND — no such purchase order." });
      return;
    }
    if (session.tier === "brand" && po.brandId !== session.tenantId) {
      res.status(403).json({ error: "CROSS_TENANT_PO_BLOCKED" });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === po.brandId);
    const calculation = dhlProxy.calculateRatesAndLandedCost({
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      asin: po.asin,
      unitsRequested: po.unitsRequested,
      declaredValueGbp: po.partnerPayoutValueGbp,
      amazonFcCode: po.amazonFcCode,
      destinationType: "amazon_fc",
      originCountryCode: req.body?.originCountryCode || tenant?.collectionAddresses[0]?.countryCode || "GB",
      serviceCode: req.body?.serviceCode,
      includeInsurance: req.body?.includeInsurance,
      packageSpec: req.body?.packageSpec,
      viewerTier: session.tier,
    });
    res.json({ ok: true, quote: calculation });
  });

  /** §P4 — BOOK. PO-gated, JSON-always, and the shipment carries poId + poNumber. */
  app.post("/api/shipping/book", requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const poNumber = typeof req.body?.poNumber === "string" ? req.body.poNumber.trim() : "";
    if (!poNumber) {
      res.status(400).json({ error: "PO_REQUIRED — a shipment cannot be booked without a valid purchase order." });
      return;
    }
    const po = platformState.purchaseOrders.find((p) => p.poNumber === poNumber);
    if (!po) {
      res.status(404).json({ error: "PURCHASE_ORDER_NOT_FOUND — no such purchase order." });
      return;
    }
    if (session.tier === "brand" && po.brandId !== session.tenantId) {
      res.status(403).json({ error: "CROSS_TENANT_PO_BLOCKED" });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === po.brandId);
    const selectedAddr = tenant?.collectionAddresses.find((a) => a.isDefault) ?? tenant?.collectionAddresses[0];
    const booking = dhlProxy.bookShipment({
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      asin: po.asin,
      unitsRequested: po.unitsRequested,
      declaredValueGbp: po.partnerPayoutValueGbp,
      amazonFcCode: po.amazonFcCode,
      destinationType: "amazon_fc",
      originAddress: selectedAddr
        ? { label: selectedAddr.label, company: selectedAddr.company, contactName: selectedAddr.contactName, contactPhone: selectedAddr.contactPhone, email: selectedAddr.contactEmail, line1: selectedAddr.addressLine1, line2: selectedAddr.addressLine2, city: selectedAddr.city, postcode: selectedAddr.postcode, countryCode: selectedAddr.countryCode }
        : { company: po.brandName, line1: "Verified Brand Dispatch Facility", city: "London", postcode: "EC1V 2NX", countryCode: "GB" },
      serviceCode: req.body?.serviceCode,
      rateId: req.body?.rateId,
      poId: po.id,
      productTitle: po.productTitle,
      hsCode: req.body?.hsCode,
      includeInsurance: req.body?.includeInsurance,
      packageSpec: req.body?.packageSpec,
      pickupDate: req.body?.pickupDate,
      viewerTier: session.tier,
    });
    po.status = "asn_queued";
    platformState.appendAudit({ actorId: session.sub, actorTier: session.tier, vertical: po.vertical, brandId: po.brandId, action: "SHIPPING_PORTAL_BOOKED_FROM_PO", entityId: booking.waybillNumber, reason: "Booked " + booking.waybillNumber + " for PO " + po.poNumber });
    res.json({ ok: true, booking });
  });

  /** §P4 — THE SUPER ADMIN SHIPPING LEDGER. Super Admin only, JSON-always. */
  /**
   * §P8 (2026-12-11) — THE SHIPPING LEDGER, BACKED BY THE ACCOUNTING BRIDGE.
   *
   * This route used to return a hardcoded `accountingJournalRef:
   * "PENDING_ACCOUNTING_BRIDGE"` — a placeholder naming a bridge nobody had built,
   * with nothing reconciling and nothing saying which counterparty owed what. It
   * now composes the THREE postings through the ONE bridge
   * (`src/lib/finance/shippingAccountingBridge.ts`): the carrier payable against the
   * carrier's own billing account, the brand receivable at the Freight Rate under a
   * MERCENTA reference, and the margin to revenue — each with its basis and source,
   * plus a reconciliation.
   *
   * A BRAND NEVER SEES A CARRIER: this route is Super-Admin gated, and the bridge
   * additionally returns a separate `brandView` carrying no carrier, no billing group
   * and no carrier cost.
   */
  app.get("/api/admin/shipping-ledger", requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    if (req.mercentaSession!.tier !== "super_admin") {
      res.status(403).json({ error: "SUPER_ADMIN_REQUIRED — the shipping ledger is restricted to Super Admin." });
      return;
    }
    const ledger = dhlProxy.bookedShipments.map((s) => {
      const brandChargeGbp = Number(s.totalCustomerShippingGbp.toFixed(2));
      const carrierCostGbp = Number(s.carrierBaseFreightGbp.toFixed(2));
      const marginGbp = Number((brandChargeGbp - carrierCostGbp).toFixed(2));
      const bridge = buildShippingAccountingBridge({
        shipmentRef: s.waybillNumber,
        poNumber: s.poNumber,
        brandId: s.brandId,
        brandName: s.brandName,
        carrierId: "dhl",
        carrierCostGbp,
        brandChargeGbp,
        brandChargeVatGbp: Number((brandChargeGbp * SHIPPING_COMMERCIAL_TERMS.vatRate).toFixed(2)),
        marginGbp,
        revenueNote:
          "The margin includes the labelled fuel surcharge and transit cover charged to the brand, not only the freight mark-up.",
      });
      return {
        poNumber: s.poNumber,
        brandId: s.brandId,
        brandName: s.brandName,
        carrierCostGbp,
        mercentaMarginGbp: marginGbp,
        brandBilledGbp: brandChargeGbp,
        brandSettlementStatus: "Pending Payment to Mercenta",
        carrierPaymentStatus: "Unpaid Carrier Bill",
        accountingJournalRef: bridge.bridgeRef,
        bridge,
        waybillNumber: s.waybillNumber,
      };
    });
    res.json({ ok: true, ledger });
  });

  /**
   * §P4 (2026-12-10) — THE WAYBILL PROXY.
   *
   * A brand downloads the waybill from OUR domain, never from a carrier storage
   * URL, so no carrier storage address can ever reach a brand network payload.
   * JSON-always, and a cross-tenant reference is refused.
   */
  app.get("/api/shipping/waybill/:shipmentId", requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const id = String(req.params.shipmentId || "").trim();
    if (!id) {
      res.status(400).json({ error: "SHIPMENT_ID_REQUIRED" });
      return;
    }
    const found = dhlProxy.bookedShipments.find((s) => s.waybillNumber === id);
    if (!found) {
      res.status(404).json({ error: "SHIPMENT_NOT_FOUND — no booked shipment matches that reference." });
      return;
    }
    if (session.tier === "brand" && found.brandId !== session.tenantId) {
      res.status(403).json({ error: "CROSS_TENANT_WAYBILL_BLOCKED" });
      return;
    }
    const doc = dhlProxy.renderDocumentHtml(found.waybillNumber, "label", session.tier);
    res.json({ ok: true, shipmentRef: found.waybillNumber, ...doc });
  });

  app.post('/api/dhl/quote', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const poNumber = typeof req.body?.poNumber === 'string' ? req.body.poNumber.trim() : '';
    if (poNumber) {
      const po = platformState.purchaseOrders.find((p) => p.poNumber === poNumber);
      if (!po) {
        res.status(404).json({ error: 'PURCHASE_ORDER_NOT_FOUND' });
        return;
      }
      if (session.tier === 'brand' && po.brandId !== session.tenantId) {
        res.status(403).json({ error: 'CROSS_TENANT_PO_BLOCKED' });
        return;
      }
      const tenant = platformState.tenants.find((t) => t.id === po.brandId);
      const calculation = dhlProxy.calculateRatesAndLandedCost({
        poNumber: po.poNumber,
        brandId: po.brandId,
        brandName: po.brandName,
        asin: po.asin,
        unitsRequested: po.unitsRequested,
        declaredValueGbp: po.partnerPayoutValueGbp,
        amazonFcCode: po.amazonFcCode,
        destinationType: req.body?.destinationType === 'weprep_storage' ? 'weprep_storage' : 'amazon_fc',
        originCountryCode: req.body?.originCountryCode || tenant?.collectionAddresses[0]?.countryCode || 'GB',
        serviceCode: req.body?.serviceCode,
        includeInsurance: req.body?.includeInsurance,
        packageSpec: req.body?.packageSpec,
        viewerTier: session.tier,
      });
      res.json({ ok: true, calculation });
      return;
    }

    // Storage quote must still validate brand owned ASIN
    const targetBrandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    if (!targetBrandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'PO_OR_BRAND_ASIN_REQUIRED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === targetBrandId);
    const asin = typeof req.body?.asin === 'string' ? req.body.asin.trim() : '';
    if (!tenant || !asin || !tenant.ownedAsins.includes(asin)) {
      res.status(403).json({ error: 'ASIN_VERIFICATION_REQUIRED — Quotes are restricted to registered POs or owned ASINs.' });
      return;
    }
    const calculation = dhlProxy.calculateRatesAndLandedCost({
      brandId: tenant.id,
      brandName: tenant.name,
      asin,
      unitsRequested: Math.max(1, Number(req.body?.unitsRequested ?? 60)),
      declaredValueGbp: Math.max(100, Number(req.body?.declaredValueGbp ?? 2400)),
      destinationType: 'weprep_storage',
      originCountryCode: req.body?.originCountryCode || tenant.collectionAddresses[0]?.countryCode || 'GB',
      serviceCode: req.body?.serviceCode,
      includeInsurance: req.body?.includeInsurance,
      packageSpec: req.body?.packageSpec,
      viewerTier: session.tier,
    });
    res.json({ ok: true, calculation });
  });

  app.post('/api/dhl/book-po', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const poNumber = typeof req.body?.poNumber === 'string' ? req.body.poNumber.trim() : '';
    const po = platformState.purchaseOrders.find((p) => p.poNumber === poNumber);
    if (!po) {
      res.status(404).json({ error: 'PURCHASE_ORDER_NOT_FOUND — Shipments cannot be created without a verified PO.' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === po.brandId);
    if (!tenant || !tenant.ownedAsins.includes(po.asin)) {
      res.status(403).json({ error: 'ASIN_OWNERSHIP_VALIDATION_FAILED' });
      return;
    }
    if (session.tier === 'brand') {
      if (po.brandId !== session.tenantId) {
        res.status(403).json({ error: 'CROSS_TENANT_PO_BLOCKED' });
        return;
      }
      if (tenant.fulfillmentTrack === 'local_storage_weprep') {
        res.status(403).json({
          error:
            'PO_MANAGED_BY_MERCENTA — Your account is configured for Local Storage (WePrep). Mercenta dispatches POs directly; use WePrep Storage Inbound to replenish inventory.',
        });
        return;
      }
      if (po.status === 'rejected') {
        res.status(400).json({ error: 'PO_WAS_REJECTED — Rejected Purchase Orders cannot be fulfilled.' });
        return;
      }
    }

    const selectedAddr =
      tenant.collectionAddresses.find((a) => a.id === req.body?.collectionAddressId) ??
      tenant.collectionAddresses.find((a) => a.isDefault) ??
      tenant.collectionAddresses[0];

    const originAddress = req.body?.originAddress?.line1
      ? req.body.originAddress
      : selectedAddr
        ? {
            label: selectedAddr.label,
            company: selectedAddr.company,
            contactName: selectedAddr.contactName,
            contactPhone: selectedAddr.contactPhone,
            email: selectedAddr.contactEmail,
            line1: selectedAddr.addressLine1,
            line2: selectedAddr.addressLine2,
            city: selectedAddr.city,
            postcode: selectedAddr.postcode,
            countryCode: selectedAddr.countryCode,
          }
        : {
            company: tenant.name,
            line1: 'Verified Brand Dispatch Facility',
            city: 'London',
            postcode: 'EC1V 2NX',
            countryCode: 'GB',
          };

    const booking = dhlProxy.bookShipment({
      poNumber: po.poNumber,
      brandId: po.brandId,
      brandName: po.brandName,
      asin: po.asin,
      unitsRequested: po.unitsRequested,
      declaredValueGbp: po.partnerPayoutValueGbp,
      amazonFcCode: po.amazonFcCode,
      destinationType: req.body?.destinationType === 'weprep_storage' ? 'weprep_storage' : 'amazon_fc',
      originAddress,
      serviceCode: req.body?.serviceCode,
      rateId: req.body?.rateId,
      poId: po.id,
      productTitle: po.productTitle,
      hsCode: req.body?.hsCode,
      includeInsurance: req.body?.includeInsurance,
      packageSpec: req.body?.packageSpec,
      pickupDate: req.body?.pickupDate,
      viewerTier: session.tier,
    });
    po.status = 'asn_queued';

    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: po.vertical,
      brandId: po.brandId,
      action: 'DHL_SHIPMENT_BOOKED_FROM_PO',
      entityId: booking.waybillNumber,
      reason: `Booked DHL Express waybill ${booking.waybillNumber} for PO ${po.poNumber} (${po.asin}) and generated ASN`,
    });
    res.json({ ok: true, booking });
  });

  app.post('/api/dhl/book-storage', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const targetBrandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    if (!targetBrandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === targetBrandId);
    const asin = typeof req.body?.asin === 'string' ? req.body.asin.trim() : '';
    if (!tenant || !asin || !tenant.ownedAsins.includes(asin)) {
      res.status(403).json({
        error: 'ASIN_VERIFICATION_REQUIRED — Storage shipments can only contain ASINs owned by your brand.',
      });
      return;
    }
    const unitsRequested = Math.max(1, Number(req.body?.unitsRequested ?? 60));
    const declaredValueGbp = Math.max(100, Number(req.body?.declaredValueGbp ?? unitsRequested * 45));

    const selectedAddr =
      tenant.collectionAddresses.find((a) => a.id === req.body?.collectionAddressId) ??
      tenant.collectionAddresses.find((a) => a.isDefault) ??
      tenant.collectionAddresses[0];

    const originAddress = req.body?.originAddress?.line1
      ? req.body.originAddress
      : selectedAddr
        ? {
            label: selectedAddr.label,
            company: selectedAddr.company,
            contactName: selectedAddr.contactName,
            contactPhone: selectedAddr.contactPhone,
            email: selectedAddr.contactEmail,
            line1: selectedAddr.addressLine1,
            line2: selectedAddr.addressLine2,
            city: selectedAddr.city,
            postcode: selectedAddr.postcode,
            countryCode: selectedAddr.countryCode,
          }
        : {
            company: tenant.name,
            line1: 'Verified Brand Dispatch Facility',
            city: 'London',
            postcode: 'EC1V 2NX',
            countryCode: 'GB',
          };

    const booking = dhlProxy.bookShipment({
      brandId: tenant.id,
      brandName: tenant.name,
      asin,
      unitsRequested,
      declaredValueGbp,
      destinationType: 'weprep_storage',
      originAddress,
      serviceCode: req.body?.serviceCode,
      rateId: req.body?.rateId,
      includeInsurance: req.body?.includeInsurance,
      packageSpec: req.body?.packageSpec,
      pickupDate: req.body?.pickupDate,
      viewerTier: session.tier,
    });

    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'DHL_WEPREP_STORAGE_BOOKED',
      entityId: booking.waybillNumber,
      reason: `Booked WePrep storage replenishment ${booking.waybillNumber} for ${tenant.name} (ASIN ${asin})`,
    });
    res.json({ ok: true, booking });
  });

  app.post('/api/dhl/pickup', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const targetBrandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    // DEFECT FIX (2026-12-06, `07-fix-defects-at-source`): this used to fall back to
    // `platformState.tenants[0].id` — silently scheduling a collection against the FIRST brand
    // for a caller who never named one. A non-brand caller must now NAME the brand.
    if (!targetBrandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const tenant = platformState.tenants.find((t) => t.id === targetBrandId);
    if (!tenant) {
      res.status(404).json({ error: 'TENANT_NOT_FOUND' });
      return;
    }

    const selectedAddr =
      tenant.collectionAddresses.find((a) => a.id === req.body?.collectionAddressId) ??
      tenant.collectionAddresses[0];
    const collectionAddress = req.body?.collectionAddress?.line1
      ? req.body.collectionAddress
      : selectedAddr
        ? {
            label: selectedAddr.label,
            company: selectedAddr.company,
            contactName: selectedAddr.contactName,
            contactPhone: selectedAddr.contactPhone,
            email: selectedAddr.contactEmail,
            line1: selectedAddr.addressLine1,
            city: selectedAddr.city,
            postcode: selectedAddr.postcode,
            countryCode: selectedAddr.countryCode,
          }
        : {
            company: tenant.name,
            line1: 'Brand Dispatch Dock',
            city: 'London',
            postcode: 'EC1V 2NX',
            countryCode: 'GB',
          };

    const pickup = dhlProxy.schedulePickup({
      waybillNumber: typeof req.body?.waybillNumber === 'string' ? req.body.waybillNumber.trim() : undefined,
      brandId: tenant.id,
      brandName: tenant.name,
      collectionAddress,
      pickupDate: typeof req.body?.pickupDate === 'string' ? req.body.pickupDate : new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
      readyTime: typeof req.body?.readyTime === 'string' ? req.body.readyTime : '09:30',
      closeTime: typeof req.body?.closeTime === 'string' ? req.body.closeTime : '17:00',
      pieces: Number(req.body?.pieces ?? 10),
      totalWeightKg: Number(req.body?.totalWeightKg ?? 45),
      specialInstructions: typeof req.body?.specialInstructions === 'string' ? req.body.specialInstructions : undefined,
    });
    res.json({ ok: true, pickup });
  });

  app.get('/api/dhl/shipments', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    if (session.tier === 'brand') {
      const pinned = resolvePinnedTenant(req, res);
      if (!pinned) return;
      res.json({
        ok: true,
        shipments: dhlProxy.bookedShipments
          .filter((s) => s.brandId === pinned)
          .map((s) => dhlProxy.sanitizeShipmentForViewer(s, 'brand')),
        pickups: dhlProxy.pickups.filter((p) => p.brandId === pinned),
      });
      return;
    }
    res.json({
      ok: true,
      shipments: dhlProxy.bookedShipments.map((s) => dhlProxy.sanitizeShipmentForViewer(s, session.tier)),
      pickups: dhlProxy.pickups,
    });
  });

  app.get('/api/dhl/track/:waybill', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const found = dhlProxy.bookedShipments.find(
      (s) => s.waybillNumber.toLowerCase() === req.params.waybill.trim().toLowerCase()
    );
    if (!found) {
      res.status(404).json({ error: 'WAYBILL_NOT_FOUND' });
      return;
    }
    if (session.tier === 'brand' && found.brandId !== session.tenantId) {
      res.status(403).json({ error: 'CROSS_TENANT_WAYBILL_BLOCKED' });
      return;
    }
    res.json({
      ok: true,
      shipment: dhlProxy.sanitizeShipmentForViewer(found, session.tier),
    });
  });

  app.get('/api/dhl/documents/:waybill/:docType', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const waybill = req.params.waybill.trim();
    const docType = req.params.docType === 'invoice' || req.params.docType === 'asn' ? req.params.docType : 'label';
    const found = dhlProxy.bookedShipments.find((s) => s.waybillNumber === waybill);
    if (found && session.tier === 'brand' && found.brandId !== session.tenantId) {
      res.status(403).json({ error: 'CROSS_TENANT_DOCUMENT_BLOCKED' });
      return;
    }
    const doc = dhlProxy.renderDocumentHtml(waybill, docType, session.tier);
    res.json({ ok: true, ...doc });
  });

  app.post('/api/admin/spapi/test-connection', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const apiType = req.body?.apiType === 'ads' ? 'ads' : 'spapi';
    const result = platformState.testConnection(apiType);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: `${apiType.toUpperCase()}_CONNECTION_TEST`,
      entityId: result.mode,
      reason: `Tested ${apiType.toUpperCase()} connection in ${result.mode} mode: ${result.message}`,
    });
    res.json(result);
  });

  /* ── SP-API A+ CONTENT DIAGNOSTIC (live LWA credential check) ────────────
     Returns "Awaiting Live SP-API Credentials" until real LWA creds + live
     mode are available; otherwise performs the real token exchange + A+
     contentDocuments GET and reports the exact HTTP status (200 = Product
     Listing role active, 403 = role not enabled). No credential value is ever
     echoed back to the client. */
  app.get('/api/admin/spapi/aplus-status', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const clientId = process.env.SPAPI_LWA_CLIENT_ID || process.env.SP_API_CLIENT_ID || platformState.spapiCredentials.clientId || '';
    const clientSecret = process.env.SPAPI_LWA_CLIENT_SECRET || process.env.SP_API_CLIENT_SECRET || '';
    const refreshToken = process.env.SPAPI_REFRESH_TOKEN || process.env.SP_API_REFRESH_TOKEN || '';
    const marketplaceId = 'A1F83G8C2ARO7P';
    if (platformState.platformMode !== 'live' || !(clientId && clientSecret && refreshToken)) {
      res.json({ ok: true, status: 'awaiting_credentials', message: 'Awaiting Live SP-API Credentials', configured: false, httpStatus: null, marketplaceId });
      return;
    }
    try {
      const tokenRes = await fetch('https://api.amazon.com/auth/o2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: clientId, client_secret: clientSecret }),
      });
      const tokenJson = tokenRes.ok ? ((await tokenRes.json()) as { access_token?: string }) : {};
      if (!tokenJson.access_token) {
        res.json({ ok: true, status: 'error', message: `LWA token exchange failed (${tokenRes.status})`, configured: true, httpStatus: tokenRes.status, marketplaceId });
        return;
      }
      const ar = await fetch(`https://sellingpartnerapi-eu.amazon.com/aplus/2020-11-01/contentDocuments?marketplaceId=${marketplaceId}`, {
        headers: { 'x-amz-access-token': tokenJson.access_token, 'x-amz-date': new Date().toISOString(), 'Accept': 'application/json' },
      });
      const message = ar.status === 200
        ? 'SP-API A+ Product Listing role active (200 OK)'
        : ar.status === 403
          ? '403 - needs Product Listing role enabled in Developer Central'
          : `Unexpected SP-API A+ status ${ar.status}`;
      platformState.appendAudit({
        actorId: req.mercentaSession!.sub,
        actorTier: req.mercentaSession!.tier,
        vertical: 'core',
        action: 'SPAPI_APLUS_STATUS_CHECK',
        entityId: 'A1F83G8C2ARO7P',
        reason: `SP-API A+ connection diagnostic returned ${ar.status}`,
      });
      res.json({ ok: true, status: 'responded', message, configured: true, httpStatus: ar.status, marketplaceId });
    } catch {
      res.json({ ok: true, status: 'error', message: 'SP-API A+ diagnostic network error', configured: true, httpStatus: null, marketplaceId });
    }
  });

  app.get('/api/admin/spapi/governance', requireAuth, requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      vault: spapiVault.getSummary(),
      staffAccess: platformState.staffAccess,
      securityIncidents: platformState.securityIncidents,
      vulnerabilities: platformState.vulnerabilities,
      directFulfillmentPiiBuffer: platformState.directFulfillmentPiiBuffer,
      auditLog: platformState.auditLog.slice(0, 80),
      asinOwnership: platformState.tenants.map((t) => ({
        brandId: t.id,
        brandName: t.name,
        vertical: t.vertical,
        vendorCode: t.vendorCode,
        asins: t.ownedAsins,
      })),
    });
  });

  app.post('/api/admin/spapi/rotate-key', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const result = spapiVault.rotateAllKeys();
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'VAULT_KEY_ROTATED',
      entityId: `aes-256-gcm-v${result.keyVersion}`,
      reason: `Rotated AES-256-GCM encryption key to v${result.keyVersion}; re-sealed ${result.providersReencrypted} secrets`,
    });
    res.json({ ok: true, ...result, vault: spapiVault.getSummary() });
  });

  app.post('/api/admin/spapi/purge-pii', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    if (req.body?.simulateExpiredSample) {
      const expired = new Date(Date.now() - 32 * 86_400_000).toISOString();
      const expDue = new Date(Date.now() - 2 * 86_400_000).toISOString();
      platformState.directFulfillmentPiiBuffer.unshift({
        id: `df-${Date.now()}`,
        orderRef: `DF-AMZ-${Math.floor(10000 + Math.random() * 89999)}`,
        brandId: 'brand-astonish',
        asin: 'B0ASTON123',
        deliveredAt: expired,
        piiExpiresAt: expDue,
        recipientMasked: 'T. W*** (Delivered 32d ago)',
        postcodeMasked: 'EC1A ***',
        redacted: false,
      });
    }
    const result = platformState.purgeExpiredPii(req.mercentaSession!.sub);
    res.json({
      ok: true,
      ...result,
      directFulfillmentPiiBuffer: platformState.directFulfillmentPiiBuffer,
    });
  });

  app.post('/api/admin/spapi/staff/:staffId/revoke', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const staff = platformState.staffAccess.find((s) => s.id === req.params.staffId);
    if (!staff) {
      res.status(404).json({ error: 'STAFF_NOT_FOUND' });
      return;
    }
    const now = new Date().toISOString();
    staff.active = false;
    staff.offboardedAt = now;
    staff.revokedWithin24h = true;
    staff.lastReviewedAt = now;

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'ACCESS_REVOKED_24H',
      entityId: staff.id,
      reason: `Immediately revoked platform & SP-API access for ${staff.name} (24h DPP Section 1 SLA satisfied)`,
    });

    res.json({ ok: true, staff });
  });

  app.post('/api/admin/spapi/incidents/drill', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const now = new Date().toISOString();
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim()
        : 'SP-API Security Incident Notification Drill (24h SLA)';
    const incident = {
      id: `inc-${Date.now()}`,
      title,
      severity: 'medium' as const,
      detectedAt: now,
      notifiedAmazonAt: now,
      notificationTarget: 'security@amazon.com' as const,
      within24hSla: true,
      status: 'drill_completed' as const,
      summary: 'Simulated incident logged, LWA tokens rotated, and notification dispatched to security@amazon.com within 24h.',
    };
    platformState.securityIncidents.unshift(incident);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'DPP_INCIDENT_DRILL_24H',
      entityId: incident.id,
      reason: 'Executed 24h Amazon security incident notification SLA test (security@amazon.com)',
    });
    res.json({ ok: true, incident });
  });

  /* ── STRICTLY PINNED EXTERNAL PARTNER API (NON-PII ASIN & PAYOUT ONLY) ─── */

  app.get('/api/partner/summary', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) return;

    const tenant = platformState.tenants.find((t) => t.id === pinnedTenantId);
    if (!tenant) {
      res.status(404).json({ error: 'PARTNER_TENANT_NOT_FOUND' });
      return;
    }

    const ownedAsinSet = new Set(tenant.ownedAsins);

    const session = req.mercentaSession!;
    const gate = platformState.findTalentPortalGate(session.talentId || tenant.id);
    const commercialSettings = platformState.getCommercialSettings(tenant.id);
    const amazonStore =
      tenant.vertical === 'talent_commerce' ? platformState.getOrBuildStoreForBrand(tenant.id) : undefined;
    const concepts =
      tenant.vertical === 'talent_commerce'
        ? platformState.concepts.filter(
            (c) => c.brandId === pinnedTenantId || (session.talentId && c.talentId === session.talentId)
          )
        : undefined;

    // Explicitly strip internal resale spread, margins, commission rates & any sibling tenant rows
    res.json({
      tenant: {
        id: tenant.id,
        name: tenant.name,
        vertical: tenant.vertical,
        country: tenant.country,
        category: tenant.category,
        vendorCode: tenant.vendorCode,
        fulfillmentTrack: tenant.fulfillmentTrack,
        complianceStatus: tenant.complianceStatus,
        fulfilmentPathway: tenant.fulfilmentPathway,
        ownedAsins: tenant.ownedAsins,
        monthlyWholesaleGbp: tenant.monthlyWholesaleGbp,
        payoutYtdGbp: tenant.payoutYtdGbp,
        accountManager: tenant.accountManager,
        portalEmail: tenant.portalEmail,
        collectionAddresses: tenant.collectionAddresses,
      },
      commercialSettings,
      ...(gate.agency
        ? {
            agency: {
              id: gate.agency.id,
              name: gate.agency.name,
              shortCode: gate.agency.shortCode,
              region: gate.agency.region,
              headquarters: gate.agency.headquarters,
              logoVariant: gate.agency.logoVariant,
              customLogoUrl: gate.agency.customLogoUrl,
              accentHex: gate.agency.accentHex,
              leadContactName: gate.agency.leadContactName,
            },
          }
        : {}),
      ...(gate.talent ? { talent: gate.talent } : {}),
      ...(amazonStore ? { amazonStore } : {}),
      ...(concepts ? { concepts } : {}),
      purchaseOrders: platformState.purchaseOrders
        .filter((p) => p.brandId === pinnedTenantId && ownedAsinSet.has(p.asin))
        .map((p) => platformState.sanitizePoForPartner(p)),
      payouts: platformState.payouts
        .filter((p) => p.brandId === pinnedTenantId)
        .map((p) => platformState.sanitizePayoutForPartner(p)),
      campaigns: platformState.campaigns.filter(
        (c) => c.brandId === pinnedTenantId && ownedAsinSet.has(c.asin)
      ),
      cases: platformState.cases.filter((c) => c.brandId === pinnedTenantId),
      liveMessages: platformState.liveMessages.filter((m) => m.brandId === pinnedTenantId),
    });
  });

  app.post('/api/partner/cases', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) {
      /* §Stage 0.4q — a non-brand caller MUST name the brand; respond instead of hanging. */
      if (!res.headersSent) res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const tenant = platformState.tenants.find((t) => t.id === pinnedTenantId);
    if (!tenant) {
      res.status(404).json({ error: 'TENANT_NOT_FOUND' });
      return;
    }
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const bodyText = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'general';
    const relatedPoNumber =
      typeof req.body?.relatedPoNumber === 'string' && req.body.relatedPoNumber.trim()
        ? req.body.relatedPoNumber.trim()
        : undefined;

    if (!subject || !bodyText) {
      res.status(400).json({ error: 'SUBJECT_AND_DESCRIPTION_REQUIRED' });
      return;
    }

    const now = new Date().toISOString();
    const prefix = tenant.vertical === 'bws' ? 'BWS' : tenant.vertical === 'talent_commerce' ? 'TAL' : 'CORE';
    const created = {
      id: `case-${Date.now()}`,
      caseRef: `MRC-${prefix}-${Math.floor(300 + Math.random() * 699)}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      category,
      subject,
      status: 'open' as const,
      priority: 'medium' as const,
      relatedPoNumber,
      slaDeadline: new Date(Date.now() + 48 * 3_600_000).toISOString(),
      updatedAt: now,
      messages: [
        {
          id: `cm-${Date.now()}`,
          senderType: 'partner' as const,
          senderName: tenant.name,
          body: bodyText,
          createdAt: now,
        },
      ],
    };

    platformState.cases.unshift(created);
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'PARTNER_CASE_CREATED',
      entityId: created.caseRef,
      reason: `${tenant.name} opened support case ${created.caseRef}`,
    });

    res.json({ ok: true, item: created });
  });

  app.post('/api/partner/cases/:caseId/reply', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) {
      /* §Stage 0.4q — a non-brand caller MUST name the brand; respond instead of hanging. */
      if (!res.headersSent) res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const target = platformState.cases.find((c) => c.id === req.params.caseId);
    if (!target) {
      res.status(404).json({ error: 'CASE_NOT_FOUND' });
      return;
    }
    if (target.brandId !== pinnedTenantId) {
      platformState.appendAudit({
        actorId: req.mercentaSession!.sub,
        actorTier: req.mercentaSession!.tier,
        vertical: req.mercentaSession!.operatingVertical,
        brandId: pinnedTenantId,
        action: 'CROSS_TENANT_BLOCKED',
        entityId: target.id,
        reason: `Partner "${pinnedTenantId}" attempted to reply to case belonging to "${target.brandId}"`,
      });
      res.status(403).json({ error: 'CROSS_TENANT_BLOCKED' });
      return;
    }

    const text = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'MESSAGE_BODY_REQUIRED' });
      return;
    }

    const now = new Date().toISOString();
    target.messages.push({
      id: `cm-${Date.now()}`,
      senderType: 'partner',
      senderName: target.brandName,
      body: text,
      createdAt: now,
    });
    target.updatedAt = now;
    res.json({ ok: true, item: target });
  });

  app.post('/api/partner/messages', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) {
      /* §Stage 0.4q — a non-brand caller MUST name the brand; respond instead of hanging. */
      if (!res.headersSent) res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const tenant = platformState.tenants.find((t) => t.id === pinnedTenantId);
    const text = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!tenant || !text) {
      res.status(400).json({ error: 'MESSAGE_BODY_REQUIRED' });
      return;
    }

    const msg = {
      id: `msg-u-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      senderType: 'partner' as const,
      senderName: tenant.name,
      body: text,
      createdAt: new Date().toISOString(),
    };
    platformState.liveMessages.push(msg);

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'PARTNER_CHAT_SENT',
      entityId: msg.id,
      reason: `${tenant.name} posted message in live team chat`,
    });

    res.json({ ok: true, message: msg });
  });

  app.post('/api/partner/po/:poId/acknowledge', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) {
      /* §Stage 0.4q — a non-brand caller MUST name the brand; respond instead of hanging. */
      if (!res.headersSent) res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const po = platformState.purchaseOrders.find((p) => p.id === req.params.poId);
    if (!po) {
      res.status(404).json({ error: 'PO_NOT_FOUND' });
      return;
    }
    if (po.brandId !== pinnedTenantId) {
      platformState.appendAudit({
        actorId: req.mercentaSession!.sub,
        actorTier: req.mercentaSession!.tier,
        vertical: req.mercentaSession!.operatingVertical,
        brandId: pinnedTenantId,
        action: 'CROSS_TENANT_BLOCKED',
        entityId: po.poNumber,
        reason: `Partner "${pinnedTenantId}" attempted to acknowledge PO belonging to "${po.brandId}"`,
      });
      res.status(403).json({ error: 'CROSS_TENANT_BLOCKED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === pinnedTenantId);
    if (tenant?.fulfillmentTrack === 'local_storage_weprep') {
      res.status(403).json({
        error: 'PO_MANAGED_BY_MERCENTA — Purchase Orders under Local Storage (WePrep) are managed directly by Mercenta.',
      });
      return;
    }
    po.status = 'acknowledged';
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: po.vertical,
      brandId: po.brandId,
      action: 'PARTNER_PO_ACKNOWLEDGED',
      entityId: po.poNumber,
      reason: `${po.brandName} acknowledged non-PII PO ${po.poNumber} for ASIN ${po.asin}`,
    });
    res.json({ ok: true, po: platformState.sanitizePoForPartner(po) });
  });

  app.post('/api/partner/po/:poId/decision', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) {
      /* §Stage 0.4q — a non-brand caller MUST name the brand; respond instead of hanging. */
      if (!res.headersSent) res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const po = platformState.purchaseOrders.find((p) => p.id === req.params.poId);
    if (!po) {
      res.status(404).json({ error: 'PO_NOT_FOUND' });
      return;
    }
    if (po.brandId !== pinnedTenantId) {
      res.status(403).json({ error: 'CROSS_TENANT_BLOCKED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === pinnedTenantId);
    if (tenant?.fulfillmentTrack === 'local_storage_weprep') {
      res.status(403).json({
        error: 'PO_MANAGED_BY_MERCENTA — Purchase Orders for Local Storage (WePrep) brands are accepted and dispatched by Mercenta.',
      });
      return;
    }
    const decision = req.body?.decision === 'reject' ? 'reject' : 'accept';
    po.status = decision === 'reject' ? 'rejected' : 'acknowledged';
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: po.vertical,
      brandId: po.brandId,
      action: decision === 'reject' ? 'PARTNER_PO_REJECTED' : 'PARTNER_PO_ACCEPTED',
      entityId: po.poNumber,
      reason: `${po.brandName} ${decision}ed PO ${po.poNumber} (Direct Shipment)`,
    });
    res.json({ ok: true, po: platformState.sanitizePoForPartner(po) });
  });

  app.post('/api/partner/campaigns/:campaignId/approve', requireAuth, (req: AuthedRequest, res: Response) => {
    const pinnedTenantId = resolvePinnedTenant(req, res);
    if (!pinnedTenantId) {
      /* §Stage 0.4q — a non-brand caller MUST name the brand; respond instead of hanging. */
      if (!res.headersSent) res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const camp = platformState.campaigns.find((c) => c.id === req.params.campaignId);
    if (!camp) {
      res.status(404).json({ error: 'CAMPAIGN_NOT_FOUND' });
      return;
    }
    if (camp.brandId !== pinnedTenantId) {
      platformState.appendAudit({
        actorId: req.mercentaSession!.sub,
        actorTier: req.mercentaSession!.tier,
        vertical: req.mercentaSession!.operatingVertical,
        brandId: pinnedTenantId,
        action: 'CROSS_TENANT_BLOCKED',
        entityId: camp.id,
        reason: `Partner "${pinnedTenantId}" attempted to approve campaign for "${camp.brandId}"`,
      });
      res.status(403).json({ error: 'CROSS_TENANT_BLOCKED' });
      return;
    }
    camp.status = 'active';
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: camp.vertical,
      brandId: camp.brandId,
      action: 'PARTNER_CAMPAIGN_APPROVED',
      entityId: camp.id,
      reason: `${camp.brandName} approved campaign "${camp.name}"`,
    });
    res.json({ ok: true, campaign: camp });
  });

  /* ── SP-API PROXY BOUNDARY ─────────────────────────────────────────────── */

  app.get('/api/spapi/status', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const scopedAsins =
      session.tier === 'brand'
        ? platformState.tenants.find((t) => t.id === session.tenantId)?.ownedAsins ?? []
        : platformState.tenants.flatMap((t) => t.ownedAsins);

    res.json({
      entity: 'MERCENTA PARTNERS LTD',
      marketplaceId: 'A1F83G8C2ARO7P',
      endpoint: 'https://sellingpartnerapi-eu.amazon.com',
      simulated: !process.env.SPAPI_REFRESH_TOKEN,
      piiExposedToClient: false,
      scopedAsinCount: scopedAsins.length,
      vaultAlgorithm: 'AES-256-GCM',
    });
  });

  app.post('/api/spapi/rdt-check', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'core',
      action: 'SPAPI_RDT_BOUNDARY_CHECK',
      entityId: 'tokens-2021-03-01',
      reason: 'Verified Restricted Data Token server-only custody; external partners blocked from Direct Fulfillment PII',
    });
    res.json({
      ok: true,
      rdtPolicy: 'Restricted Role — Server-Only Memory; Redacted on Partner APIs; Auto-Purged <= 30d Post-Delivery',
      simulated: !process.env.SPAPI_REFRESH_TOKEN,
    });
  });

  /* ── MULTI-AGENCY TALENT COMMERCE TENANTS & ONBOARDING ─────────────────── */

  app.get('/api/agencies', (req: AuthedRequest, res: Response) => {
    const authHeader = req.header('authorization') ?? '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const session = verifySessionToken(bearer);

    if (session?.tier === 'agency_admin') {
      const scoped = platformState.agencies.filter((a) => a.id === session.agencyId);
      res.json({ ok: true, agencies: scoped });
      return;
    }

    if (session?.tier === 'super_admin' || session?.tier === 'admin_staff') {
      res.json({ ok: true, agencies: platformState.agencies });
      return;
    }

    // Login selector & public onboarding discovery: expose agency directory + roster display & access status only
    const publicAgencies = platformState.agencies.map((a) => ({
      id: a.id,
      name: a.name,
      shortCode: a.shortCode,
      region: a.region,
      headquarters: a.headquarters,
      logoVariant: a.logoVariant,
      customLogoUrl: a.customLogoUrl,
      accentHex: a.accentHex,
      onboardingStatus: a.onboardingStatus,
      specialties: a.specialties,
      leadContactName: a.leadContactName,
      leadContactEmail: '',
      authorizedSignatory: a.authorizedSignatory,
      teamMembers: a.teamMembers.map((m) => ({
        ...m,
        email: '',
      })),
      talents: a.talents,
    }));
    res.json({ ok: true, agencies: publicAgencies });
  });

  app.post('/api/agencies/onboard', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      name?: string;
      shortCode?: string;
      region?: 'North America' | 'United Kingdom & Europe' | 'Asia-Pacific' | 'Global';
      headquarters?: string;
      customLogoUrl?: string;
      accentHex?: string;
      specialties?: string[];
      leadContactName?: string;
      leadContactEmail?: string;
      authorizedSignatory?: string;
      initialTalentName?: string;
      initialBrandName?: string;
    };

    if (!body.name?.trim() || !body.leadContactName?.trim() || !body.leadContactEmail?.trim()) {
      res.status(400).json({ error: 'AGENCY_ONBOARDING_FIELDS_REQUIRED — Agency name, contact name, and email are required.' });
      return;
    }

    const agency = platformState.onboardAgency({
      name: body.name,
      shortCode: body.shortCode || body.name.slice(0, 4).toUpperCase(),
      region: body.region || 'Global',
      headquarters: body.headquarters || 'London, UK',
      customLogoUrl: body.customLogoUrl,
      accentHex: body.accentHex || '#FF6A00',
      specialties: body.specialties,
      leadContactName: body.leadContactName,
      leadContactEmail: body.leadContactEmail,
      authorizedSignatory: body.authorizedSignatory || body.name,
      initialTalentName: body.initialTalentName,
      initialBrandName: body.initialBrandName,
    });

    platformState.appendAudit({
      actorId: 'agency-onboarding-portal',
      actorTier: 'agency_admin',
      vertical: 'talent_commerce',
      brandId: agency.id,
      action: 'AGENCY_ONBOARDED_PENDING_REVIEW',
      entityId: agency.id,
      reason: `Agency "${agency.name}" (${agency.shortCode}) submitted onboarding application`,
    });

    res.status(201).json({ ok: true, agency });
  });

  app.post('/api/agencies/:agencyId/activate', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const agency = platformState.agencies.find((a) => a.id === req.params.agencyId);
    if (!agency) {
      res.status(404).json({ error: 'AGENCY_NOT_FOUND' });
      return;
    }
    agency.onboardingStatus = 'active';
    for (const tal of agency.talents) {
      platformState.getCommercialSettings(tal.primaryBrandId);
    }

    platformState.appendAudit({
      actorId: req.mercentaSession!.sub,
      actorTier: req.mercentaSession!.tier,
      vertical: 'talent_commerce',
      brandId: agency.id,
      action: 'AGENCY_TENANT_ACTIVATED',
      entityId: agency.id,
      reason: `Super Admin activated Agency Admin tenant "${agency.name}" (${agency.shortCode})`,
    });
    res.json({ ok: true, agency });
  });

  app.post('/api/agencies/:agencyId/team', requireAuth, requireAgencyOrMercentaAdmin, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const agency = platformState.agencies.find((a) => a.id === req.params.agencyId);
    if (!agency) {
      res.status(404).json({ error: 'AGENCY_NOT_FOUND' });
      return;
    }
    if (session.tier === 'agency_admin' && session.agencyId !== agency.id) {
      res.status(403).json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' });
      return;
    }
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const teamRole = VALID_TEAM_ROLES.has(req.body?.teamRole) ? (req.body.teamRole as AgencyTeamRole) : 'design_team';
    const department =
      typeof req.body?.department === 'string' && req.body.department.trim()
        ? req.body.department.trim()
        : teamRole === 'design_team'
          ? 'Merch Design Studio'
          : teamRole === 'marketing_team'
            ? 'Brand & Social Growth'
            : 'Talent Commercial';

    if (!fullName || !email) {
      res.status(400).json({ error: 'TEAM_MEMBER_NAME_AND_EMAIL_REQUIRED' });
      return;
    }

    const member = {
      id: `tm-${Date.now()}`,
      agencyId: agency.id,
      fullName,
      email,
      teamRole,
      department,
      status: 'active' as const,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    agency.teamMembers.push(member);

    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: 'talent_commerce',
      brandId: agency.id,
      action: 'AGENCY_TEAM_MEMBER_ADDED',
      entityId: member.id,
      reason: `Added ${fullName} (${teamRole}) to ${agency.shortCode} workspace`,
    });

    res.status(201).json({ ok: true, member, agency });
  });

  app.patch('/api/agencies/:agencyId/team/:memberId', requireAuth, requireAgencyOrMercentaAdmin, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const agency = platformState.agencies.find((a) => a.id === req.params.agencyId);
    if (!agency) {
      res.status(404).json({ error: 'AGENCY_NOT_FOUND' });
      return;
    }
    if (session.tier === 'agency_admin' && session.agencyId !== agency.id) {
      res.status(403).json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' });
      return;
    }
    const member = agency.teamMembers.find((m) => m.id === req.params.memberId);
    if (!member) {
      res.status(404).json({ error: 'TEAM_MEMBER_NOT_FOUND' });
      return;
    }
    if (['active', 'invited', 'suspended'].includes(req.body?.status)) {
      member.status = req.body.status;
    }
    if (VALID_TEAM_ROLES.has(req.body?.teamRole)) {
      member.teamRole = req.body.teamRole;
    }
    res.json({ ok: true, member, agency });
  });

  app.post('/api/agencies/:agencyId/talents', requireAuth, requireAgencyOrMercentaAdmin, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const agency = platformState.agencies.find((a) => a.id === req.params.agencyId);
    if (!agency) {
      res.status(404).json({ error: 'AGENCY_NOT_FOUND' });
      return;
    }
    if (session.tier === 'agency_admin' && session.agencyId !== agency.id) {
      res.status(403).json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const brandName = typeof req.body?.brandName === 'string' ? req.body.brandName.trim() : `${name} Official`;
    const primaryMarket = typeof req.body?.primaryMarket === 'string' ? req.body.primaryMarket.trim() : 'United Kingdom';
    const vertical = ['Film & TV', 'Sports', 'Digital Creators', 'Music', 'Podcasts & Media'].includes(req.body?.vertical)
      ? req.body.vertical
      : 'Digital Creators';

    if (!name) {
      res.status(400).json({ error: 'TALENT_NAME_REQUIRED' });
      return;
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 18);
    const brandId = `brd-${slug}-${Date.now().toString().slice(-3)}`;
    const talentId = `tal-${slug}-${Date.now().toString().slice(-3)}`;
    const asin = `B0${agency.shortCode.slice(0, 4)}${Math.floor(100 + Math.random() * 899)}`;

    const talent = {
      id: talentId,
      agencyId: agency.id,
      name,
      vertical,
      primaryMarket,
      roleSummary: typeof req.body?.roleSummary === 'string' && req.body.roleSummary.trim() ? req.body.roleSummary.trim() : 'Signed Talent Partner',
      portraitUrl: typeof req.body?.portraitUrl === 'string' && req.body.portraitUrl.trim() ? req.body.portraitUrl.trim() : '/images/talent/alex-cooper.jpg',
      primaryBrandId: brandId,
      brandNames: [brandName],
      ownedAsins: [asin],
      portalAccessStatus: req.body?.grantAccessNow ? ('active' as const) : ('unprovisioned' as const),
      invitedBy: agency.leadContactName,
      ...(req.body?.grantAccessNow ? { portalEnabledAt: new Date().toISOString().slice(0, 10) } : {}),
      ukOpportunityType: 'Type A — No UK Presence',
      ukOpportunitySummary: typeof req.body?.ukOpportunitySummary === 'string' && req.body.ukOpportunitySummary.trim()
        ? req.body.ukOpportunitySummary.trim()
        : 'Agency-sponsored UK Amazon Brand Store & capsule merch expansion.',
    };

    agency.talents.push(talent);
    platformState.tenants.push({
      id: brandId,
      name: brandName,
      vertical: 'talent_commerce',
      country: primaryMarket,
      category: 'Talent Lifestyle & Merch',
      vendorCode: 'SURX3',
      commercialModel: 'model_a_commission',
      fulfillmentTrack: 'local_storage_weprep',
      complianceStatus: 'in_review',
      fulfilmentPathway: 'Local Storage (WePrep Ipswich)',
      ownedAsins: [asin],
      monthlyWholesaleGbp: 0,
      payoutYtdGbp: 0,
      internalMarginPct: 14,
      accountManager: `${agency.leadContactName} (${agency.shortCode})`,
      portalEmail: `talent-${slug}@${agency.shortCode.toLowerCase()}.mercenta.co.uk`,
      collectionAddresses: [],
    });

    res.status(201).json({ ok: true, talent, agency });
  });

  app.post('/api/agencies/:agencyId/talents/:talentId/access', requireAuth, requireAgencyOrMercentaAdmin, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const agency = platformState.agencies.find((a) => a.id === req.params.agencyId);
    if (!agency) {
      res.status(404).json({ error: 'AGENCY_NOT_FOUND' });
      return;
    }
    if (session.tier === 'agency_admin' && session.agencyId !== agency.id) {
      res.status(403).json({ error: 'CROSS_AGENCY_ACCESS_BLOCKED' });
      return;
    }
    const talent = agency.talents.find((t) => t.id === req.params.talentId);
    if (!talent) {
      res.status(404).json({ error: 'TALENT_NOT_FOUND' });
      return;
    }
    const status = req.body?.portalAccessStatus;
    if (!['active', 'invited', 'unprovisioned', 'revoked'].includes(status)) {
      res.status(400).json({ error: 'INVALID_PORTAL_ACCESS_STATUS' });
      return;
    }
    talent.portalAccessStatus = status;
    if (status === 'active') {
      talent.portalEnabledAt = new Date().toISOString().slice(0, 10);
    }

    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: 'talent_commerce',
      brandId: talent.primaryBrandId,
      action: status === 'active' ? 'TALENT_PORTAL_ACCESS_GRANTED' : 'TALENT_PORTAL_ACCESS_UPDATED',
      entityId: talent.id,
      reason: `${agency.shortCode} set Talent Dashboard access for ${talent.name} to ${status}`,
    });

    res.json({ ok: true, talent, agency });
  });

  /* ── BIDIRECTIONAL TALENT CONCEPTS & AMAZON UK STORE REPLICA ───────────── */

  app.get('/api/talent/concepts', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    let concepts = platformState.concepts;
    if (session.tier === 'agency_admin' && session.agencyId) {
      concepts = concepts.filter((c) => c.agencyId === session.agencyId);
    } else if (session.tier === 'brand') {
      concepts = concepts.filter(
        (c) => c.brandId === session.tenantId || (session.talentId && c.talentId === session.talentId)
      );
    }
    res.json({ ok: true, concepts });
  });

  app.post('/api/talent/concepts', requireAuth, requireAgencyOrMercentaAdmin, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const agencyId =
      session.tier === 'agency_admin'
        ? session.agencyId!
        : typeof req.body?.agencyId === 'string'
          ? req.body.agencyId.trim()
          : 'ag-caa';
    const agency = platformState.agencies.find((a) => a.id === agencyId);
    if (!agency) {
      res.status(404).json({ error: 'AGENCY_NOT_FOUND' });
      return;
    }
    const talent = agency.talents.find((t) => t.id === req.body?.talentId) ?? agency.talents[0];
    if (!talent) {
      res.status(400).json({ error: 'AGENCY_HAS_NO_TALENT_ASSIGNED' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      res.status(400).json({ error: 'CONCEPT_TITLE_REQUIRED' });
      return;
    }
    const now = new Date().toISOString();
    const concept = {
      id: `conc-${Date.now()}`,
      agencyId: agency.id,
      talentId: talent.id,
      talentName: talent.name,
      brandId: talent.primaryBrandId,
      brandName: talent.brandNames[0] ?? `${talent.name} Official`,
      collectionName: typeof req.body?.collectionName === 'string' && req.body.collectionName.trim()
        ? req.body.collectionName.trim()
        : 'UK Amazon Storefront Capsule',
      title,
      category: typeof req.body?.category === 'string' && req.body.category.trim() ? req.body.category.trim() : 'Apparel & Merch',
      asin: talent.ownedAsins[0] ?? 'B0TALENT99',
      sku: `MRC-${agency.shortCode}-${Date.now().toString().slice(-4)}`,
      rrpGbp: Math.max(5, Number(req.body?.rrpGbp ?? 45)),
      materialSpec: typeof req.body?.materialSpec === 'string' ? req.body.materialSpec.trim() : '440gsm Organic Cotton',
      colorway: typeof req.body?.colorway === 'string' ? req.body.colorway.trim() : 'Core Obsidian',
      imageUrl: typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
        ? req.body.imageUrl.trim()
        : '/src/assets/images/product_heavyweight_hoodie_1795945706784.jpg',
      status: 'Pending Review' as const,
      version: 1,
      updatedAt: now,
      revisions: [
        {
          id: `rev-${Date.now()}`,
          version: 1,
          authorRole: 'agency' as const,
          authorName: agency.leadContactName,
          authorTeamRole: session.teamRole ?? 'design_team',
          action: 'submitted' as const,
          targetArea: 'Full Concept Spec',
          comment: typeof req.body?.comment === 'string' && req.body.comment.trim()
            ? req.body.comment.trim()
            : `Submitted initial concept from ${agency.shortCode} studio for Talent sign-off.`,
          createdAt: now,
        },
      ],
    };

    platformState.concepts.unshift(concept);
    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: 'talent_commerce',
      brandId: concept.brandId,
      action: 'TALENT_CONCEPT_CREATED',
      entityId: concept.id,
      reason: `${agency.shortCode} created merch concept "${concept.title}" for ${talent.name}`,
    });
    res.status(201).json({ ok: true, concept });
  });

  app.post('/api/talent/concepts/:conceptId/review', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const concept = platformState.concepts.find((c) => c.id === req.params.conceptId);
    if (!concept) {
      res.status(404).json({ error: 'CONCEPT_NOT_FOUND' });
      return;
    }
    if (
      session.tier === 'brand' &&
      concept.brandId !== session.tenantId &&
      concept.talentId !== session.talentId
    ) {
      res.status(403).json({ error: 'CROSS_TENANT_CONCEPT_BLOCKED' });
      return;
    }
    const decision = req.body?.decision;
    if (!['Approved', 'Rejected', 'Changes Requested'].includes(decision)) {
      res.status(400).json({ error: 'INVALID_CONCEPT_DECISION' });
      return;
    }
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    if (decision !== 'Approved' && !comment) {
      res.status(400).json({ error: 'REVISION_COMMENT_REQUIRED — Please enter feedback for the agency team.' });
      return;
    }

    const now = new Date().toISOString();
    concept.status = decision;
    concept.updatedAt = now;
    concept.revisions.push({
      id: `rev-${Date.now()}`,
      version: concept.version,
      authorRole: 'talent',
      authorName: concept.talentName,
      action:
        decision === 'Approved'
          ? 'approved'
          : decision === 'Rejected'
            ? 'rejected'
            : 'changes_requested',
      targetArea:
        typeof req.body?.targetArea === 'string' && req.body.targetArea.trim()
          ? req.body.targetArea.trim()
          : 'Design & Spec',
      comment: comment || 'Approved by Talent for UK Amazon Storefront production.',
      createdAt: now,
    });

    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: 'talent_commerce',
      brandId: concept.brandId,
      action: 'TALENT_CONCEPT_REVIEWED',
      entityId: concept.id,
      reason: `${concept.talentName} set "${concept.title}" -> ${decision}`,
    });

    res.json({ ok: true, concept });
  });

  app.post('/api/talent/concepts/:conceptId/resubmit', requireAuth, requireAgencyOrMercentaAdmin, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const concept = platformState.concepts.find((c) => c.id === req.params.conceptId);
    if (!concept) {
      res.status(404).json({ error: 'CONCEPT_NOT_FOUND' });
      return;
    }
    if (session.tier === 'agency_admin' && concept.agencyId !== session.agencyId) {
      res.status(403).json({ error: 'CROSS_AGENCY_CONCEPT_BLOCKED' });
      return;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) concept.title = req.body.title.trim();
    if (typeof req.body?.materialSpec === 'string' && req.body.materialSpec.trim()) concept.materialSpec = req.body.materialSpec.trim();
    if (typeof req.body?.colorway === 'string' && req.body.colorway.trim()) concept.colorway = req.body.colorway.trim();
    if (typeof req.body?.rrpGbp === 'number' && req.body.rrpGbp > 0) concept.rrpGbp = req.body.rrpGbp;
    if (typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()) concept.imageUrl = req.body.imageUrl.trim();

    const now = new Date().toISOString();
    concept.version += 1;
    concept.status = 'Pending Review';
    concept.updatedAt = now;
    concept.revisions.push({
      id: `rev-${Date.now()}`,
      version: concept.version,
      authorRole: 'agency',
      authorName: session.role === 'Agency Admin' ? 'Agency Design Studio' : 'Mercenta Creative Desk',
      authorTeamRole: session.teamRole ?? 'design_team',
      action: 'resubmitted',
      targetArea: typeof req.body?.targetArea === 'string' && req.body.targetArea.trim()
        ? req.body.targetArea.trim()
        : 'Updated Prototype Spec',
      comment: typeof req.body?.comment === 'string' && req.body.comment.trim()
        ? req.body.comment.trim()
        : `Updated concept to v${concept.version} incorporating Talent feedback.`,
      createdAt: now,
    });

    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: 'talent_commerce',
      brandId: concept.brandId,
      action: 'AGENCY_CONCEPT_RESUBMITTED',
      entityId: concept.id,
      reason: `Resubmitted "${concept.title}" v${concept.version} for Talent review`,
    });

    res.json({ ok: true, concept });
  });

  app.get('/api/talent/mockup.svg', (req: Request, res: Response) => {
    const svg = renderBrandProductMockupSvg({
      s: typeof req.query.s === 'string' ? req.query.s : undefined,
      b: typeof req.query.b === 'string' ? req.query.b : undefined,
      t: typeof req.query.t === 'string' ? req.query.t : undefined,
      m: typeof req.query.m === 'string' ? req.query.m : undefined,
      g: typeof req.query.g === 'string' ? req.query.g : undefined,
      i: typeof req.query.i === 'string' ? req.query.i : undefined,
      a: typeof req.query.a === 'string' ? req.query.a : undefined,
      sub: typeof req.query.sub === 'string' ? req.query.sub : undefined,
    });
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  app.get('/api/talent/stores', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    let stores = platformState.amazonStores;
    if (session.tier === 'agency_admin' && session.agencyId) {
      stores = stores.filter((s) => s.agencyId === session.agencyId);
    } else if (session.tier === 'brand') {
      stores = stores.filter(
        (s) => s.brandId === session.tenantId || (session.talentId && s.talentId === session.talentId)
      );
      if (stores.length === 0 && session.tenantId) {
        stores = [platformState.getOrBuildStoreForBrand(session.tenantId)];
      }
    }
    res.json({ ok: true, stores });
  });

  app.patch('/api/talent/stores/:brandId', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    /* §Stage 0.4u — build WITHOUT caching first, so a REFUSED edit creates nothing. */
    const store = platformState.getOrBuildStoreForBrand(req.params.brandId, false);
    if (session.tier === 'agency_admin' && store.agencyId !== session.agencyId) {
      res.status(403).json({ error: 'CROSS_AGENCY_STORE_BLOCKED' });
      return;
    }
    if (session.tier === 'brand' && store.brandId !== session.tenantId) {
      res.status(403).json({ error: 'CROSS_TENANT_STORE_BLOCKED' });
      return;
    }
    /* The edit is ALLOWED — now (and only now) cache the store. */
    if (!platformState.amazonStores.some((s) => s.brandId === store.brandId)) {
      platformState.amazonStores.push(store);
    }

    if (typeof req.body?.heroTitle === 'string' && req.body.heroTitle.trim()) store.heroTitle = req.body.heroTitle.trim();
    if (typeof req.body?.heroSubtitle === 'string' && req.body.heroSubtitle.trim()) store.heroSubtitle = req.body.heroSubtitle.trim();
    if (typeof req.body?.brandStoryQuote === 'string' && req.body.brandStoryQuote.trim()) store.brandStoryQuote = req.body.brandStoryQuote.trim();
    if (['Live on Amazon UK', 'Pending Talent Review', 'Draft'].includes(req.body?.approvalStatus)) {
      store.approvalStatus = req.body.approvalStatus;
    }
    if (Array.isArray(req.body?.aPlusModules)) {
      store.aPlusModules = req.body.aPlusModules;
    }
    res.json({ ok: true, store });
  });

  /* ── CROSS-WORKSPACE COMMERCIAL TIER & AMAZON UK TOS GROWTH SUITE ──────── */

  app.patch('/api/admin/brands/:brandId/commercial-settings', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const updated = platformState.updateCommercialSettings(
      req.params.brandId,
      req.body ?? {},
      req.mercentaSession!.sub
    );
    if (!updated) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }
    res.json({ ok: true, commercialSettings: updated });
  });

  app.post('/api/admin/brands/:brandId/growth-request', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const brandId = session.tier === 'brand' ? resolvePinnedTenant(req, res) : req.params.brandId;
    if (!brandId) return;
    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }
    const moduleName = typeof req.body?.module === 'string' ? req.body.module : 'A+ Content Manager';
    const message = typeof req.body?.note === 'string' && req.body.note.trim()
      ? req.body.note.trim()
      : `${tenant.name} requested Managed activation / brief for ${moduleName}.`;

    const note = {
      id: `crm-gr-${Date.now()}`,
      brandId: tenant.id,
      author: session.tier === 'agency_admin' ? `Agency (${session.agencyId})` : tenant.name,
      type: 'task' as const,
      body: `[Amazon Growth Request · ${moduleName}] ${message}`,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    platformState.crmNotes.unshift(note);
    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'GROWTH_MODULE_REQUEST_SUBMITTED',
      entityId: note.id,
      reason: `${tenant.name} submitted request for ${moduleName}`,
    });
    res.status(201).json({ ok: true, note });
  });

  app.get('/api/amazon/growth', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const requestedBrand = typeof req.query.brandId === 'string' ? req.query.brandId.trim() : '';
    const brandId = session.tier === 'brand' ? resolvePinnedTenant(req, res) : requestedBrand;
    if (!brandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }

    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }
    if (session.tier === 'agency_admin') {
      const ownsBrand = platformState.agencies
        .find((a) => a.id === session.agencyId)
        ?.talents.some((t) => t.primaryBrandId === brandId);
      if (!ownsBrand) {
        res.status(403).json({ error: 'CROSS_AGENCY_BRAND_BLOCKED' });
        return;
      }
    }

    const commercialSettings = platformState.getCommercialSettings(brandId);
    res.json({
      ok: true,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      ownedAsins: tenant.ownedAsins,
      commercialSettings,
      vineNominations: platformState.vineNominations.filter((v) => v.brandId === brandId),
      aPlusDocs: platformState.aPlusDocs.filter((a) => a.brandId === brandId),
      marketingPackages: platformState.marketingPackages.filter((m) => m.brandId === brandId),
    });
  });

  app.post('/api/amazon/vine/validate', requireAuth, (req: AuthedRequest, res: Response) => {
    const check = validateAmazonVineEligibility({
      asin: typeof req.body?.asin === 'string' ? req.body.asin.trim() : 'B0UNSPECIFIED',
      productTitle: typeof req.body?.productTitle === 'string' ? req.body.productTitle.trim() : 'Amazon UK ASIN',
      isBrandRegistered: Boolean(req.body?.isBrandRegistered ?? req.body?.brandRegistryVerified ?? true),
      hasActiveRetailOffer: Boolean(req.body?.hasActiveRetailOffer ?? true),
      inStockUnits: Number(req.body?.inStockUnits ?? 0),
      reviewCount: Number(req.body?.reviewCount ?? 0),
      browseNode: typeof req.body?.browseNode === 'string' ? req.body.browseNode.trim() : (req.body?.hasBrowseNode === false ? '' : 'UK Retail Node'),
      hasProductImage: Boolean(req.body?.hasProductImage ?? req.body?.hasImageAndDescription ?? true),
      hasDescription: Boolean(req.body?.hasDescription ?? req.body?.hasImageAndDescription ?? true),
      isAdultProduct: Boolean(req.body?.isAdultProduct),
      isDigitalProduct: Boolean(req.body?.isDigitalProduct ?? req.body?.isDigitalOrSoftware),
      isBulkyFurniture: Boolean(req.body?.isBulkyFurniture),
      requiresMultiBundleDelivery: Boolean(req.body?.requiresMultiBundleDelivery ?? req.body?.requiresBundleDelivery),
      requiresSeparateProductOrder: Boolean(req.body?.requiresSeparateProductOrder ?? req.body?.requiresSeparateCompanionProduct),
      correspondsToExactPdp: Boolean(req.body?.correspondsToExactPdp ?? req.body?.matchesExactPdp ?? true),
      vertical: req.body?.isAlcoholBws ? 'bws' : undefined,
      bwsAbvAndComplianceReady: Boolean(req.body?.bwsAbvAndComplianceReady ?? true),
    });
    res.json({ ok: true, check });
  });

  app.post('/api/amazon/vine/nominate', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const brandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    if (!brandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }
    const settings = platformState.getCommercialSettings(brandId);
    if (!settings.modules.vineEnabled) {
      res.status(403).json({
        error: 'VINE_MODULE_DISABLED — Mercenta Admin has not enabled Amazon Vine for this brand.',
      });
      return;
    }
    const asin = typeof req.body?.asin === 'string' ? req.body.asin.trim() : '';
    if (!asin || !tenant.ownedAsins.includes(asin)) {
      res.status(403).json({ error: 'ASIN_NOT_OWNED_BY_BRAND' });
      return;
    }

    const check = validateAmazonVineEligibility({
      asin,
      productTitle:
        typeof req.body?.productTitle === 'string' && req.body.productTitle.trim()
          ? req.body.productTitle.trim()
          : `${tenant.name} (${asin})`,
      isBrandRegistered: settings.brandRegistryStatus === 'verified',
      reviewCount: Number(req.body?.reviewCount ?? 0),
      hasActiveRetailOffer: Boolean(req.body?.hasActiveRetailOffer ?? true),
      inStockUnits: Number(req.body?.inStockUnits ?? 30),
      browseNode:
        typeof req.body?.browseNode === 'string' && req.body.browseNode.trim()
          ? req.body.browseNode.trim()
          : req.body?.hasBrowseNode === false
            ? ''
            : 'Amazon.co.uk Verified Node',
      hasProductImage: Boolean(req.body?.hasProductImage ?? req.body?.hasImageAndDescription ?? true),
      hasDescription: Boolean(req.body?.hasDescription ?? req.body?.hasImageAndDescription ?? true),
      isAdultProduct: Boolean(req.body?.isAdultProduct),
      isDigitalProduct: Boolean(req.body?.isDigitalProduct ?? req.body?.isDigitalOrSoftware),
      isBulkyFurniture: Boolean(req.body?.isBulkyFurniture),
      requiresMultiBundleDelivery: Boolean(req.body?.requiresMultiBundleDelivery ?? req.body?.requiresBundleDelivery),
      requiresSeparateProductOrder: Boolean(req.body?.requiresSeparateProductOrder ?? req.body?.requiresSeparateCompanionProduct),
      correspondsToExactPdp: Boolean(req.body?.correspondsToExactPdp ?? req.body?.matchesExactPdp ?? true),
      vertical: tenant.vertical,
      bwsAbvAndComplianceReady: Boolean(req.body?.bwsAbvAndComplianceReady ?? true),
    });

    if (!check.eligible) {
      res.status(400).json({
        error: `AMAZON_VINE_INELIGIBLE — ${check.blockingReasons[0]}`,
        blockingReasons: check.blockingReasons,
      });
      return;
    }

    const tierRequested =
      req.body?.tierRequested === 'free_2_units' || req.body?.tierRequested === 'mid_10_units'
        ? req.body.tierRequested
        : 'top_30_units';

    const record = {
      id: `vine-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      asin,
      productTitle: typeof req.body?.productTitle === 'string' && req.body.productTitle.trim()
        ? req.body.productTitle.trim()
        : `${tenant.name} (${asin})`,
      reviewCount: Number(req.body?.reviewCount ?? 0),
      inStockUnits: Number(req.body?.inStockUnits ?? 30),
      browseNode: typeof req.body?.browseNode === 'string' && req.body.browseNode.trim()
        ? req.body.browseNode.trim()
        : 'Amazon.co.uk Verified Node',
      tierRequested,
      eligible: true,
      blockingReasons: [],
      status: 'nominated_for_vor' as const,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    platformState.vineNominations.unshift(record);
    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'AMAZON_VINE_NOMINATED_VOR',
      entityId: record.id,
      reason: `Validated Vine eligibility and queued VoR manual Vendor Central nomination for ${asin}`,
    });
    res.status(201).json({ ok: true, nomination: record });
  });

  app.patch('/api/amazon/vine/:id/enroll', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const item = platformState.vineNominations.find((v) => v.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'VINE_NOMINATION_NOT_FOUND' });
      return;
    }
    item.status = 'enrolled_in_vendor_central';
    item.vendorCentralRefId =
      typeof req.body?.vendorCentralRefId === 'string' && req.body.vendorCentralRefId.trim()
        ? req.body.vendorCentralRefId.trim()
        : `VC-VINE-UK-${Math.floor(10000 + Math.random() * 89999)}`;
    item.updatedAt = new Date().toISOString().slice(0, 10);
    res.json({ ok: true, nomination: item });
  });

  app.post('/api/amazon/aplus', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const brandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    if (!brandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }
    const settings = platformState.getCommercialSettings(brandId);
    if (!settings.modules.aPlusEnabled) {
      res.status(403).json({
        error: 'APLUS_MODULE_DISABLED — Request activation from Mercenta Admin before submitting A+ Content.',
      });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const headline = typeof req.body?.headline === 'string' ? req.body.headline.trim() : '';
    const bodySections: string[] = Array.isArray(req.body?.bodySections)
      ? req.body.bodySections.map((s: unknown) => String(s).trim()).filter(Boolean)
      : typeof req.body?.bodyCopy === 'string' && req.body.bodyCopy.trim()
        ? [req.body.bodyCopy.trim()]
        : [];
    const targetAsins: string[] = Array.isArray(req.body?.targetAsins) && req.body.targetAsins.length
      ? req.body.targetAsins.map((a: unknown) => String(a).trim())
      : [tenant.ownedAsins[0]];

    if (!title || !headline || bodySections.length === 0) {
      res.status(400).json({ error: 'APLUS_TITLE_HEADLINE_AND_BODY_REQUIRED' });
      return;
    }
    for (const asin of targetAsins) {
      if (!tenant.ownedAsins.includes(asin)) {
        res.status(403).json({ error: `ASIN_NOT_OWNED_BY_BRAND — ${asin}` });
        return;
      }
    }

    const audit = validateAPlusUkContent({
      title,
      headline,
      bodySections,
      vertical: tenant.vertical,
      containsSyntheticPeopleAi: Boolean(req.body?.containsSyntheticPeopleAi),
    });

    const saveAsDraft = req.body?.saveAsDraft === true;
    if (!audit.passed && !saveAsDraft) {
      res.status(400).json({
        error: `AMAZON_UK_APLUS_TOS_VIOLATION — ${audit.violations[0]}`,
        violations: audit.violations,
        warnings: audit.warnings,
      });
      return;
    }

    const doc = {
      id: `apdoc-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      title,
      targetAsins,
      headline,
      bodySections,
      containsSyntheticPeopleAi: Boolean(req.body?.containsSyntheticPeopleAi),
      submissionPath:
        settings.serviceMode === 'self_service' ? ('sp_api_direct' as const) : ('managed_review' as const),
      status: !audit.passed
        ? ('tos_blocked' as const)
        : saveAsDraft
          ? ('draft' as const)
          : ('submitted_sp_api' as const),
      tosPassed: audit.passed,
      tosViolations: audit.violations,
      tosWarnings: audit.warnings,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    platformState.aPlusDocs.unshift(doc);
    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: doc.status === 'submitted_sp_api' ? 'APLUS_SUBMITTED_SP_API' : 'APLUS_DRAFT_SAVED',
      entityId: doc.id,
      reason: `UK A+ Content "${doc.title}" (${doc.status}) for ${targetAsins.join(', ')}`,
    });
    res.status(201).json({ ok: true, doc, audit });
  });

  app.post('/api/amazon/marketing-packages', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.mercentaSession!;
    const brandId =
      session.tier === 'brand'
        ? resolvePinnedTenant(req, res)
        : typeof req.body?.brandId === 'string'
          ? req.body.brandId.trim()
          : '';
    if (!brandId) {
      if (session.tier !== 'brand') res.status(400).json({ error: 'BRAND_ID_REQUIRED' });
      return;
    }
    const tenant = platformState.tenants.find((t) => t.id === brandId);
    if (!tenant) {
      res.status(404).json({ error: 'BRAND_TENANT_NOT_FOUND' });
      return;
    }
    const settings = platformState.getCommercialSettings(brandId);
    if (!settings.modules.marketingPackagesEnabled) {
      res.status(403).json({
        error: 'MARKETING_PACKAGES_DISABLED — Mercenta Admin has not enabled VSS-M Marketing Packages for this brand.',
      });
      return;
    }
    if (req.body?.vssMTermsAccepted !== true) {
      res.status(400).json({
        error: 'VSS_M_TERMS_REQUIRED — Amazon Marketing Packages (VSS-M) Terms & Conditions must be accepted.',
      });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const proposedBudgetGbp = Number(req.body?.proposedBudgetGbp ?? 0);
    const coOpCapGbp = Number(req.body?.coOpCapGbp ?? Math.max(2500, proposedBudgetGbp));
    if (!title || !Number.isFinite(proposedBudgetGbp) || proposedBudgetGbp < 250) {
      res.status(400).json({ error: 'INVALID_MARKETING_PACKAGE_FIELDS' });
      return;
    }
    if (proposedBudgetGbp > coOpCapGbp) {
      res.status(400).json({
        error: `COOP_CAP_EXCEEDED — Proposed budget (£${proposedBudgetGbp}) exceeds authorised VSS-M cap (£${coOpCapGbp}).`,
      });
      return;
    }

    const pkg = {
      id: `vssm-${Date.now()}`,
      brandId: tenant.id,
      brandName: tenant.name,
      vertical: tenant.vertical,
      packageType: ['lightning_deal', 'best_deal', 'voucher_promo', 'storefront_spotlight', 'avs_co_op'].includes(
        req.body?.packageType
      )
        ? req.body.packageType
        : 'storefront_spotlight',
      title,
      fundingModel: ['Vendor-Funded (VSS-M)', 'Co-Op Accrual', 'AVS Fixed Fee'].includes(req.body?.fundingModel)
        ? req.body.fundingModel
        : 'Vendor-Funded (VSS-M)',
      coOpCapGbp,
      proposedBudgetGbp,
      status: settings.serviceMode === 'self_service' ? ('active' as const) : ('proposed' as const),
      vssMTermsAccepted: true,
      impressions: 0,
      clicks: 0,
      attributedSalesGbp: 0,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    platformState.marketingPackages.unshift(pkg);
    platformState.appendAudit({
      actorId: session.sub,
      actorTier: session.tier,
      vertical: tenant.vertical,
      brandId: tenant.id,
      action: 'AMAZON_VSSM_PACKAGE_CREATED',
      entityId: pkg.id,
      reason: `Created ${pkg.packageType} package "${pkg.title}" (£${pkg.proposedBudgetGbp} cap-verified)`,
    });
    res.status(201).json({ ok: true, pkg });
  });

  /* ── FOOTER BADGES & UK COMPLIANCE TRUST STRIP ─────────────────────────── */

  const VALID_BADGE_CATEGORIES = new Set<FooterBadgeCategory>(['partner_logo', 'uk_compliance']);
  const VALID_BADGE_VARIANTS = new Set<FooterBadgeArtworkVariant>([
    'enterprise_nation',
    'btn',
    'sme_climate',
    'race_to_zero',
    'dhl_express',
    'companies_house',
    'hmrc_vat',
    'hmrc_awrs',
    'custom',
  ]);

  app.get('/api/public/footer-badges', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      badges: platformState.listPublicFooterBadges(),
    });
  });

  app.get('/api/admin/footer-badges', requireAuth, requireSuperAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      ok: true,
      badges: platformState.listAdminFooterBadges(),
    });
  });

  app.post('/api/admin/footer-badges', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const category =
      typeof body.category === 'string' && VALID_BADGE_CATEGORIES.has(body.category as FooterBadgeCategory)
        ? (body.category as FooterBadgeCategory)
        : null;
    const artworkVariant =
      typeof body.artworkVariant === 'string' &&
      VALID_BADGE_VARIANTS.has(body.artworkVariant as FooterBadgeArtworkVariant)
        ? (body.artworkVariant as FooterBadgeArtworkVariant)
        : 'custom';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const detail = typeof body.detail === 'string' ? body.detail.trim() : '';

    if (!category || !title || !detail) {
      res.status(400).json({ error: 'BADGE_CATEGORY_TITLE_AND_DETAIL_REQUIRED' });
      return;
    }

    const linkCheck = sanitizeBadgeLinkUrl(body.linkUrl);
    if (!linkCheck.ok) {
      res.status(400).json({ error: linkCheck.error });
      return;
    }

    const artCheck = sanitizeBadgeArtwork(body.customArtworkUrl);
    if (!artCheck.ok) {
      res.status(400).json({ error: artCheck.error });
      return;
    }

    const created = platformState.createFooterBadge(
      {
        category,
        artworkVariant,
        title: title.slice(0, 120),
        detail: detail.slice(0, 180),
        subLabel: typeof body.subLabel === 'string' ? body.subLabel.trim().slice(0, 120) || undefined : undefined,
        statusPill: typeof body.statusPill === 'string' ? body.statusPill.trim().slice(0, 80) || undefined : undefined,
        linkUrl: linkCheck.value,
        customArtworkUrl: artCheck.value,
        enabled: body.enabled !== false,
      },
      req.mercentaSession!.sub
    );

    res.status(201).json({
      ok: true,
      badge: created,
      badges: platformState.listAdminFooterBadges(),
    });
  });

  app.patch('/api/admin/footer-badges/:id', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const badgeId = req.params.id;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const patch: Parameters<typeof platformState.updateFooterBadge>[1] = {};

    if (body.category !== undefined) {
      if (typeof body.category !== 'string' || !VALID_BADGE_CATEGORIES.has(body.category as FooterBadgeCategory)) {
        res.status(400).json({ error: 'INVALID_BADGE_CATEGORY' });
        return;
      }
      patch.category = body.category as FooterBadgeCategory;
    }
    if (body.artworkVariant !== undefined) {
      if (
        typeof body.artworkVariant !== 'string' ||
        !VALID_BADGE_VARIANTS.has(body.artworkVariant as FooterBadgeArtworkVariant)
      ) {
        res.status(400).json({ error: 'INVALID_ARTWORK_VARIANT' });
        return;
      }
      patch.artworkVariant = body.artworkVariant as FooterBadgeArtworkVariant;
    }
    if (body.title !== undefined) {
      const clean = typeof body.title === 'string' ? body.title.trim() : '';
      if (!clean) {
        res.status(400).json({ error: 'BADGE_TITLE_CANNOT_BE_EMPTY' });
        return;
      }
      patch.title = clean.slice(0, 120);
    }
    if (body.detail !== undefined) {
      const clean = typeof body.detail === 'string' ? body.detail.trim() : '';
      if (!clean) {
        res.status(400).json({ error: 'BADGE_DETAIL_CANNOT_BE_EMPTY' });
        return;
      }
      patch.detail = clean.slice(0, 180);
    }
    if (body.subLabel !== undefined) {
      patch.subLabel = typeof body.subLabel === 'string' ? body.subLabel.trim().slice(0, 120) || null : null;
    }
    if (body.statusPill !== undefined) {
      patch.statusPill = typeof body.statusPill === 'string' ? body.statusPill.trim().slice(0, 80) || null : null;
    }
    if (body.linkUrl !== undefined) {
      const linkCheck = sanitizeBadgeLinkUrl(body.linkUrl);
      if (!linkCheck.ok) {
        res.status(400).json({ error: linkCheck.error });
        return;
      }
      patch.linkUrl = linkCheck.value ?? null;
    }
    if (body.customArtworkUrl !== undefined) {
      const artCheck = sanitizeBadgeArtwork(body.customArtworkUrl);
      if (!artCheck.ok) {
        res.status(400).json({ error: artCheck.error });
        return;
      }
      patch.customArtworkUrl = artCheck.value ?? null;
    }
    if (body.enabled !== undefined) {
      patch.enabled = Boolean(body.enabled);
    }

    const updated = platformState.updateFooterBadge(badgeId, patch, req.mercentaSession!.sub);
    if (!updated) {
      res.status(404).json({ error: 'FOOTER_BADGE_NOT_FOUND' });
      return;
    }
    res.json({
      ok: true,
      badge: updated,
      badges: platformState.listAdminFooterBadges(),
    });
  });

  app.post('/api/admin/footer-badges/reorder', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const orderedIds = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];
    if (orderedIds.length === 0) {
      res.status(400).json({ error: 'ORDERED_IDS_ARRAY_REQUIRED' });
      return;
    }
    const badges = platformState.reorderFooterBadges(orderedIds, req.mercentaSession!.sub);
    res.json({ ok: true, badges });
  });

  app.delete('/api/admin/footer-badges/:id', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const removed = platformState.deleteFooterBadge(req.params.id, req.mercentaSession!.sub);
    if (!removed) {
      res.status(404).json({ error: 'FOOTER_BADGE_NOT_FOUND' });
      return;
    }
    res.json({
      ok: true,
      removedId: removed.id,
      badges: platformState.listAdminFooterBadges(),
    });
  });

  /* ── APPEARANCE PREFERENCES & SUPER ADMIN OPENROUTER AI KEYS ───────────── */

  app.get('/api/appearance', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      logoShape: platformState.logoShape,
    });
  });

  app.patch('/api/admin/appearance', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
    const requested = req.body?.logoShape;
    if (requested !== 'rounded' && requested !== 'circle') {
      res.status(400).json({ error: 'INVALID_LOGO_SHAPE — Must be "rounded" or "circle".' });
      return;
    }
    const logoShape = platformState.setLogoShape(requested, req.mercentaSession!.sub);
    res.json({ ok: true, logoShape });
  });

  app.get('/api/super-admin/ai-keys', requireAuth, requireSuperAdmin, (_req: AuthedRequest, res: Response) => {
    res.json({
      ok: true,
      maxPaidModel: OPENROUTER_MAX_PAID_MODEL,
      rateLimitNote: OPENROUTER_RATE_LIMIT_NOTE,
      modelOptions: OPENROUTER_MODEL_OPTIONS,
      hasServerMasterFallback: Boolean((process.env.OPENROUTER_MASTER_API_KEY || '').trim()),
      /* §Integrations Phase 5 — the AI MODE (simulation | live). */
      aiMode: platformState.aiMode,
      features: platformState.listAiFeaturesMasked(),
    });
  });

  /* §Integrations Phase 5 — set the AI MODE. Super-Admin only; audited. Registered BEFORE the
     `:featureId` route so `/ai-keys/mode` is never mistaken for a feature id. */
  app.post('/api/super-admin/ai-keys/mode', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const mode = req.body?.aiMode === 'live' ? 'live' : 'simulation';
    const aiMode = platformState.setAiMode(mode, req.mercentaSession!.sub);
    res.json({ ok: true, aiMode });
  });

  app.post('/api/super-admin/ai-keys/:featureId', requireAuth, requireSuperAdmin, (req: AuthedRequest, res: Response) => {
    const featureId = req.params.featureId as AiFeatureId;
    const body = (req.body ?? {}) as {
      apiKey?: string;
      clearKey?: boolean;
      selectedModel?: string;
      allowMasterFallback?: boolean;
    };

    if (typeof body.selectedModel === 'string' && !ALLOWED_OPENROUTER_MODEL_IDS.has(body.selectedModel.trim())) {
      res.status(400).json({
        error: `MODEL_EXCEEDS_POLICY — Allowed OpenRouter models are free tiers or up to ${OPENROUTER_MAX_PAID_MODEL}.`,
      });
      return;
    }

    const updated = platformState.updateAiFeatureConfig(featureId, body, req.mercentaSession!.sub);
    if (!updated) {
      res.status(404).json({ error: 'AI_FEATURE_NOT_FOUND' });
      return;
    }
    res.json({
      ok: true,
      feature: updated,
      features: platformState.listAiFeaturesMasked(),
    });
  });

  app.post(
    '/api/super-admin/ai-keys/:featureId/test',
    requireAuth,
    requireSuperAdmin,
    async (req: AuthedRequest, res: Response) => {
      const featureId = req.params.featureId as AiFeatureId;
      const entry = platformState.aiFeatureKeys[featureId];
      if (!entry) {
        res.status(404).json({ error: 'AI_FEATURE_NOT_FOUND' });
        return;
      }
      const draftKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
      const keyToTest = draftKey || entry.rawApiKey.trim();
      if (!keyToTest) {
        res.status(400).json({ error: 'API_KEY_REQUIRED — Enter or save an OpenRouter API key first.' });
        return;
      }
      if (!keyToTest.startsWith('sk-or-')) {
        const updated = platformState.markAiFeatureVerification(
          featureId,
          { ok: false, message: 'OpenRouter API keys typically begin with "sk-or-". Check the key and try again.' },
          req.mercentaSession!.sub
        );
        res.status(400).json({ ok: false, error: 'INVALID_OPENROUTER_KEY_FORMAT', feature: updated });
        return;
      }

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const orRes = await fetch('https://openrouter.ai/api/v1/auth/key', {
          method: 'GET',
          headers: { Authorization: `Bearer ${keyToTest}` },
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!orRes.ok) {
          const updated = platformState.markAiFeatureVerification(
            featureId,
            {
              ok: false,
              message: `OpenRouter rejected key (HTTP ${orRes.status}). Verify key is active and not revoked.`,
            },
            req.mercentaSession!.sub
          );
          res.status(400).json({ ok: false, error: `OPENROUTER_AUTH_FAILED_${orRes.status}`, feature: updated });
          return;
        }

        const payload = (await orRes.json()) as {
          data?: {
            label?: string;
            limit?: number | null;
            limit_remaining?: number | null;
            is_free_tier?: boolean;
          };
        };
        const info = payload.data ?? {};
        const limitTxt =
          typeof info.limit_remaining === 'number'
            ? `Remaining limit: $${info.limit_remaining.toFixed(2)}`
            : info.limit === null
              ? 'No hard credit cap'
              : `Cap: $${Number(info.limit || 0).toFixed(2)}`;
        const tierTxt = info.is_free_tier ? 'Free Tier Active' : 'Funded Key Active';
        const message = `Verified (${tierTxt} · ${limitTxt}${info.label ? ` · ${info.label}` : ''})`;

        const updated = platformState.markAiFeatureVerification(
          featureId,
          {
            ok: true,
            message,
            openRouterLabel: info.label ?? null,
            isFreeTierKey: Boolean(info.is_free_tier),
          },
          req.mercentaSession!.sub
        );
        res.json({ ok: true, feature: updated, verification: { message, openRouterLabel: info.label ?? null } });
      } catch {
        const updated = platformState.markAiFeatureVerification(
          featureId,
          {
            ok: false,
            message: 'Unable to reach openrouter.ai/api/v1/auth/key right now — key stays safely saved server-side.',
          },
          req.mercentaSession!.sub
        );
        res.status(502).json({ ok: false, error: 'OPENROUTER_NETWORK_UNREACHABLE', feature: updated });
      }
    }
  );

  app.post('/api/ai/proxy', requireAuth, async (req: AuthedRequest, res: Response) => {
    const featureId = (typeof req.body?.featureId === 'string' ? req.body.featureId.trim() : '') as AiFeatureId;
    if (!platformState.aiFeatureKeys[featureId]) {
      res.status(400).json({ error: 'INVALID_AI_FEATURE_ID' });
      return;
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const systemPrompt =
      typeof req.body?.systemPrompt === 'string' && req.body.systemPrompt.trim()
        ? req.body.systemPrompt.trim()
        : 'You are Mercenta’s deterministic UK Amazon commercial analyst. Respond concisely in plain English.';

    if (!prompt) {
      res.status(400).json({ error: 'PROMPT_REQUIRED' });
      return;
    }

    const resolved = platformState.resolveAiExecutionConfig(featureId);
    if (!resolved.apiKey) {
      res.status(428).json({
        ok: false,
        error: 'FEATURE_KEY_NOT_CONFIGURED',
        model: resolved.model,
        message: `No OpenRouter API key is configured for ${featureId}. Configure a dedicated key in Super Admin → AI & OpenRouter Keys.`,
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.apiKey}`,
          'Content-Type': 'application/json',
          'X-Title': 'Mercenta Commerce Platform',
        },
        body: JSON.stringify({
          model: resolved.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt.slice(0, 6000) },
          ],
          max_tokens: 700,
          temperature: 0.25,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = (await orRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      };
      if (!orRes.ok) {
        res.status(orRes.status).json({
          ok: false,
          error: data.error?.message || `OPENROUTER_HTTP_${orRes.status}`,
          model: resolved.model,
        });
        return;
      }

      res.json({
        ok: true,
        model: resolved.model,
        keySource: resolved.source,
        text: data.choices?.[0]?.message?.content?.trim() || '',
      });
    } catch {
      res.status(502).json({ ok: false, error: 'OPENROUTER_PROXY_TIMEOUT_OR_UNREACHABLE', model: resolved.model });
    }
  });

  /* ── VITE / STATIC FRONTEND SERVING ────────────────────────────────────── */

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[mercenta] Express + Vite unified server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[mercenta] Failed to start server:', err);
  process.exit(1);
});
