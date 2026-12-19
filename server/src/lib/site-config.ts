/**
 * Schemas and defaults for editable business settings and website content.
 * Defaults hold ONLY information verified from the existing coffeecasa.co site or the
 * owner's brief. Unknown facts (hours, socials, email) default to empty and stay hidden
 * on the public site until an administrator fills them in.
 */
import { z } from 'zod';
import { prisma } from '../db.js';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24h)');
// Only web links: rejects javascript:, data: and other schemes that would be unsafe in an href.
const httpUrl = z.string().trim().max(1000).url().refine((u) => /^https?:\/\//i.test(u), 'Use a link starting with https://');
const optUrl = z.union([httpUrl, z.literal('')]).default('');
// Images are either uploads served by this API or https URLs.
const img = z
  .union([z.string().trim().max(1000).regex(/^\/uploads\/[\w./-]+$/, 'Upload an image or use an https:// URL'), httpUrl, z.literal('')])
  .default('');

// ---------- Settings ----------
export const businessSchema = z.object({
  name: z.string().min(1).max(80),
  tagline: z.string().max(160),
  phone: z.string().min(5).max(20),
  whatsapp: z.string().max(20).default(''),
  email: z.union([z.string().email(), z.literal('')]).default(''),
  streetAddress: z.string().max(200),
  locality: z.string().max(100),
  city: z.string().max(80),
  region: z.string().max(80),
  postalCode: z.string().max(12),
  country: z.string().max(4).default('IN'),
  mapsUrl: optUrl,
  mapsEmbedQuery: z.string().max(200),
  latitude: z.number().nullable().default(null),
  longitude: z.number().nullable().default(null),
  priceRange: z.string().max(10).default(''),
});

const dayHours = z.object({
  closed: z.boolean(),
  open: hhmm.nullable(),
  close: hhmm.nullable(),
});
export const hoursSchema = z.object({
  /** Only when true are hours shown publicly and used in structured data. */
  published: z.boolean(),
  /** index 0 = Sunday … 6 = Saturday */
  days: z.array(dayHours).length(7),
  note: z.string().max(200).default(''),
});

export const reservationConfigSchema = z
  .object({
    enabled: z.boolean(),
    /** When true and hours are published, seating window follows business hours per day. */
    useBusinessHours: z.boolean(),
    openingTime: hhmm,
    closingTime: hhmm,
    lastSeatingBeforeCloseMinutes: z.number().int().min(0).max(240),
    slotIntervalMinutes: z.number().int().refine((n) => [15, 30, 45, 60].includes(n), 'Use 15, 30, 45 or 60'),
    maxGuestsPerSlot: z.number().int().min(1).max(500),
    maxPartySize: z.number().int().min(1).max(100),
    minLeadMinutes: z.number().int().min(0).max(7 * 24 * 60),
    maxAdvanceDays: z.number().int().min(1).max(365),
    closedWeekdays: z.array(z.number().int().min(0).max(6)).default([]),
    blackoutDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
    /** Set true once the owner has reviewed these operational defaults. */
    reviewed: z.boolean().default(false),
  })
  .refine((c) => c.openingTime < c.closingTime, { message: 'Closing time must be after opening time', path: ['closingTime'] });

export const socialSchema = z.object({
  instagram: optUrl,
  facebook: optUrl,
  youtube: optUrl,
  zomato: optUrl,
  swiggy: optUrl,
  googleReviews: optUrl,
});

export const SETTINGS = {
  business: businessSchema,
  hours: hoursSchema,
  reservations: reservationConfigSchema,
  social: socialSchema,
} as const;
export type SettingKey = keyof typeof SETTINGS;

export const SETTING_DEFAULTS: { [K in SettingKey]: z.infer<(typeof SETTINGS)[K]> } = {
  business: {
    name: 'Coffee Casa',
    tagline: 'Brewing Happiness, Serving Flavours.',
    // From the owner's brief. NOTE: the live site's tel: links use +91 91873 40300 — confirm which is current.
    phone: '+919108700449',
    whatsapp: '',
    email: '',
    streetAddress: 'No. 233, 9th Main, 1st Block, HRBR Layout',
    locality: 'Kalyananagar, Bangalore North',
    city: 'Bangalore',
    region: 'Karnataka',
    postalCode: '560043',
    country: 'IN',
    mapsUrl: 'https://maps.app.goo.gl/h4Jvc4GDP9qaLsk99',
    mapsEmbedQuery: 'Coffee Casa Kalyananagar Bangalore',
    latitude: null,
    longitude: null,
    priceRange: '₹₹',
  },
  hours: {
    published: false,
    days: Array.from({ length: 7 }, () => ({ closed: false, open: null, close: null })),
    note: '',
  },
  reservations: {
    enabled: true,
    useBusinessHours: true,
    // Operational placeholders — review in Admin › Settings before launch.
    openingTime: '10:00',
    closingTime: '22:00',
    lastSeatingBeforeCloseMinutes: 60,
    slotIntervalMinutes: 30,
    maxGuestsPerSlot: 20,
    maxPartySize: 12,
    minLeadMinutes: 60,
    maxAdvanceDays: 30,
    closedWeekdays: [],
    blackoutDates: [],
    reviewed: false,
  },
  social: { instagram: '', facebook: '', youtube: '', zomato: '', swiggy: '', googleReviews: '' },
};

// ---------- Content ----------
const cta = z.object({ label: z.string().max(40), href: z.string().max(200) });
const imageCard = z.object({ title: z.string().max(80), text: z.string().max(400), image: img });

export const CONTENT = {
  hero: z.object({
    eyebrow: z.string().max(80),
    headline: z.string().max(120),
    headlineAccent: z.string().max(120),
    description: z.string().max(300),
    primaryCta: cta,
    secondaryCta: cta,
    /** Shown when WebGL is unavailable or reduced motion is on */
    fallbackImage: img,
  }),
  promo: z.object({ enabled: z.boolean(), text: z.string().max(160), linkLabel: z.string().max(40), href: z.string().max(200) }),
  story: z.object({
    eyebrow: z.string().max(60),
    heading: z.string().max(120),
    body: z.string().max(800),
    items: z.array(imageCard).max(6),
  }),
  explore: z.object({
    eyebrow: z.string().max(60),
    heading: z.string().max(120),
    intro: z.string().max(300),
  }),
  features: z.object({
    eyebrow: z.string().max(60),
    heading: z.string().max(120),
    items: z.array(imageCard).min(1).max(4),
  }),
  about: z.object({
    eyebrow: z.string().max(60),
    heading: z.string().max(120),
    paragraphs: z.array(z.string().max(800)).min(1).max(5),
    image: img,
    secondaryImage: img,
  }),
  contact: z.object({ heading: z.string().max(120), intro: z.string().max(400) }),
  footer: z.object({ blurb: z.string().max(300) }),
  seo: z.object({ title: z.string().max(70), description: z.string().max(170), ogImage: img }),
} as const;
export type ContentKey = keyof typeof CONTENT;

const u = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const CONTENT_DEFAULTS: { [K in ContentKey]: z.infer<(typeof CONTENT)[K]> } = {
  hero: {
    eyebrow: 'Kalyananagar, Bangalore',
    headline: 'More Than Coffee.',
    headlineAccent: "It's a Casa Experience.",
    description: 'Discover handcrafted coffee, delicious food and unforgettable moments at Coffee Casa.',
    primaryCta: { label: 'Explore Our Menu', href: '/menu' },
    secondaryCta: { label: 'Discover Our Café', href: '/about' },
    fallbackImage: u('1587080413959-06b859fb107d'),
  },
  promo: { enabled: false, text: '', linkLabel: '', href: '' },
  story: {
    eyebrow: 'Brewing Happiness, Serving Flavours',
    heading: 'Crafted With Passion. Served With Love.',
    body: 'From rich espressos to silky lattes, every cup is crafted with precision and love — and our kitchen makes pizzas, pastas, burgers and more fresh with quality ingredients daily.',
    items: [
      { title: 'The Pour', text: 'Espresso pulled to order and milk steamed to a silky finish.', image: u('1541167760496-1628856ab772') },
      { title: 'The Beans', text: 'Coffee at the heart of everything we serve.', image: u('1447933601403-0c6688de566e') },
      { title: 'The Kitchen', text: 'Plates made fresh with quality ingredients daily.', image: u('1528712306091-ed0763094c98') },
      { title: 'The Table', text: 'A warm corner of Kalyananagar to slow down in.', image: u('1509042239860-f550ce710b93') },
    ],
  },
  explore: {
    eyebrow: 'Explore the menu',
    heading: 'Something for every hour',
    intro: 'From the first coffee of the morning to dessert after dinner. Pick a category to see everything on it.',
  },
  features: {
    eyebrow: 'What we serve',
    heading: 'Why Coffee Casa?',
    items: [
      { title: 'Artisan Coffee', text: 'From rich espressos to silky lattes, every cup is crafted with precision and love.', image: u('1511920170033-f8396924c348', 1200) },
      { title: 'Handmade Plates', text: 'Pizzas, pastas, burgers and more — made fresh with quality ingredients daily.', image: u('1565299624946-b28f40a0ae38', 1200) },
      { title: 'Something for Everyone', text: 'An extensive menu spanning veg, non-veg and egg options for every palate.', image: u('1504754524776-8f4f37790ca0', 1200) },
      { title: 'A Place to Connect', text: 'Have a question or want to make a reservation? Give us a call — we’re happy to help!', image: u('1495474472287-4d71bcdd2085', 1200) },
    ],
  },
  about: {
    eyebrow: 'About our café',
    heading: 'Your Everyday Escape, Served Fresh.',
    paragraphs: [
      'Coffee Casa is a neighbourhood café on 9th Main, HRBR Layout in Kalyananagar — brewing everything from rich espressos and silky lattes to filter coffee, cold brews, teas, shakes and mojitos.',
      'Our kitchen makes pizzas, pastas, burgers, sandwiches, all-day breakfasts and desserts fresh with quality ingredients daily, with veg, non-veg and egg options for every palate.',
    ],
    image: u('1554118811-1e0d58224f24'),
    secondaryImage: u('1442512595331-e89e73853f31', 1000),
  },
  contact: {
    heading: 'Visit Coffee Casa',
    intro: 'Have a question or want to make a reservation? Give us a call — we’re happy to help!',
  },
  footer: { blurb: 'Brewing Happiness, Serving Flavours.' },
  seo: {
    title: 'Coffee Casa – Brewing Happiness, Serving Flavours',
    description:
      'Coffee Casa is a café in HRBR Layout, Kalyananagar, Bangalore serving artisan coffee, pizzas, pastas, burgers, all-day breakfast and desserts. Book a table online.',
    ogImage: u('1587080413959-06b859fb107d', 1200),
  },
};

// ---------- Accessors ----------
export async function getSetting<K extends SettingKey>(key: K): Promise<z.infer<(typeof SETTINGS)[K]>> {
  const row = await prisma.setting.findUnique({ where: { key } });
  if (!row) return SETTING_DEFAULTS[key];
  const parsed = SETTINGS[key].safeParse(row.value);
  return (parsed.success ? parsed.data : { ...SETTING_DEFAULTS[key], ...(row.value as object) }) as z.infer<(typeof SETTINGS)[K]>;
}

export async function getAllSettings() {
  const rows = await prisma.setting.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(SETTINGS) as SettingKey[]) {
    const parsed = SETTINGS[key].safeParse(map[key]);
    out[key] = parsed.success ? parsed.data : SETTING_DEFAULTS[key];
  }
  return out as typeof SETTING_DEFAULTS;
}

export async function getAllContent() {
  const rows = await prisma.contentBlock.findMany();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(CONTENT) as ContentKey[]) {
    const parsed = CONTENT[key].safeParse(map[key]);
    out[key] = parsed.success ? parsed.data : CONTENT_DEFAULTS[key];
  }
  return out as typeof CONTENT_DEFAULTS;
}
