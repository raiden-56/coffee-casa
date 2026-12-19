import type { Request } from 'express';
import { prisma } from '../db.js';

export async function logActivity(
  req: Request,
  action: string,
  opts: { entity?: string; entityId?: string; details?: Record<string, unknown>; userId?: string; userName?: string } = {},
) {
  try {
    await prisma.activityLog.create({
      data: {
        action,
        entity: opts.entity,
        entityId: opts.entityId,
        details: (opts.details ?? undefined) as object | undefined,
        userId: opts.userId ?? req.user?.id,
        userName: opts.userName ?? req.user?.name,
        ip: req.ip,
      },
    });
  } catch (e) {
    console.error('Failed to write activity log', e);
  }
}
