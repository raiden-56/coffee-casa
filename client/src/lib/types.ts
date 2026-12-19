export type Dietary = 'VEG' | 'NON_VEG' | 'EGG';
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type EnquiryStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'CONTENT_MANAGER';
export type Permission =
  | 'dashboard:read' | 'menu:write' | 'gallery:write' | 'content:write' | 'reservations:manage'
  | 'enquiries:manage' | 'settings:write' | 'users:manage' | 'logs:read';

export interface MenuItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | null;
  imageUrl: string | null;
  dietary: Dietary;
  tags: string[];
  available: boolean;
  featured: boolean;
  isNew: boolean;
  sortOrder: number;
}
export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  items: MenuItem[];
}
export interface GalleryImage {
  id: string;
  title: string;
  alt: string;
  url: string;
  category: string;
  width: number | null;
  height: number | null;
}

export interface Business {
  name: string; tagline: string; phone: string; whatsapp: string; email: string;
  streetAddress: string; locality: string; city: string; region: string; postalCode: string; country: string;
  mapsUrl: string; mapsEmbedQuery: string; latitude: number | null; longitude: number | null; priceRange: string;
}
export interface DayHours { closed: boolean; open: string | null; close: string | null }
export interface Hours { published: boolean; days: DayHours[]; note: string }
export interface Social { instagram: string; facebook: string; youtube: string; zomato: string; swiggy: string; googleReviews: string }
export interface ReservationConfig {
  enabled: boolean; useBusinessHours: boolean; openingTime: string; closingTime: string;
  lastSeatingBeforeCloseMinutes: number; slotIntervalMinutes: number; maxGuestsPerSlot: number; maxPartySize: number;
  minLeadMinutes: number; maxAdvanceDays: number; closedWeekdays: number[]; blackoutDates: string[]; reviewed: boolean;
}

export interface Cta { label: string; href: string }
export interface ImageCard { title: string; text: string; image: string }
export interface SiteContent {
  hero: { eyebrow: string; headline: string; headlineAccent: string; description: string; primaryCta: Cta; secondaryCta: Cta; fallbackImage: string };
  promo: { enabled: boolean; text: string; linkLabel: string; href: string };
  story: { eyebrow: string; heading: string; body: string; items: ImageCard[] };
  explore: { eyebrow: string; heading: string; intro: string };
  features: { eyebrow: string; heading: string; items: ImageCard[] };
  about: { eyebrow: string; heading: string; paragraphs: string[]; image: string; secondaryImage: string };
  contact: { heading: string; intro: string };
  footer: { blurb: string };
  seo: { title: string; description: string; ogImage: string };
}
export interface SiteData {
  business: Business;
  hours: Hours;
  social: Social;
  reservations: { enabled: boolean; maxPartySize: number; maxAdvanceDays: number };
  content: SiteContent;
  categories: { name: string; slug: string }[];
}

export interface Slot { time: string; remaining: number; available: boolean }
export interface DayAvailability { date: string; open: boolean; reason?: string; slots: Slot[]; maxPartySize: number }
export interface PublicReservation {
  code: string; name: string; date: string; time: string; guests: number; status: ReservationStatus;
  cancelRequested: boolean; specialRequests: string | null; createdAt: string;
}
