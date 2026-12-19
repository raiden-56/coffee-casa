import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import type { Me, Permission } from './types';

export const ME_KEY = ['admin', 'me'] as const;

/** Resolves to the signed-in admin, or null when there is no valid session. */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await api<Me>('/admin/auth/me');
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
  });
}

/** Permission check against the cached session. The server enforces the same rules. */
export function useCan() {
  const { data } = useMe();
  return (perm: Permission) => Boolean(data?.permissions.includes(perm));
}

export function useSignOutLocally() {
  const qc = useQueryClient();
  return () => {
    qc.setQueryData(ME_KEY, null);
    qc.removeQueries({ predicate: (q) => q.queryKey[0] === 'admin' && q.queryKey[1] !== 'me' });
  };
}

export const ROLE_LABEL = { SUPER_ADMIN: 'Super Admin', ADMIN: 'Admin', CONTENT_MANAGER: 'Content Manager' } as const;

export const PERMISSION_LABEL: Record<Permission, string> = {
  'dashboard:read': 'View dashboard',
  'menu:write': 'Manage menu & categories',
  'gallery:write': 'Manage gallery & uploads',
  'content:write': 'Edit website content',
  'reservations:manage': 'Manage reservations',
  'enquiries:manage': 'Manage enquiries',
  'settings:write': 'Edit business settings',
  'users:manage': 'Manage admin users',
  'logs:read': 'View activity log',
};
