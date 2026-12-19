/**
 * Seeds the database with VERIFIED data only:
 *  - Menu categories, items, prices and veg/non-veg/egg markers exactly as published on coffeecasa.co
 *  - Default settings + website copy (see src/lib/site-config.ts)
 *  - A first Super Admin account (from SEED_ADMIN_* env vars)
 *  - Placeholder gallery photos (clearly titled; replace with real café photography in Admin › Gallery)
 * No reservations or enquiries are created. Safe to re-run: existing rows are left untouched.
 */
import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import menu from './data/menu.json' with { type: 'json' };
import { prisma } from '../src/db.js';
import { CONTENT_DEFAULTS, SETTING_DEFAULTS } from '../src/lib/site-config.js';
import { slugify } from '../src/lib/util.js';

type SourceItem = { category: string; name: string; price: number; type: 'Veg' | 'Non-Veg' | 'Egg'; desc: string };

const u = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

/** Representative placeholder photography (Unsplash) — swap for real dish photos in the admin. */
const CATEGORY_IMAGES: Record<string, string> = {
  Coffee: u('1572442388796-11668a67e53d'),
  'Cold Coffee': u('1461023058943-07fcbe16d735'),
  'Juices & Shakes': u('1563805042-7684c019e1cb'),
  Breakfast: u('1504754524776-8f4f37790ca0'),
  Eggs: u('1525351484163-7529414344d8'),
  Pizza: u('1513104890138-7c749659a591'),
  Pasta: u('1612874742237-6526221588e3'),
  Burger: u('1568901346375-23c9450c58cd'),
  Dessert: u('1571877227200-a0d98ea607e9'),
};
const ITEM_IMAGES: Record<string, { image: string; featured?: boolean }> = {
  Cappuccino: { image: u('1572442388796-11668a67e53d'), featured: true },
  Latte: { image: u('1541167760496-1628856ab772'), featured: true },
  Americano: { image: u('1514432324607-a09d9b4aefdd') },
  'Iced Latte': { image: u('1461023058943-07fcbe16d735'), featured: true },
  Affogato: { image: u('1551024506-0bccd828d307'), featured: true },
  'Italian Margherita Pizza': { image: u('1513104890138-7c749659a591'), featured: true },
  'Penne Arrabbiata': { image: u('1621996346565-e3dbc646d9a9'), featured: true },
  'Spaghetti Aglio Olio': { image: u('1612874742237-6526221588e3') },
  'Chicken Burger': { image: u('1568901346375-23c9450c58cd'), featured: true },
  'French Toast': { image: u('1484723091739-30a097e8f929'), featured: true },
  'Sunny Side Up': { image: u('1525351484163-7529414344d8') },
  Tiramisu: { image: u('1571877227200-a0d98ea607e9'), featured: true },
  'Oreo Milk Shake': { image: u('1563805042-7684c019e1cb'), featured: true },
};

const GALLERY: { id: string; title: string; alt: string; category: string; w: number; h: number }[] = [
  { id: '1495474472287-4d71bcdd2085', title: 'Cheers over coffee', alt: 'Friends clinking cups of latte and iced coffee across a wooden table', category: 'people', w: 1600, h: 1068 },
  { id: '1541167760496-1628856ab772', title: 'Latte art pour', alt: 'Steamed milk poured into a cup of espresso forming latte art', category: 'coffee', w: 1600, h: 896 },
  { id: '1513104890138-7c749659a591', title: 'Wood-fired style pizza', alt: 'Pizza with melted cheese and cherry tomatoes on a board', category: 'food', w: 1600, h: 1068 },
  { id: '1554118811-1e0d58224f24', title: 'Café interior', alt: 'Bright café interior with tables, chairs and plants', category: 'interior', w: 1600, h: 1096 },
  { id: '1447933601403-0c6688de566e', title: 'Roasted beans', alt: 'Close-up of dark roasted coffee beans', category: 'coffee', w: 1600, h: 1220 },
  { id: '1484723091739-30a097e8f929', title: 'French toast stack', alt: 'French toast topped with banana slices and blueberries', category: 'food', w: 1600, h: 2068 },
  { id: '1453614512568-c4024d13c247', title: 'The coffee bar', alt: 'Coffee bar counter with grinders and shelves under pendant lights', category: 'interior', w: 1600, h: 900 },
  { id: '1442512595331-e89e73853f31', title: 'Slow pour-over', alt: 'Barista pouring hot water over a pour-over coffee dripper', category: 'coffee', w: 1600, h: 1068 },
  { id: '1621996346565-e3dbc646d9a9', title: 'Penne in red sauce', alt: 'Plate of penne pasta in tomato sauce', category: 'food', w: 1600, h: 1600 },
  { id: '1525610553991-2bede1a236e2', title: 'Evenings at the café', alt: 'Guests chatting at tables in a busy café', category: 'people', w: 1600, h: 1068 },
  { id: '1563805042-7684c019e1cb', title: 'Oreo shake', alt: 'Chocolate cookie milkshake topped with cream and cookies', category: 'food', w: 1600, h: 2844 },
  { id: '1534040385115-33dcb3acba5b', title: 'Window seat', alt: 'Cup of coffee and notebook on a table by a sunny window', category: 'ambience', w: 1600, h: 2400 },
  { id: '1572442388796-11668a67e53d', title: 'Cappuccino', alt: 'Cappuccino with leaf latte art on a saucer', category: 'coffee', w: 1600, h: 1464 },
  { id: '1571877227200-a0d98ea607e9', title: 'Tiramisu', alt: 'Slice of tiramisu dusted with cocoa on a plate', category: 'food', w: 1600, h: 2132 },
  { id: '1600093463592-8e36ae95ef56', title: 'Green corners', alt: 'Café seating surrounded by hanging plants', category: 'ambience', w: 1600, h: 1068 },
  { id: '1509042239860-f550ce710b93', title: 'Lattes on the table', alt: 'Several lattes with latte art on a wooden table with plants', category: 'coffee', w: 1600, h: 2400 },
];

const DIETARY = { Veg: 'VEG', 'Non-Veg': 'NON_VEG', Egg: 'EGG' } as const;

async function main() {
  // ---- Settings & content (only if missing) ----
  for (const [key, value] of Object.entries(SETTING_DEFAULTS))
    await prisma.setting.upsert({ where: { key }, create: { key, value: value as object }, update: {} });
  for (const [key, value] of Object.entries(CONTENT_DEFAULTS))
    await prisma.contentBlock.upsert({ where: { key }, create: { key, value: value as object }, update: {} });

  // ---- Menu (only if empty) ----
  if ((await prisma.menuItem.count()) === 0) {
    const items = menu as SourceItem[];
    const categories = [...new Set(items.map((i) => i.category))];
    const usedSlugs = new Set<string>();
    for (const [ci, name] of categories.entries()) {
      const cat = await prisma.category.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name), sortOrder: ci, imageUrl: CATEGORY_IMAGES[name] ?? null },
        update: {},
      });
      const inCat = items.filter((i) => i.category === name);
      await prisma.menuItem.createMany({
        data: inCat.map((i, idx) => {
          let slug = slugify(i.name);
          while (usedSlugs.has(slug)) slug = `${slug}-${idx}`;
          usedSlugs.add(slug);
          const extra = ITEM_IMAGES[i.name];
          const special = /casa special/i.test(i.desc);
          return {
            name: i.name,
            slug,
            description: special ? null : i.desc || null,
            price: i.price,
            categoryId: cat.id,
            dietary: DIETARY[i.type],
            imageUrl: extra?.image ?? null,
            featured: extra?.featured ?? false,
            tags: special ? ['Casa Special'] : [],
            sortOrder: idx,
          };
        }),
      });
    }
    console.log(`Seeded ${categories.length} categories and ${items.length} menu items from coffeecasa.co`);
  }

  // ---- Gallery placeholders (only if empty) ----
  if ((await prisma.galleryImage.count()) === 0) {
    await prisma.galleryImage.createMany({
      data: GALLERY.map((g, i) => ({
        title: g.title,
        alt: g.alt,
        category: g.category,
        url: u(g.id, 1600),
        width: g.w,
        height: g.h,
        sortOrder: i,
      })),
    });
    console.log(`Seeded ${GALLERY.length} placeholder gallery images (replace with real café photos)`);
  }

  // ---- First Super Admin ----
  if ((await prisma.user.count()) === 0) {
    const email = (process.env.SEED_ADMIN_EMAIL || 'owner@coffeecasa.co').toLowerCase();
    const name = process.env.SEED_ADMIN_NAME || 'Coffee Casa Owner';
    let password = process.env.SEED_ADMIN_PASSWORD;
    let generated = false;
    if (!password) {
      password = crypto.randomBytes(12).toString('base64url') + '7a';
      generated = true;
    }
    await prisma.user.create({ data: { email, name, role: 'SUPER_ADMIN', passwordHash: await bcrypt.hash(password, 12) } });
    console.log(`Created Super Admin ${email}`);
    if (generated) console.log(`  Temporary password (shown once — change it after first login): ${password}`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
