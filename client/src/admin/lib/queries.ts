import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AdminCategory, AdminSettings, Dashboard } from './types';

export const keys = {
  dashboard: ['admin', 'dashboard'] as const,
  categories: ['admin', 'categories'] as const,
  menu: ['admin', 'menu'] as const,
  reservations: ['admin', 'reservations'] as const,
  reservation: (id: string) => ['admin', 'reservation', id] as const,
  enquiries: ['admin', 'enquiries'] as const,
  gallery: ['admin', 'gallery'] as const,
  content: ['admin', 'content'] as const,
  users: ['admin', 'users'] as const,
  activity: ['admin', 'activity'] as const,
  settings: ['admin', 'settings'] as const,
};

export function useDashboard(enabled = true) {
  return useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>('/admin/dashboard'), enabled, refetchInterval: 120_000, staleTime: 30_000 });
}

export function useCategories(enabled = true) {
  return useQuery({ queryKey: keys.categories, queryFn: () => api<AdminCategory[]>('/admin/categories'), enabled });
}

export function useSettings() {
  return useQuery({ queryKey: keys.settings, queryFn: () => api<AdminSettings>('/admin/settings') });
}
