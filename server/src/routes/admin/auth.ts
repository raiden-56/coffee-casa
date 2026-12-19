import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { env } from '../../env.js';
import { requireAuth } from '../../auth/middleware.js';
import { ROLE_PERMISSIONS } from '../../auth/permissions.js';
import { createSession, destroySession } from '../../auth/session.js';
import { logActivity } from '../../lib/activity.js';
import { badRequest, HttpError, unauthorized } from '../../lib/errors.js';
import { sendMail } from '../../lib/mailer.js';
import { randomToken, sha256 } from '../../lib/util.js';

export const authRouter = Router();

export const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Include at least one letter and one number');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' },
});
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many reset requests. Try again later.' } });

// Used to equalise timing when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-0', 10);

export const publicUser = (u: { id: string; email: string; name: string; role: keyof typeof ROLE_PERMISSIONS; lastLoginAt: Date | null }) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  lastLoginAt: u.lastLoginAt,
  permissions: ROLE_PERMISSIONS[u.role],
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Email or password is incorrect');
  if (!user.active) throw new HttpError(403, 'This account has been deactivated. Contact a Super Admin.');
  await createSession(res, req, user.id);
  const updated = await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await logActivity(req, 'auth.login', { userId: user.id, userName: user.name, entity: 'user', entityId: user.id });
  res.json(publicUser(updated));
});

authRouter.post('/logout', async (req, res) => {
  await destroySession(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json(publicUser(req.user!));
});

authRouter.post('/forgot-password', resetLimiter, async (req, res) => {
  const { email } = z.object({ email: z.string().trim().toLowerCase().email() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (user?.active) {
    const token = randomToken(32);
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
    });
    const link = `${env.SITE_URL.replace(/\/$/, '')}/admin/reset-password?token=${token}`;
    await sendMail(
      user.email,
      'Reset your Coffee Casa admin password',
      `Hi ${user.name},\n\nUse this link within 1 hour to choose a new password:\n${link}\n\nIf you didn't request this, you can ignore this email.`,
    );
    await logActivity(req, 'auth.password_reset_requested', { userId: user.id, userName: user.name, entity: 'user', entityId: user.id });
  }
  // Same response either way so emails can't be enumerated.
  res.json({ ok: true, message: 'If that email belongs to an admin, a reset link is on its way.' });
});

authRouter.post('/reset-password', resetLimiter, async (req, res) => {
  const { token, password } = z.object({ token: z.string().min(20).max(200), password: passwordSchema }).parse(req.body);
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!row || row.usedAt || row.expiresAt < new Date() || !row.user.active) throw badRequest('This reset link is invalid or has expired.');
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password, 12) } }),
    prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: row.userId } }),
  ]);
  await logActivity(req, 'auth.password_reset', { userId: row.userId, userName: row.user.name, entity: 'user', entityId: row.userId });
  res.json({ ok: true });
});

authRouter.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = z.object({ currentPassword: z.string().min(1), newPassword: passwordSchema }).parse(req.body);
  const user = req.user!;
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw unauthorized('Current password is incorrect');
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } });
  // Sign out every other session, keep this one
  await prisma.session.deleteMany({ where: { userId: user.id, NOT: { id: sha256(req.cookies.cc_session ?? req.cookies['__Host-cc_session'] ?? '') } } });
  await logActivity(req, 'auth.password_changed', { entity: 'user', entityId: user.id });
  res.json({ ok: true });
});
