import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { badRequest, notFound } from '../lib/errors.js';
import { getAllContent, getAllSettings } from '../lib/site-config.js';
import { normalizePhone, reservationCode } from '../lib/util.js';
import { assertBookable, getAvailability } from '../services/reservations.js';

export const publicRouter = Router();

const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many submissions. Please try again in a few minutes.' } });
const lookupLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many attempts. Please try again later.' } });

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine((p) => /^(\+?91)?[6-9]\d{9}$/.test(p) || /^\+\d{8,15}$/.test(p), 'Enter a valid phone number');
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date');
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a time');
const honeypot = z.string().max(0).optional(); // bots fill hidden fields

// ---------- Site bootstrap ----------
publicRouter.get('/site', async (_req, res) => {
  const [settings, content, categories] = await Promise.all([
    getAllSettings(),
    getAllContent(),
    prisma.category.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' }, select: { name: true, slug: true } }),
  ]);
  res.set('Cache-Control', 'public, max-age=30');
  res.json({
    business: settings.business,
    hours: settings.hours.published ? settings.hours : { published: false, days: [], note: '' },
    social: settings.social,
    reservations: {
      enabled: settings.reservations.enabled,
      maxPartySize: settings.reservations.maxPartySize,
      maxAdvanceDays: settings.reservations.maxAdvanceDays,
    },
    content,
    categories,
  });
});

// ---------- Menu ----------
publicRouter.get('/menu', async (_req, res) => {
  const categories = await prisma.category.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
    include: { items: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] } },
  });
  res.set('Cache-Control', 'public, max-age=30');
  res.json(
    categories.map(({ items, createdAt, updatedAt, active, ...c }) => ({
      ...c,
      items: items.map(({ createdAt: _c, updatedAt: _u, categoryId: _cat, ...i }) => i),
    })),
  );
});

// ---------- Gallery ----------
publicRouter.get('/gallery', async (_req, res) => {
  const images = await prisma.galleryImage.findMany({
    where: { published: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    select: { id: true, title: true, alt: true, url: true, category: true, width: true, height: true },
  });
  res.set('Cache-Control', 'public, max-age=30');
  res.json(images);
});

// ---------- Enquiries ----------
const enquirySchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name').max(80),
    email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]).optional(),
    phone: z.union([phoneSchema, z.literal('')]).optional(),
    subject: z.string().trim().max(120).optional(),
    message: z.string().trim().min(10, 'Tell us a little more (10+ characters)').max(2000),
    website: honeypot,
  })
  .refine((d) => d.email || d.phone, { message: 'Add an email or phone so we can reply', path: ['email'] });

publicRouter.post('/enquiries', formLimiter, async (req, res) => {
  const data = enquirySchema.parse(req.body);
  const enquiry = await prisma.enquiry.create({
    data: { name: data.name, email: data.email || null, phone: data.phone || null, subject: data.subject || null, message: data.message },
  });
  res.status(201).json({ id: enquiry.id, ok: true });
});

// ---------- Reservations ----------
publicRouter.get('/reservations/availability', async (req, res) => {
  const date = dateSchema.parse(req.query.date);
  res.set('Cache-Control', 'no-store');
  res.json(await getAvailability(date));
});

export const reservationInput = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  phone: phoneSchema,
  email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]).optional(),
  date: dateSchema,
  time: timeSchema,
  guests: z.coerce.number().int().min(1, 'At least 1 guest').max(100),
  specialRequests: z.string().trim().max(500).optional(),
});

const publicView = (r: { code: string; name: string; date: string; time: string; guests: number; status: string; cancelRequested: boolean; specialRequests: string | null; createdAt: Date }) => ({
  code: r.code,
  name: r.name,
  date: r.date,
  time: r.time,
  guests: r.guests,
  status: r.status,
  cancelRequested: r.cancelRequested,
  specialRequests: r.specialRequests,
  createdAt: r.createdAt,
});

publicRouter.post('/reservations', formLimiter, async (req, res) => {
  honeypot.parse(req.body?.website);
  const data = reservationInput.parse(req.body);
  const problem = await assertBookable(data.date, data.time, data.guests);
  if (problem) throw badRequest(problem);
  let code = reservationCode();
  while (await prisma.reservation.findUnique({ where: { code } })) code = reservationCode();
  const r = await prisma.reservation.create({
    data: { ...data, code, email: data.email || null, specialRequests: data.specialRequests || null },
  });
  res.status(201).json(publicView(r));
});

const lookupSchema = z.object({ code: z.string().trim().toUpperCase().min(4).max(20), phone: phoneSchema });
const samePhone = (a: string, b: string) => a.replace(/\D/g, '').slice(-10) === b.replace(/\D/g, '').slice(-10);

publicRouter.post('/reservations/lookup', lookupLimiter, async (req, res) => {
  const { code, phone } = lookupSchema.parse(req.body);
  const r = await prisma.reservation.findUnique({ where: { code } });
  if (!r || !samePhone(r.phone, phone)) throw notFound('Reservation');
  res.json(publicView(r));
});

publicRouter.post('/reservations/cancel', lookupLimiter, async (req, res) => {
  const { code, phone, reason } = lookupSchema.extend({ reason: z.string().trim().max(300).optional() }).parse(req.body);
  const r = await prisma.reservation.findUnique({ where: { code } });
  if (!r || !samePhone(r.phone, phone)) throw notFound('Reservation');
  if (!['PENDING', 'CONFIRMED'].includes(r.status)) throw badRequest(`This reservation is already ${r.status.toLowerCase()}.`);
  // Unconfirmed requests can be withdrawn immediately; confirmed tables go to the team for review.
  const updated = await prisma.reservation.update({
    where: { id: r.id },
    data:
      r.status === 'PENDING'
        ? { status: 'CANCELLED', cancelRequested: true, cancelReason: reason || 'Withdrawn by guest' }
        : { cancelRequested: true, cancelReason: reason || null },
  });
  res.json(publicView(updated));
});
