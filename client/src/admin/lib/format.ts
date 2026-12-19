import type { EnquiryStatus, ReservationStatus } from './types';

export type Tone = 'neutral' | 'amber' | 'green' | 'red' | 'stone' | 'brown' | 'olive';

export const RESERVATION_STATUS: Record<ReservationStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Pending', tone: 'amber' },
  CONFIRMED: { label: 'Confirmed', tone: 'green' },
  REJECTED: { label: 'Rejected', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'stone' },
  COMPLETED: { label: 'Completed', tone: 'brown' },
};
export const RESERVATION_STATUSES = Object.keys(RESERVATION_STATUS) as ReservationStatus[];

export const ENQUIRY_STATUS: Record<EnquiryStatus, { label: string; tone: Tone }> = {
  NEW: { label: 'New', tone: 'amber' },
  IN_PROGRESS: { label: 'In progress', tone: 'olive' },
  RESOLVED: { label: 'Resolved', tone: 'green' },
};
export const ENQUIRY_STATUSES = Object.keys(ENQUIRY_STATUS) as EnquiryStatus[];

const nf = new Intl.NumberFormat('en-IN');
export const num = (n: number | null | undefined) => (n === null || n === undefined ? '–' : nf.format(n));

export function relativeTime(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 45) return 'just now';
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (diff < 3600) return rtf.format(-Math.max(1, Math.round(diff / 60)), 'minute');
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  if (diff < 604800) return rtf.format(-Math.round(diff / 86400), 'day');
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Today's date in the café's timezone (Asia/Kolkata), YYYY-MM-DD. */
export function cafeToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Signed in',
  'auth.password_reset_requested': 'Requested a password reset',
  'auth.password_reset': 'Reset password via email link',
  'auth.password_changed': 'Changed password',
  'menu.create': 'Added menu item',
  'menu.update': 'Updated menu item',
  'menu.delete': 'Deleted menu item',
  'menu.reorder': 'Reordered menu items',
  'menu.bulk_update': 'Bulk-updated menu items',
  'category.create': 'Added category',
  'category.update': 'Updated category',
  'category.delete': 'Deleted category',
  'category.reorder': 'Reordered categories',
  'reservation.create': 'Created reservation',
  'reservation.update': 'Updated reservation',
  'reservation.status': 'Changed reservation status',
  'reservation.export': 'Exported reservations',
  'content.update': 'Edited website content',
  'settings.update': 'Changed settings',
  'user.create': 'Created admin user',
  'user.update': 'Updated admin user',
  'user.delete': 'Deleted admin user',
  'gallery.create': 'Added gallery image',
  'gallery.update': 'Updated gallery image',
  'gallery.delete': 'Deleted gallery image',
  'gallery.reorder': 'Reordered gallery',
  'enquiry.update': 'Updated enquiry',
  'enquiry.delete': 'Deleted enquiry',
  'media.upload': 'Uploaded an image',
};
export const actionLabel = (a: string) => ACTION_LABELS[a] ?? a;

/** Short human subject for an activity row, e.g. the item name or reservation code. */
export function activitySubject(details: unknown, entityId: string | null): string | null {
  if (details && typeof details === 'object') {
    const d = details as Record<string, unknown>;
    for (const k of ['name', 'title', 'code', 'email'] as const) if (typeof d[k] === 'string') return d[k] as string;
  }
  if (entityId && entityId.length < 20) return entityId;
  return null;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
