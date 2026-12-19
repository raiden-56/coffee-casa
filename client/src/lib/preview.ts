/**
 * Static preview build (GitHub Pages): there is no server, so public data comes from a snapshot
 * saved at build time and anything that needs the server (bookings, messages, admin) is turned off.
 * Built with `npm run build:pages`.
 */
export const PREVIEW = import.meta.env.VITE_PREVIEW === '1';

/** Path to a file in `public/`, respecting the base path the site is served from. */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '');

/** Public GET endpoints included in the preview snapshot. */
export const SNAPSHOT = ['/site', '/menu', '/gallery'] as const;

export const PREVIEW_MESSAGE =
  'This is a preview of the new website, so online bookings and messages are switched off. Please call or WhatsApp the café.';
