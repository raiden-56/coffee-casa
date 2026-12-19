import type {
  Business,
  Dietary,
  EnquiryStatus,
  GalleryImage,
  Hours,
  MenuItem,
  Permission,
  ReservationConfig,
  ReservationStatus,
  Role,
  Social,
} from '@/lib/types';

export type { Business, Dietary, EnquiryStatus, Hours, Permission, ReservationConfig, ReservationStatus, Role, Social };

export interface Me {
  id: string;
  email: string;
  name: string;
  role: Role;
  lastLoginAt: string | null;
  permissions: Permission[];
}

export interface Paginated<T> {
  total: number;
  page: number;
  pageSize: number;
  rows: T[];
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  _count: { items: number };
}

export interface AdminMenuItem extends MenuItem {
  categoryId: string;
  category: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface Reservation {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  date: string;
  time: string;
  guests: number;
  specialRequests: string | null;
  status: ReservationStatus;
  cancelRequested: boolean;
  cancelReason: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  details: unknown;
  ip: string | null;
  createdAt: string;
}

export interface ReservationDetail extends Reservation {
  history: ActivityLog[];
}

export interface Enquiry {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string;
  status: EnquiryStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser extends Me {
  active: boolean;
  createdAt: string;
}

export interface UsersResponse {
  users: AdminUser[];
  rolePermissions: Record<Role, Permission[]>;
}

export interface AdminGalleryImage extends GalleryImage {
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
}

export interface TrendPoint {
  date: string;
  requests: number;
  confirmed: number;
  guests: number;
}

export interface Dashboard {
  menu: { total: number; active: number; featured: number; byCategory: { name: string; count: number }[] };
  gallery: { published: number };
  recentActivity: ActivityLog[];
  reservations: null | {
    total: number;
    byStatus: Record<ReservationStatus, number>;
    today: number;
    guestsToday: number;
    upcoming: number;
    cancelRequests: number;
    recent: Reservation[];
    trend: TrendPoint[];
    today_date: string;
  };
  enquiries: null | { total: number; byStatus: Record<EnquiryStatus, number> };
}

export interface AdminSettings {
  business: Business;
  hours: Hours;
  reservations: ReservationConfig;
  social: Social;
  canEdit: boolean;
}
