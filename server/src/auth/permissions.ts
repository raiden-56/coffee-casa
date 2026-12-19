import type { Role } from '../generated/prisma/enums.js';

export const PERMISSIONS = [
  'dashboard:read',
  'menu:write',
  'gallery:write',
  'content:write',
  'reservations:manage',
  'enquiries:manage',
  'settings:write',
  'users:manage',
  'logs:read',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Single source of truth for role permissions — enforced server-side on every admin route. */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: [...PERMISSIONS],
  ADMIN: [
    'dashboard:read',
    'menu:write',
    'gallery:write',
    'content:write',
    'reservations:manage',
    'enquiries:manage',
    'settings:write',
    'logs:read',
  ],
  CONTENT_MANAGER: ['dashboard:read', 'menu:write', 'gallery:write', 'content:write'],
};

export const can = (role: Role, perm: Permission) => ROLE_PERMISSIONS[role].includes(perm);
