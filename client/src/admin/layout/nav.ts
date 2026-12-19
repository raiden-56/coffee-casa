import type { LucideIcon } from 'lucide-react';
import { CalendarCheck2, FolderTree, History, Images, Inbox, LayoutDashboard, PanelsTopLeft, Settings, UsersRound, UtensilsCrossed } from 'lucide-react';
import type { Permission } from '../lib/types';

export type NavItem = { to: string; label: string; icon: LucideIcon; perm?: Permission; badge?: 'pendingReservations' | 'newEnquiries' };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  { label: 'Overview', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard:read' }] },
  {
    label: 'Front of house',
    items: [
      { to: '/admin/reservations', label: 'Reservations', icon: CalendarCheck2, perm: 'reservations:manage', badge: 'pendingReservations' },
      { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox, perm: 'enquiries:manage', badge: 'newEnquiries' },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { to: '/admin/menu', label: 'Menu items', icon: UtensilsCrossed, perm: 'menu:write' },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree, perm: 'menu:write' },
      { to: '/admin/gallery', label: 'Gallery', icon: Images, perm: 'gallery:write' },
    ],
  },
  { label: 'Website', items: [{ to: '/admin/content', label: 'Page content', icon: PanelsTopLeft, perm: 'content:write' }] },
  {
    label: 'Administration',
    items: [
      { to: '/admin/users', label: 'Users', icon: UsersRound, perm: 'users:manage' },
      { to: '/admin/activity-logs', label: 'Activity log', icon: History, perm: 'logs:read' },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];
