import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useSite } from '../hooks/data';
import { formatPhone, formatTime, fullAddress, telHref, WEEKDAYS } from '@/lib/format';
import { NAV } from './Header';
import { asset } from '@/lib/preview';

const SOCIAL_LABELS: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  zomato: 'Zomato',
  swiggy: 'Swiggy',
  googleReviews: 'Google Reviews',
};

export function Footer() {
  const { data } = useSite();
  const b = data?.business;
  const socials = data ? Object.entries(data.social).filter(([, v]) => v) : [];
  const year = new Date().getFullYear();

  return (
    <footer className="grain relative overflow-hidden bg-espresso pb-24 text-cream md:pb-0">
      <div className="container-x relative">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-cream/10 py-10 sm:py-12 lg:flex-row lg:items-center">
          <p className="display-md max-w-3xl">
            Pull up a chair.{' '}
            <em className="text-caramel">The coffee’s on.</em>
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/reservations" className="btn btn-primary">Book a Table</Link>
            <Link to="/menu" className="btn btn-ghost-light">View Menu</Link>
          </div>
        </div>

        <div className="grid gap-8 py-10 sm:grid-cols-2 sm:gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3" aria-label="Coffee Casa — home">
              <img src={asset('/logo-160.png')} alt="" width={48} height={50} loading="lazy" className="h-12 w-12" />
              <span className="font-display text-2xl">
                Coffee <em className="text-caramel">Casa</em>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/65">{data?.content.footer.blurb ?? b?.tagline}</p>
          </div>

          <nav aria-label="Footer" className="lg:col-span-2">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-cream/45">Explore</h2>
            <ul className="mt-4 space-y-2 text-sm">
              {NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="link-underline text-cream/80 hover:text-cream">{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-cream/45">On the menu</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm lg:grid-cols-1 xl:grid-cols-2">
              {data?.categories.slice(0, 10).map((c) => (
                <li key={c.slug}>
                  <Link to={`/menu?category=${c.slug}`} className="link-underline text-cream/80 hover:text-cream">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-cream/45">Visit</h2>
            {b && (
              <address className="mt-4 space-y-2 text-sm leading-relaxed not-italic text-cream/80">
                <a href={b.mapsUrl} target="_blank" rel="noopener noreferrer" className="block hover:text-cream">{fullAddress(b)}</a>
                <a href={telHref(b.phone)} className="block hover:text-cream">{formatPhone(b.phone)}</a>
                {b.email && <a href={`mailto:${b.email}`} className="block hover:text-cream">{b.email}</a>}
              </address>
            )}
            {data?.hours.published && (
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-cream/65">
                {data.hours.days.map((d, i) => (
                  <div key={i} className="contents">
                    <dt>{WEEKDAYS[i].slice(0, 3)}</dt>
                    <dd>{d.closed || !d.open || !d.close ? 'Closed' : `${formatTime(d.open)} – ${formatTime(d.close)}`}</dd>
                  </div>
                ))}
              </dl>
            )}
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {socials.map(([k, url]) => (
                  <li key={k}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-cream/80 hover:text-caramel">
                      {SOCIAL_LABELS[k] ?? k} <ArrowUpRight size={14} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-cream/10 py-6 text-xs text-cream/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Coffee Casa · Kalyananagar, Bangalore</p>
          <ul className="flex gap-6">
            <li><Link to="/privacy" className="hover:text-cream">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-cream">Terms &amp; Conditions</Link></li>
          </ul>
        </div>
      </div>
      <p aria-hidden className="pointer-events-none -mb-[0.18em] select-none whitespace-nowrap text-center font-display text-[9vw] leading-[0.8] text-cream/[0.045]">
        Coffee Casa
      </p>
    </footer>
  );
}
