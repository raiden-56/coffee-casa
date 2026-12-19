export const formatPrice = (p: number | null | undefined) =>
  p === null || p === undefined ? '' : `₹${p.toLocaleString('en-IN')}`;

/** +919108700449 → +91 91087 00449 */
export function formatPhone(p: string) {
  const d = p.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  return p;
}
export const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`;
export const waHref = (p: string, text?: string) =>
  `https://wa.me/${p.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}
export function formatDate(date: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', opts);
}
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const DIETARY_LABEL = { VEG: 'Veg', NON_VEG: 'Non-veg', EGG: 'Egg' } as const;
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function fullAddress(b: { streetAddress: string; locality: string; region: string; postalCode: string }) {
  return `${b.streetAddress}, ${b.locality}, ${b.region} – ${b.postalCode}`;
}

/** Responsive Unsplash/Cloudinary srcset; local uploads are served as-is. */
export function imgSrc(url: string, width: number) {
  if (url.includes('images.unsplash.com')) return url.replace(/([?&])w=\d+/, `$1w=${width}`);
  if (url.includes('res.cloudinary.com')) return url.replace('/upload/', `/upload/c_limit,w_${width},f_auto,q_auto/`);
  return url;
}
export function srcSet(url: string, widths = [480, 800, 1200, 1600]) {
  if (!url.includes('images.unsplash.com') && !url.includes('res.cloudinary.com')) return undefined;
  return widths.map((w) => `${imgSrc(url, w)} ${w}w`).join(', ');
}
