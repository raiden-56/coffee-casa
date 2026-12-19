/** Menu, categories, gallery, website content and uploads. */
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../../db.js';
import { requirePermission } from '../../auth/middleware.js';
import { logActivity } from '../../lib/activity.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { CONTENT, getAllContent, type ContentKey } from '../../lib/site-config.js';
import { removeLocalImage, storeImage } from '../../lib/storage.js';
import { slugify } from '../../lib/util.js';

export const catalogRouter = Router();

const imageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === '' || v.startsWith('/uploads/') || /^https:\/\//.test(v), 'Use an uploaded image or an https:// URL')
  .transform((v) => v || null)
  .nullable()
  .optional();
const idList = z.object({ ids: z.array(z.string().min(1)).min(1).max(1000) });

async function uniqueSlug(model: 'category' | 'menuItem', base: string, excludeId?: string) {
  const root = slugify(base) || 'item';
  let slug = root;
  for (let i = 2; ; i++) {
    const existing =
      model === 'category'
        ? await prisma.category.findUnique({ where: { slug } })
        : await prisma.menuItem.findUnique({ where: { slug } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
}

// ---------- Uploads ----------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(badRequest('Upload a JPG, PNG, WebP, AVIF or GIF image'));
  },
});

catalogRouter.post('/uploads', requirePermission('gallery:write'), upload.single('file'), async (req, res) => {
  if (!req.file) throw badRequest('Choose an image to upload');
  try {
    const stored = await storeImage(req.file.buffer);
    await logActivity(req, 'media.upload', { entity: 'media', details: { url: stored.url } });
    res.status(201).json(stored);
  } catch (e) {
    if ((e as Error).message?.includes('Input buffer')) throw badRequest('That file is not a valid image');
    throw e;
  }
});

// ---------- Categories ----------
const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(60),
  description: z.string().trim().max(300).optional().nullable(),
  imageUrl,
  active: z.boolean().optional(),
});

catalogRouter.get('/categories', requirePermission('menu:write'), async (_req, res) => {
  const cats = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { items: true } } } });
  res.json(cats);
});

catalogRouter.post('/categories', requirePermission('menu:write'), async (req, res) => {
  const data = categorySchema.parse(req.body);
  const max = await prisma.category.aggregate({ _max: { sortOrder: true } });
  const cat = await prisma.category.create({
    data: { ...data, slug: await uniqueSlug('category', data.name), sortOrder: (max._max.sortOrder ?? 0) + 1 },
  });
  await logActivity(req, 'category.create', { entity: 'category', entityId: cat.id, details: { name: cat.name } });
  res.status(201).json(cat);
});

catalogRouter.put('/categories/reorder', requirePermission('menu:write'), async (req, res) => {
  const { ids } = idList.parse(req.body);
  await prisma.$transaction(ids.map((id, i) => prisma.category.update({ where: { id }, data: { sortOrder: i } })));
  await logActivity(req, 'category.reorder', { entity: 'category' });
  res.json({ ok: true });
});

catalogRouter.patch('/categories/:id', requirePermission('menu:write'), async (req, res) => {
  const data = categorySchema.partial().parse(req.body);
  const id = String(req.params.id);
  const slug = data.name ? await uniqueSlug('category', data.name, id) : undefined;
  const before = await prisma.category.findUniqueOrThrow({ where: { id } });
  const cat = await prisma.category.update({ where: { id }, data: { ...data, ...(slug && { slug }) } });
  if (data.imageUrl !== undefined && before.imageUrl !== cat.imageUrl) await removeLocalImage(before.imageUrl);
  await logActivity(req, 'category.update', { entity: 'category', entityId: cat.id, details: { name: cat.name, changes: Object.keys(data) } });
  res.json(cat);
});

catalogRouter.delete('/categories/:id', requirePermission('menu:write'), async (req, res) => {
  const id = String(req.params.id);
  const count = await prisma.menuItem.count({ where: { categoryId: id } });
  if (count) throw badRequest(`Move or delete the ${count} item${count === 1 ? '' : 's'} in this category first.`);
  const cat = await prisma.category.delete({ where: { id } });
  await removeLocalImage(cat.imageUrl);
  await logActivity(req, 'category.delete', { entity: 'category', entityId: id, details: { name: cat.name } });
  res.json({ ok: true });
});

// ---------- Menu items ----------
const itemSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  description: z.string().trim().max(600).optional().nullable(),
  price: z.number().int('Whole rupees only').min(0).max(100000).nullable().optional(),
  categoryId: z.string().min(1, 'Choose a category'),
  imageUrl,
  dietary: z.enum(['VEG', 'NON_VEG', 'EGG']),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
  available: z.boolean().optional(),
  featured: z.boolean().optional(),
  isNew: z.boolean().optional(),
});

catalogRouter.get('/menu-items', requirePermission('menu:write'), async (req, res) => {
  const q = z
    .object({
      q: z.string().trim().max(100).optional(),
      categoryId: z.string().optional(),
      dietary: z.enum(['VEG', 'NON_VEG', 'EGG']).optional(),
      status: z.enum(['available', 'unavailable', 'featured', 'new']).optional(),
    })
    .parse(req.query);
  const items = await prisma.menuItem.findMany({
    where: {
      ...(q.q && { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }] }),
      ...(q.categoryId && { categoryId: q.categoryId }),
      ...(q.dietary && { dietary: q.dietary }),
      ...(q.status === 'available' && { available: true }),
      ...(q.status === 'unavailable' && { available: false }),
      ...(q.status === 'featured' && { featured: true }),
      ...(q.status === 'new' && { isNew: true }),
    },
    orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
    include: { category: { select: { id: true, name: true } } },
  });
  res.json(items);
});

catalogRouter.post('/menu-items', requirePermission('menu:write'), async (req, res) => {
  const data = itemSchema.parse(req.body);
  if (!(await prisma.category.findUnique({ where: { id: data.categoryId } }))) throw badRequest('Category not found');
  const max = await prisma.menuItem.aggregate({ where: { categoryId: data.categoryId }, _max: { sortOrder: true } });
  const item = await prisma.menuItem.create({
    data: { ...data, slug: await uniqueSlug('menuItem', data.name), sortOrder: (max._max.sortOrder ?? 0) + 1 },
  });
  await logActivity(req, 'menu.create', { entity: 'menuItem', entityId: item.id, details: { name: item.name, price: item.price } });
  res.status(201).json(item);
});

catalogRouter.put('/menu-items/reorder', requirePermission('menu:write'), async (req, res) => {
  const { ids } = idList.parse(req.body);
  await prisma.$transaction(ids.map((id, i) => prisma.menuItem.update({ where: { id }, data: { sortOrder: i } })));
  await logActivity(req, 'menu.reorder', { entity: 'menuItem', details: { count: ids.length } });
  res.json({ ok: true });
});

catalogRouter.post('/menu-items/bulk', requirePermission('menu:write'), async (req, res) => {
  const { ids, set } = idList
    .extend({ set: z.object({ available: z.boolean().optional(), featured: z.boolean().optional(), isNew: z.boolean().optional() }) })
    .parse(req.body);
  const r = await prisma.menuItem.updateMany({ where: { id: { in: ids } }, data: set });
  await logActivity(req, 'menu.bulk_update', { entity: 'menuItem', details: { count: r.count, set } });
  res.json({ updated: r.count });
});

catalogRouter.patch('/menu-items/:id', requirePermission('menu:write'), async (req, res) => {
  const id = String(req.params.id);
  const data = itemSchema.partial().parse(req.body);
  const before = await prisma.menuItem.findUnique({ where: { id } });
  if (!before) throw notFound('Menu item');
  const slug = data.name && data.name !== before.name ? await uniqueSlug('menuItem', data.name, id) : undefined;
  const item = await prisma.menuItem.update({ where: { id }, data: { ...data, ...(slug && { slug }) } });
  if (data.imageUrl !== undefined && before.imageUrl !== item.imageUrl) await removeLocalImage(before.imageUrl);
  const changes: Record<string, unknown> = {};
  for (const k of Object.keys(data) as (keyof typeof data)[])
    if (JSON.stringify(before[k]) !== JSON.stringify(item[k])) changes[k] = { from: before[k], to: item[k] };
  await logActivity(req, 'menu.update', { entity: 'menuItem', entityId: id, details: { name: item.name, changes } });
  res.json(item);
});

catalogRouter.delete('/menu-items/:id', requirePermission('menu:write'), async (req, res) => {
  const id = String(req.params.id);
  const item = await prisma.menuItem.delete({ where: { id } });
  await removeLocalImage(item.imageUrl);
  await logActivity(req, 'menu.delete', { entity: 'menuItem', entityId: id, details: { name: item.name } });
  res.json({ ok: true });
});

// ---------- Gallery ----------
const gallerySchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(100),
  alt: z.string().trim().min(3, 'Describe the image for screen readers').max(200),
  url: z.string().trim().refine((v) => v.startsWith('/uploads/') || /^https:\/\//.test(v), 'Upload an image first'),
  category: z.string().trim().min(1).max(40),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  published: z.boolean().optional(),
});

catalogRouter.get('/gallery', requirePermission('gallery:write'), async (_req, res) => {
  res.json(await prisma.galleryImage.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] }));
});

catalogRouter.post('/gallery', requirePermission('gallery:write'), async (req, res) => {
  const data = gallerySchema.parse(req.body);
  const min = await prisma.galleryImage.aggregate({ _min: { sortOrder: true } });
  const img = await prisma.galleryImage.create({ data: { ...data, sortOrder: (min._min.sortOrder ?? 1) - 1 } });
  await logActivity(req, 'gallery.create', { entity: 'gallery', entityId: img.id, details: { title: img.title } });
  res.status(201).json(img);
});

catalogRouter.put('/gallery/reorder', requirePermission('gallery:write'), async (req, res) => {
  const { ids } = idList.parse(req.body);
  await prisma.$transaction(ids.map((id, i) => prisma.galleryImage.update({ where: { id }, data: { sortOrder: i } })));
  await logActivity(req, 'gallery.reorder', { entity: 'gallery' });
  res.json({ ok: true });
});

catalogRouter.patch('/gallery/:id', requirePermission('gallery:write'), async (req, res) => {
  const id = String(req.params.id);
  const data = gallerySchema.partial().parse(req.body);
  const before = await prisma.galleryImage.findUnique({ where: { id } });
  if (!before) throw notFound('Image');
  const img = await prisma.galleryImage.update({ where: { id }, data });
  if (data.url && data.url !== before.url) await removeLocalImage(before.url);
  await logActivity(req, 'gallery.update', { entity: 'gallery', entityId: id, details: { title: img.title, changes: Object.keys(data) } });
  res.json(img);
});

catalogRouter.delete('/gallery/:id', requirePermission('gallery:write'), async (req, res) => {
  const id = String(req.params.id);
  const img = await prisma.galleryImage.delete({ where: { id } });
  await removeLocalImage(img.url);
  await logActivity(req, 'gallery.delete', { entity: 'gallery', entityId: id, details: { title: img.title } });
  res.json({ ok: true });
});

// ---------- Website content ----------
catalogRouter.get('/content', requirePermission('content:write'), async (_req, res) => {
  res.json(await getAllContent());
});

catalogRouter.put('/content/:key', requirePermission('content:write'), async (req, res) => {
  const key = String(req.params.key) as ContentKey;
  if (!(key in CONTENT)) throw notFound('Content section');
  const value = CONTENT[key].parse(req.body);
  await prisma.contentBlock.upsert({
    where: { key },
    create: { key, value: value as object, updatedById: req.user!.id },
    update: { value: value as object, updatedById: req.user!.id },
  });
  await logActivity(req, 'content.update', { entity: 'content', entityId: key });
  res.json(value);
});
