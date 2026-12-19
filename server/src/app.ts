import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './env.js';
import { prisma } from './db.js';
import { requireAuth, sameOriginWrites } from './auth/middleware.js';
import { apiNotFound, errorHandler } from './lib/errors.js';
import { UPLOAD_DIR } from './lib/storage.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/admin/auth.js';
import { catalogRouter } from './routes/admin/catalog.js';
import { opsRouter } from './routes/admin/operations.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          // admins may paste https image URLs in Content, so any https image source is allowed
          'img-src': ["'self'", 'data:', 'blob:', 'https:'],
          'frame-src': ['https://www.google.com', 'https://maps.google.com'],
          'connect-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'worker-src': ["'self'", 'blob:'],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  app.get('/api/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true });
  });

  // Public API
  app.use('/api', sameOriginWrites, publicRouter);

  // Admin API — every route below auth requires a valid session; permissions are checked per route.
  const admin = Router();
  admin.use(sameOriginWrites);
  admin.use('/auth', authRouter);
  admin.use(requireAuth);
  admin.use(catalogRouter);
  admin.use(opsRouter);
  app.use('/api/admin', admin);
  app.use('/api', apiNotFound);

  // Uploaded media
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));

  // SEO
  const site = env.SITE_URL.replace(/\/$/, '');
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api\n\nSitemap: ${site}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', async (_req, res) => {
    const pages = [
      { path: '/', priority: '1.0' },
      { path: '/menu', priority: '0.9' },
      { path: '/reservations', priority: '0.8' },
      { path: '/about', priority: '0.7' },
      { path: '/gallery', priority: '0.6' },
      { path: '/contact', priority: '0.7' },
    ];
    const last = await prisma.menuItem.aggregate({ _max: { updatedAt: true } });
    const lastmod = (last._max.updatedAt ?? new Date()).toISOString().slice(0, 10);
    const urls = pages
      .map((p) => `  <url><loc>${site}${p.path}</loc><lastmod>${lastmod}</lastmod><priority>${p.priority}</priority></url>`)
      .join('\n');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  // Production: serve the built client (single deployment)
  const clientDist = path.resolve(process.cwd(), '../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist, { index: false, maxAge: '1y', immutable: true }));
    app.get(/^\/(?!api|uploads).*/, (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
