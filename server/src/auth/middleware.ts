import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { User } from '../generated/prisma/client.js';
import { forbidden, unauthorized } from '../lib/errors.js';
import { can, type Permission } from './permissions.js';
import { getSessionUser } from './session.js';
import { env } from '../env.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  try {
    const result = await getSessionUser(req);
    if (!result) return next(unauthorized());
    req.user = result.user;
    next();
  } catch (e) {
    next(e);
  }
};

export const requirePermission =
  (...perms: Permission[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!perms.every((p) => can(req.user!.role, p))) return next(forbidden());
    next();
  };

/**
 * CSRF defence for cookie-authenticated writes: require a same-site Origin (or Referer)
 * on every state-changing request. SameSite=Lax cookies already block most cross-site
 * posts; this closes the remaining gaps.
 */
export function sameOriginWrites(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin') ?? (req.get('referer') ? new URL(req.get('referer')!).origin : undefined);
  const host = req.get('x-forwarded-host') ?? req.get('host');
  const allowed = new Set([...env.corsOrigins, new URL(env.SITE_URL).origin, `${req.protocol}://${host}`]);
  const devLocal = !env.isProd && !!origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (!origin || !(allowed.has(origin) || devLocal)) return next(forbidden('Request origin not allowed'));
  next();
}
