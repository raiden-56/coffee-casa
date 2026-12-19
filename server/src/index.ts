import { createApp } from './app.js';
import { env } from './env.js';
import { prisma } from './db.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`Coffee Casa API listening on http://localhost:${env.PORT}`);
});

// Housekeeping: purge expired sessions and reset tokens every 6 hours
const purge = () =>
  Promise.all([
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
  ]).catch((e) => console.error('Purge failed', e));
purge();
setInterval(purge, 6 * 60 * 60 * 1000).unref();

const shutdown = () => {
  server.close(() => prisma.$disconnect().finally(() => process.exit(0)));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
