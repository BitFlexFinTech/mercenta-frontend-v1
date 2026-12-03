import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export type ServerOperatingVertical = 'core' | 'bws' | 'talent_commerce';
export type ServerSessionTier = 'brand' | 'agency_admin' | 'admin_staff' | 'super_admin';
export type AgencyTeamRole = 'agency_admin' | 'design_team' | 'marketing_team' | 'talent_manager';

export interface AuthenticatedSession {
  sub: string;
  role: 'Brand Partner' | 'Agency Admin' | 'Mercenta Admin' | 'Super Admin';
  tier: ServerSessionTier;
  operatingVertical: ServerOperatingVertical;
  tenantId?: string;
  agencyId?: string;
  teamRole?: AgencyTeamRole;
  talentId?: string;
  iat: number;
  exp: number;
}

const RUNTIME_SESSION_KEY = crypto.randomBytes(32);

function getSessionSecret(): Buffer {
  const configured = process.env.MERCENTA_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return RUNTIME_SESSION_KEY;
}

export const ALLOWED_PARTNER_TENANTS: Record<ServerOperatingVertical, readonly string[]> = {
  core: ['brand-astonish', 'brand-tapatio', 'brand-lecreuset', 'brand-kitkin'],
  bws: ['the-glenallachie', 'chopin-vodka', 'kanonkop'],
  talent_commerce: [
    'brd-speed-store',
    'brd-the-outset',
    'brd-draper-james',
    'brd-service95',
    'brd-aviation-wrexham',
    'brd-florence',
    'brd-rem-beauty',
    'brd-tru-kolors',
    'brd-gn-wines',
    'brd-feastables',
    'brd-prime',
    'brd-cecred',
    'brd-bt21-hybe',
    'brd-intertalent-uk',
  ],
};

export function isValidPartnerTenant(
  vertical: ServerOperatingVertical,
  tenantId: string,
  registeredTenantIds?: Iterable<string>
): boolean {
  if (!tenantId) return false;
  if (ALLOWED_PARTNER_TENANTS[vertical].includes(tenantId)) return true;
  if (registeredTenantIds) {
    for (const id of registeredTenantIds) {
      if (id === tenantId) return true;
    }
  }
  if (
    vertical === 'core' &&
    (tenantId.startsWith('onb-') || tenantId.startsWith('app-') || tenantId.startsWith('brand-'))
  ) {
    return true;
  }
  if (vertical === 'talent_commerce' && (tenantId.startsWith('brd-') || tenantId.startsWith('tal-'))) {
    return true;
  }
  return false;
}

export function issueSessionToken(payload: Omit<AuthenticatedSession, 'iat' | 'exp'>): {
  token: string;
  session: AuthenticatedSession;
} {
  const now = Date.now();
  const session: AuthenticatedSession = {
    ...payload,
    iat: now,
    exp: now + 12 * 3_600_000,
  };
  const bodyB64 = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', getSessionSecret())
    .update(bodyB64)
    .digest('base64url');
  return { token: `${bodyB64}.${sigB64}`, session };
}

export function verifySessionToken(token: string | undefined): AuthenticatedSession | null {
  if (!token || !token.includes('.')) return null;
  const [bodyB64, sigB64] = token.split('.');
  if (!bodyB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(bodyB64)
    .digest('base64url');

  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8')) as AuthenticatedSession;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthedRequest extends Request {
  mercentaSession?: AuthenticatedSession;
}

export type AuditSink = (entry: {
  actorId: string;
  actorTier: string;
  action: string;
  vertical: string;
  brandId?: string;
  entityId: string;
  reason: string;
}) => void;

export function createAuthGuards(recordAudit: AuditSink) {
  function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const authHeader = req.header('authorization') ?? '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const session = verifySessionToken(bearer);
    if (!session) {
      res.status(401).json({ error: 'UNAUTHENTICATED — Valid Bearer session required.' });
      return;
    }
    req.mercentaSession = session;
    next();
  }

  function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
    const session = req.mercentaSession;
    if (!session) {
      res.status(401).json({ error: 'UNAUTHENTICATED' });
      return;
    }
    if (session.tier === 'brand') {
      recordAudit({
        actorId: session.sub,
        actorTier: session.tier,
        action: 'CROSS_TENANT_BLOCKED',
        vertical: session.operatingVertical,
        brandId: session.tenantId,
        entityId: req.path,
        reason: `Partner session attempted access to restricted admin route ${req.method} ${req.path}`,
      });
      res.status(403).json({
        error: 'FORBIDDEN — External partner sessions cannot access multi-tenant admin endpoints.',
      });
      return;
    }
    if (session.tier === 'agency_admin') {
      recordAudit({
        actorId: session.sub,
        actorTier: session.tier,
        action: 'AGENCY_RESTRICTED_ROUTE_BLOCKED',
        vertical: session.operatingVertical,
        brandId: session.agencyId,
        entityId: req.path,
        reason: `Agency Admin session (${session.agencyId}) blocked from global Mercenta route ${req.method} ${req.path}`,
      });
      res.status(403).json({
        error: 'AGENCY_SCOPE_RESTRICTED — Global Mercenta financials, commissions, SP-API keys, and audit logs are restricted from Agency tenants.',
      });
      return;
    }
    next();
  }

  function requireAgencyOrMercentaAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
    const session = req.mercentaSession;
    if (!session) {
      res.status(401).json({ error: 'UNAUTHENTICATED' });
      return;
    }
    if (session.tier === 'brand') {
      res.status(403).json({
        error: 'FORBIDDEN — Partner sessions cannot access Agency or Mercenta administration.',
      });
      return;
    }
    next();
  }

  function requireSuperAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
    const session = req.mercentaSession;
    if (!session) {
      res.status(401).json({ error: 'UNAUTHENTICATED' });
      return;
    }
    if (session.tier !== 'super_admin') {
      recordAudit({
        actorId: session.sub,
        actorTier: session.tier,
        action: 'SUPER_ADMIN_ROUTE_BLOCKED',
        vertical: session.operatingVertical,
        brandId: session.tenantId ?? session.agencyId,
        entityId: req.path,
        reason: `Non-Super-Admin tier "${session.tier}" blocked from ${req.method} ${req.path}`,
      });
      res.status(403).json({
        error: 'FORBIDDEN — Only Super Admin sessions may modify Super Admin configuration.',
      });
      return;
    }
    next();
  }

  function resolvePinnedTenant(req: AuthedRequest, res: Response): string | null {
    const session = req.mercentaSession;
    if (!session) {
      res.status(401).json({ error: 'UNAUTHENTICATED' });
      return null;
    }
    if (session.tier === 'brand') {
      const requestedBrand =
        (typeof req.query.brandId === 'string' && req.query.brandId) ||
        (typeof req.params.brandId === 'string' && req.params.brandId) ||
        (req.body && typeof req.body.brandId === 'string' && req.body.brandId) ||
        session.tenantId;

      if (!session.tenantId || requestedBrand !== session.tenantId) {
        recordAudit({
          actorId: session.sub,
          actorTier: session.tier,
          action: 'CROSS_TENANT_BLOCKED',
          vertical: session.operatingVertical,
          brandId: session.tenantId,
          entityId: String(requestedBrand ?? 'unknown'),
          reason: `Partner "${session.tenantId}" attempted cross-tenant read/mutation for "${String(requestedBrand)}"`,
        });
        res.status(403).json({
          error: 'CROSS_TENANT_BLOCKED — Access is strictly pinned to your authenticated tenant.',
        });
        return null;
      }
      return session.tenantId;
    }

    const explicitBrand =
      (typeof req.query.brandId === 'string' && req.query.brandId) ||
      (typeof req.params.brandId === 'string' && req.params.brandId) ||
      (req.body && typeof req.body.brandId === 'string' && req.body.brandId) ||
      '';
    return explicitBrand || null;
  }

  return {
    requireAuth,
    requireAdmin,
    requireAgencyOrMercentaAdmin,
    requireSuperAdmin,
    resolvePinnedTenant,
  };
}
