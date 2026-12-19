/** Reservations, enquiries, users, settings, activity logs and dashboard metrics. */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma, type Prisma } from '../../db.js';
import { requirePermission } from '../../auth/middleware.js';
import { can, ROLE_PERMISSIONS } from '../../auth/permissions.js';
import { logActivity } from '../../lib/activity.js';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { getAllSettings, SETTINGS, type SettingKey } from '../../lib/site-config.js';
import { addDays, cafeNow } from '../../lib/time.js';
import { reservationCode, toCsv } from '../../lib/util.js';
import { assertBookable } from '../../services/reservations.js';
import { reservationInput } from '../public.js';
import { passwordSchema, publicUser } from './auth.js';

export const opsRouter = Router();

const STATUSES = ['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'] as const;
const dateQ = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();

// ---------- Reservations ----------
const reservationFilters = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  from: dateQ,
  to: dateQ,
  cancelRequested: z.enum(['true']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20),
  sort: z.enum(['upcoming', 'newest']).default('upcoming'),
});

function reservationWhere(f: z.infer<typeof reservationFilters>): Prisma.ReservationWhereInput {
  return {
    ...(f.q && {
      OR: [
        { name: { contains: f.q, mode: 'insensitive' } },
        { phone: { contains: f.q.replace(/\s/g, '') } },
        { email: { contains: f.q, mode: 'insensitive' } },
        { code: { contains: f.q.toUpperCase() } },
      ],
    }),
    ...(f.status && { status: f.status }),
    ...(f.cancelRequested && { cancelRequested: true, status: { in: ['PENDING', 'CONFIRMED'] } }),
    ...((f.from || f.to) && { date: { ...(f.from && { gte: f.from }), ...(f.to && { lte: f.to }) } }),
  };
}

opsRouter.get('/reservations', requirePermission('reservations:manage'), async (req, res) => {
  const f = reservationFilters.parse(req.query);
  const where = reservationWhere(f);
  const orderBy: Prisma.ReservationOrderByWithRelationInput[] =
    f.sort === 'newest' ? [{ createdAt: 'desc' }] : [{ date: 'asc' }, { time: 'asc' }];
  const [total, rows] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({ where, orderBy, skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
  ]);
  res.json({ total, page: f.page, pageSize: f.pageSize, rows });
});

opsRouter.get('/reservations/export.csv', requirePermission('reservations:manage'), async (req, res) => {
  const f = reservationFilters.parse(req.query);
  const rows = await prisma.reservation.findMany({ where: reservationWhere(f), orderBy: [{ date: 'asc' }, { time: 'asc' }], take: 10000 });
  const csv = toCsv(rows as never, [
    { key: 'code', label: 'Reference' },
    { key: 'date', label: 'Date' },
    { key: 'time', label: 'Time' },
    { key: 'guests', label: 'Guests' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'status', label: 'Status' },
    { key: 'cancelRequested', label: 'Cancellation requested' },
    { key: 'cancelReason', label: 'Cancellation reason' },
    { key: 'specialRequests', label: 'Special requests' },
    { key: 'adminNotes', label: 'Internal notes' },
    { key: 'createdAt', label: 'Submitted at' },
  ]);
  await logActivity(req, 'reservation.export', { entity: 'reservation', details: { count: rows.length, filters: f } });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="coffee-casa-reservations-${cafeNow().date}.csv"`);
  res.send(csv);
});

opsRouter.get('/reservations/:id', requirePermission('reservations:manage'), async (req, res) => {
  const r = await prisma.reservation.findUnique({ where: { id: String(req.params.id) } });
  if (!r) throw notFound('Reservation');
  const history = await prisma.activityLog.findMany({
    where: { entity: 'reservation', entityId: r.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ ...r, history });
});

/** Phone / walk-in bookings entered by staff. Capacity rules still apply. */
opsRouter.post('/reservations', requirePermission('reservations:manage'), async (req, res) => {
  const data = reservationInput.extend({ status: z.enum(['PENDING', 'CONFIRMED']).default('CONFIRMED'), adminNotes: z.string().max(1000).optional() }).parse(req.body);
  const problem = await assertBookable(data.date, data.time, data.guests);
  if (problem) throw badRequest(problem);
  let code = reservationCode();
  while (await prisma.reservation.findUnique({ where: { code } })) code = reservationCode();
  const r = await prisma.reservation.create({ data: { ...data, code, email: data.email || null, specialRequests: data.specialRequests || null } });
  await logActivity(req, 'reservation.create', { entity: 'reservation', entityId: r.id, details: { code, status: r.status } });
  res.status(201).json(r);
});

opsRouter.patch('/reservations/:id', requirePermission('reservations:manage'), async (req, res) => {
  const id = String(req.params.id);
  const data = z
    .object({
      status: z.enum(STATUSES).optional(),
      adminNotes: z.string().max(1000).nullable().optional(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
      guests: z.number().int().min(1).max(100).optional(),
    })
    .parse(req.body);
  const before = await prisma.reservation.findUnique({ where: { id } });
  if (!before) throw notFound('Reservation');

  const nextStatus = data.status ?? before.status;
  const moving = data.date || data.time || data.guests;
  const reactivating = ['PENDING', 'CONFIRMED'].includes(nextStatus) && !['PENDING', 'CONFIRMED'].includes(before.status);
  if (moving || reactivating) {
    const problem = await assertBookable(data.date ?? before.date, data.time ?? before.time, data.guests ?? before.guests, id);
    if (problem) throw badRequest(problem);
  }
  const r = await prisma.reservation.update({
    where: { id },
    data,
  });
  const changes: Record<string, unknown> = {};
  for (const k of Object.keys(data) as (keyof typeof data)[])
    if (before[k] !== r[k]) changes[k] = { from: before[k], to: r[k] };
  await logActivity(req, data.status && data.status !== before.status ? 'reservation.status' : 'reservation.update', {
    entity: 'reservation',
    entityId: id,
    details: { code: r.code, changes },
  });
  res.json(r);
});

// ---------- Enquiries ----------
opsRouter.get('/enquiries', requirePermission('enquiries:manage'), async (req, res) => {
  const f = z
    .object({
      q: z.string().trim().max(100).optional(),
      status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']).optional(),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(5).max(100).default(20),
    })
    .parse(req.query);
  const where: Prisma.EnquiryWhereInput = {
    ...(f.status && { status: f.status }),
    ...(f.q && {
      OR: [
        { name: { contains: f.q, mode: 'insensitive' } },
        { email: { contains: f.q, mode: 'insensitive' } },
        { phone: { contains: f.q } },
        { message: { contains: f.q, mode: 'insensitive' } },
      ],
    }),
  };
  const [total, rows] = await Promise.all([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
  ]);
  res.json({ total, page: f.page, pageSize: f.pageSize, rows });
});

opsRouter.patch('/enquiries/:id', requirePermission('enquiries:manage'), async (req, res) => {
  const id = String(req.params.id);
  const data = z.object({ status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED']).optional(), notes: z.string().max(2000).nullable().optional() }).parse(req.body);
  const before = await prisma.enquiry.findUnique({ where: { id } });
  if (!before) throw notFound('Enquiry');
  const e = await prisma.enquiry.update({ where: { id }, data });
  await logActivity(req, 'enquiry.update', { entity: 'enquiry', entityId: id, details: { from: before.status, to: e.status, notesChanged: data.notes !== undefined } });
  res.json(e);
});

opsRouter.delete('/enquiries/:id', requirePermission('enquiries:manage'), async (req, res) => {
  const id = String(req.params.id);
  const e = await prisma.enquiry.delete({ where: { id } });
  await logActivity(req, 'enquiry.delete', { entity: 'enquiry', entityId: id, details: { name: e.name } });
  res.json({ ok: true });
});

// ---------- Users ----------
const userSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']),
  active: z.boolean().optional(),
});

opsRouter.get('/users', requirePermission('users:manage'), async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
  res.json({ users: users.map((u) => ({ ...publicUser(u), active: u.active, createdAt: u.createdAt })), rolePermissions: ROLE_PERMISSIONS });
});

opsRouter.post('/users', requirePermission('users:manage'), async (req, res) => {
  const data = userSchema.extend({ password: passwordSchema }).parse(req.body);
  const { password, ...rest } = data;
  const u = await prisma.user.create({ data: { ...rest, passwordHash: await bcrypt.hash(password, 12) } });
  await logActivity(req, 'user.create', { entity: 'user', entityId: u.id, details: { email: u.email, role: u.role } });
  res.status(201).json(publicUser(u));
});

async function assertNotLastSuperAdmin(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (u?.role !== 'SUPER_ADMIN' || !u.active) return;
  const others = await prisma.user.count({ where: { role: 'SUPER_ADMIN', active: true, NOT: { id: userId } } });
  if (!others) throw badRequest('There must always be at least one active Super Admin.');
}

opsRouter.patch('/users/:id', requirePermission('users:manage'), async (req, res) => {
  const id = String(req.params.id);
  const data = userSchema.partial().extend({ password: passwordSchema.optional() }).parse(req.body);
  if (id === req.user!.id && (data.role || data.active === false)) throw forbidden('You cannot change your own role or deactivate yourself.');
  if ((data.role && data.role !== 'SUPER_ADMIN') || data.active === false) await assertNotLastSuperAdmin(id);
  const { password, ...rest } = data;
  const u = await prisma.user.update({
    where: { id },
    data: { ...rest, ...(password && { passwordHash: await bcrypt.hash(password, 12) }) },
  });
  // Force re-login after security-relevant changes to someone else's account
  if (id !== req.user!.id && (data.active === false || password || data.role)) await prisma.session.deleteMany({ where: { userId: id } });
  await logActivity(req, 'user.update', { entity: 'user', entityId: id, details: { email: u.email, changes: Object.keys(data).filter((k) => k !== 'password'), passwordReset: Boolean(password) } });
  res.json(publicUser(u));
});

opsRouter.delete('/users/:id', requirePermission('users:manage'), async (req, res) => {
  const id = String(req.params.id);
  if (id === req.user!.id) throw forbidden('You cannot delete your own account.');
  await assertNotLastSuperAdmin(id);
  const u = await prisma.user.delete({ where: { id } });
  await logActivity(req, 'user.delete', { entity: 'user', entityId: id, details: { email: u.email } });
  res.json({ ok: true });
});

// ---------- Settings ----------
opsRouter.get('/settings', async (req, res) => {
  // Readable by every signed-in admin (contact details are needed across the portal); writes are restricted.
  res.json({ ...(await getAllSettings()), canEdit: can(req.user!.role, 'settings:write') });
});

opsRouter.put('/settings/:key', requirePermission('settings:write'), async (req, res) => {
  const key = String(req.params.key) as SettingKey;
  if (!(key in SETTINGS)) throw notFound('Setting');
  const value = SETTINGS[key].parse(req.body);
  await prisma.setting.upsert({ where: { key }, create: { key, value: value as object }, update: { value: value as object } });
  await logActivity(req, 'settings.update', { entity: 'settings', entityId: key });
  res.json(value);
});

// ---------- Activity logs ----------
opsRouter.get('/activity', requirePermission('logs:read'), async (req, res) => {
  const f = z
    .object({
      q: z.string().trim().max(100).optional(),
      action: z.string().trim().max(60).optional(),
      userId: z.string().optional(),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(10).max(200).default(50),
    })
    .parse(req.query);
  const where: Prisma.ActivityLogWhereInput = {
    ...(f.action && { action: { startsWith: f.action } }),
    ...(f.userId && { userId: f.userId }),
    ...(f.q && { OR: [{ userName: { contains: f.q, mode: 'insensitive' } }, { action: { contains: f.q, mode: 'insensitive' } }, { entityId: { contains: f.q } }] }),
  };
  const [total, rows] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
  ]);
  res.json({ total, page: f.page, pageSize: f.pageSize, rows });
});

// ---------- Dashboard ----------
opsRouter.get('/dashboard', requirePermission('dashboard:read'), async (req, res) => {
  const role = req.user!.role;
  const showOps = can(role, 'reservations:manage');
  const today = cafeNow().date;
  const from = addDays(today, -13);
  const to = addDays(today, 14);

  const [menuTotal, menuActive, menuFeatured, byCategory] = await Promise.all([
    prisma.menuItem.count(),
    prisma.menuItem.count({ where: { available: true } }),
    prisma.menuItem.count({ where: { featured: true } }),
    prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { name: true, _count: { select: { items: true } } } }),
  ]);
  const galleryCount = await prisma.galleryImage.count({ where: { published: true } });
  const base = {
    menu: { total: menuTotal, active: menuActive, featured: menuFeatured, byCategory: byCategory.map((c) => ({ name: c.name, count: c._count.items })) },
    gallery: { published: galleryCount },
  };

  const recentActivity = can(role, 'logs:read')
    ? await prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8 })
    : await prisma.activityLog.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 8 });

  if (!showOps) {
    res.json({ ...base, recentActivity, reservations: null, enquiries: null });
    return;
  }

  const [statusGroups, todayCount, upcoming, recent, cancelRequests, trendRows, enquiryGroups, guestsToday] = await Promise.all([
    prisma.reservation.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.reservation.count({ where: { date: today, status: { in: ['PENDING', 'CONFIRMED'] } } }),
    prisma.reservation.count({ where: { date: { gte: today }, status: { in: ['PENDING', 'CONFIRMED'] } } }),
    prisma.reservation.findMany({ orderBy: { createdAt: 'desc' }, take: 6 }),
    prisma.reservation.count({ where: { cancelRequested: true, status: { in: ['PENDING', 'CONFIRMED'] } } }),
    prisma.reservation.groupBy({ by: ['date', 'status'], where: { date: { gte: from, lte: to } }, _count: { _all: true }, _sum: { guests: true } }),
    prisma.enquiry.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.reservation.aggregate({ where: { date: today, status: { in: ['PENDING', 'CONFIRMED'] } }, _sum: { guests: true } }),
  ]);
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<(typeof STATUSES)[number], number>;
  for (const g of statusGroups) byStatus[g.status] = g._count._all;

  const trend: { date: string; requests: number; confirmed: number; guests: number }[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const rows = trendRows.filter((r) => r.date === d);
    trend.push({
      date: d,
      requests: rows.reduce((a, r) => a + r._count._all, 0),
      confirmed: rows.filter((r) => r.status === 'CONFIRMED' || r.status === 'COMPLETED').reduce((a, r) => a + r._count._all, 0),
      guests: rows.filter((r) => r.status !== 'REJECTED' && r.status !== 'CANCELLED').reduce((a, r) => a + (r._sum.guests ?? 0), 0),
    });
  }
  const enq = { NEW: 0, IN_PROGRESS: 0, RESOLVED: 0 };
  for (const g of enquiryGroups) enq[g.status] = g._count._all;

  res.json({
    ...base,
    recentActivity,
    reservations: {
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      byStatus,
      today: todayCount,
      guestsToday: guestsToday._sum.guests ?? 0,
      upcoming,
      cancelRequests,
      recent,
      trend,
      today_date: today,
    },
    enquiries: { total: enq.NEW + enq.IN_PROGRESS + enq.RESOLVED, byStatus: enq },
  });
});
