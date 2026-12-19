import type { Request, Response } from 'express';
import { prisma } from '../db.js';
import { env } from '../env.js';
import { randomToken, sha256 } from '../lib/util.js';

export const SESSION_COOKIE = env.isProd ? '__Host-cc_session' : 'cc_session';
const ttlMs = () => env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export async function createSession(res: Response, req: Request, userId: string) {
  const token = randomToken(32);
  await prisma.session.create({
    data: {
      id: sha256(token),
      userId,
      expiresAt: new Date(Date.now() + ttlMs()),
      userAgent: req.get('user-agent')?.slice(0, 255),
      ip: req.ip,
    },
  });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: ttlMs(),
  });
}

export async function getSessionUser(req: Request) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token || typeof token !== 'string') return null;
  const session = await prisma.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  // Sliding expiry: refresh at most once an hour
  if (Date.now() - session.lastSeenAt.getTime() > 60 * 60 * 1000) {
    await prisma.session.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date(), expiresAt: new Date(Date.now() + ttlMs()) },
    });
  }
  return { session, user: session.user };
}

export async function destroySession(req: Request, res: Response) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) await prisma.session.deleteMany({ where: { id: sha256(token) } });
  res.clearCookie(SESSION_COOKIE, { path: '/', httpOnly: true, secure: env.isProd, sameSite: 'lax' });
}
