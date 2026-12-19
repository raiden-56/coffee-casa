# Coffee Casa — website & admin portal

A rebuild of coffeecasa.co: an immersive public site (3D hero, scroll-driven "Art of Every Pour"
scene, menu, gallery, reservations, contact) and an admin portal at `/admin` that manages
everything the site shows.

```
client/   React 19 + TypeScript + Vite 8, Tailwind 4, Framer Motion, GSAP ScrollTrigger, Lenis,
          three.js / React Three Fiber / drei (procedural models, no downloads), Recharts (admin)
server/   Node + Express 5, PostgreSQL via Prisma 7, Zod validation, bcrypt, cookie sessions, RBAC
brand/    original logo file
```

## Run it locally

Requirements: Node 22+ and npm 11+. No Docker or native PostgreSQL needed for development.

```powershell
npm install
```

```powershell
copy server\.env.example server\.env
```

Edit `server/.env`: set `SEED_ADMIN_PASSWORD` (or leave it empty and the seed prints a one-time
password), and set `SITE_URL` / `CORS_ORIGINS` to the address Vite prints (default
`http://localhost:5173`).

Start the local database in its own terminal (Prisma's bundled PostgreSQL on port 54390) and
leave it running:

```powershell
npm run db:local
```

Then, in a second terminal, create the tables and seed data once:

```powershell
npm run db:setup
```

and start the API (port 4000) and the site together:

```powershell
npm run dev
```

- Site: the URL Vite prints (5173 by default; it picks the next free port if 5173 is taken)
- Admin: `<site>/admin` — sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `server/.env`

## What the seed creates

- **Menu**: all 166 items in 16 categories, with prices and veg / non-veg / egg markers, taken
  from the menu published on coffeecasa.co. Nothing was invented.
- **Business details**: name, tagline, address, phone, Google Maps link.
- **Placeholders, clearly marked**: category cover images, a few dish photos and the 16 gallery
  images are licensed Unsplash photos standing in for real café photography. Replace them
  in *Admin → Menu / Gallery*.
- **Hidden until you fill them in**: opening hours, WhatsApp, email and social links. The site
  shows none of them (and leaves them out of the structured data) until they are set in
  *Admin → Settings*.
- **No fake reservations or enquiries.** Dashboard numbers come only from real records.

## Admin portal

| Area | What it does |
| --- | --- |
| Dashboard | Live counts, today's bookings, 28-day reservation and enquiry trends, menu breakdown |
| Menu / Categories | Create, edit, delete, reorder; images, prices, availability, featured, new, dietary tags |
| Reservations | Search and filter, detail drawer with history, status changes (Pending, Confirmed, Rejected, Cancelled, Completed), cancellation requests, staff bookings, CSV export |
| Gallery | Upload, caption, alt text, categories, reorder |
| Content | Hero, promo bar, story, pour steps, features, about, contact, footer, SEO text |
| Enquiries | Status, internal notes, resolve, delete |
| Settings | Business details, opening hours, reservation rules, social links |
| Users | Invite admins, roles, deactivate, reset passwords (Super Admin only) |
| Activity logs | Who changed what, and when |

**Roles** (enforced by the API on every route, not only hidden in the UI):

- *Super Admin*: everything, including users.
- *Admin*: everything except managing users.
- *Content Manager*: dashboard (menu numbers only), menu, gallery and content.

**Security**: passwords hashed with bcrypt (cost 12); sessions are random tokens in an HTTP-only,
SameSite=Lax cookie (`__Host-` prefixed and `Secure` in production), with only a SHA-256 hash stored;
state-changing requests must come from an allowed origin; login and public forms are rate limited;
changing a user's role, status or password signs them out everywhere.

## Reservations

Availability is computed from saved reservations and the rules in *Settings → Reservations*:
seating window, slot length, guests per slot, largest party, booking lead time and how far ahead
guests can book. Pending and confirmed bookings count against capacity. If "use opening hours" is on and hours
are published, each day's slots are limited to that day's hours.

> The default seating window (10:00–22:00, 30-minute slots, 20 guests per slot) is a placeholder.
> Review it in *Settings → Reservations* before going live.

Guests get a booking code (`CC-XXXXXX`) and can look a booking up with code + phone number.
Pending bookings can be cancelled straight away; a confirmed booking becomes a cancellation
request for staff to approve.

## Integrations (optional)

| Variable | Purpose | If unset |
| --- | --- | --- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Password-reset email | The reset link is printed in the API log |
| `CLOUDINARY_URL`, `CLOUDINARY_FOLDER` | Image hosting with on-the-fly resizing | Uploads are converted to WebP and saved in `server/uploads` |

All uploads are checked, resized to at most 2000 px and converted to WebP before storage.

## Production

1. Provision PostgreSQL 14+. `docker compose up -d` starts one locally (set `POSTGRES_PASSWORD`
   first).
2. Set `server/.env` for production: `NODE_ENV=production`, `SITE_URL=https://your-domain`,
   `CORS_ORIGINS=https://your-domain`, `DATABASE_URL`, and SMTP / Cloudinary if used.
3. Build and run (the API serves the built site, `/sitemap.xml` and `/robots.txt`):

```powershell
npm run build
```

```powershell
npm run db:setup
```

```powershell
npm start
```

Serve it over HTTPS behind a reverse proxy; the session cookie is `Secure` in production.

## Before launch: check these

- **Phone number**: the site uses **+91 91087 00449** as provided. The current coffeecasa.co
  links to **+91 91873 40300**. Confirm which is right and update it in *Admin → Settings*.
- Opening hours, WhatsApp, email and social links are empty; add the verified ones.
- Replace the Unsplash placeholder photos with real café, food and interior photos.
- The featured dishes and "Casa Special" tags are an initial pick; adjust them in the menu.
- Review the reservation rules and the Privacy / Terms pages (have them checked legally).

## GitHub Pages preview

A static preview of the public site is published at https://raiden-56.github.io/coffee-casa/ from the `gh-pages` branch.
GitHub Pages can't run the server or database, so in the preview the menu, content and gallery come from a snapshot,
and bookings, the contact form and the admin portal are switched off with a note to call the café.

To refresh it after changing the menu or content: run the app locally (`npm run dev`), then `npm run build:pages`,
and push the contents of `client/dist-pages` to the `gh-pages` branch.
The full site, including the admin portal, needs a Node host with PostgreSQL (see Production above).
