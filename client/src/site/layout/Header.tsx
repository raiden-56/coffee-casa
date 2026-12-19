import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MapPin, Phone, X } from 'lucide-react';
import clsx from 'clsx';
import { Logo } from '../components/Logo';
import { Magnetic } from '../components/Magnetic';
import { useSite } from '../hooks/data';
import { formatPhone, fullAddress, telHref } from '@/lib/format';
import { useLenis } from './SmoothScroll';
import { PromoBar } from './PromoBar';

export const NAV = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'Our Story' },
  { to: '/menu', label: 'Menu' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reservations', label: 'Reservations' },
  { to: '/contact', label: 'Contact' },
];

export function Header() {
  const { data } = useSite();
  const { pathname } = useLocation();
  const lenis = useLenis();
  const reduced = useReducedMotion();
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      if (y <= 480) setHidden(false);
      else if (y > lastY.current + 4) setHidden(true);
      else if (y < lastY.current - 4) setHidden(false);
      if (Math.abs(y - lastY.current) > 4 || y <= 480) lastY.current = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Let sticky elements on inner pages sit just below the header when it is visible
  useEffect(() => {
    document.documentElement.style.setProperty('--header-offset', hidden && !open ? '0px' : 'var(--header-h)');
  }, [hidden, open]);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, lenis]);

  const b = data?.business;
  const light = !solid; // light text over dark heroes

  return (
    <>
      <a href="#main" className="sr-only z-[100] rounded bg-paper px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <motion.header
        className={clsx(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-500',
          solid ? 'bg-paper text-espresso shadow-[0_1px_0_var(--color-latte)]' : 'bg-transparent text-cream',
        )}
        animate={{ y: hidden && !open ? '-100%' : '0%' }}
        transition={{ duration: reduced ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        {!solid && <PromoBar />}
        <div className="container-x flex h-[4.75rem] items-center justify-between gap-6 lg:h-[5.5rem]">
          <Logo light={light} />

          <nav aria-label="Main" className="hidden xl:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      clsx(
                        'relative block px-3.5 py-2 text-[0.92rem] font-medium transition-colors',
                        isActive ? (light ? 'text-cream' : 'text-espresso') : light ? 'text-cream/70 hover:text-cream' : 'text-ink-soft hover:text-espresso',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {item.label}
                        {isActive && (
                          <motion.span
                            layoutId="nav-indicator"
                            className="absolute inset-x-3.5 -bottom-0.5 h-px bg-caramel"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {b?.mapsUrl && (
              <a
                href={b.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={clsx('hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors lg:inline-flex', light ? 'hover:bg-cream/10' : 'hover:bg-latte/60')}
                title={b ? fullAddress(b) : undefined}
              >
                <MapPin size={16} className="text-caramel" aria-hidden />
                <span className="hidden 2xl:inline">Location</span>
                <span className="sr-only 2xl:hidden">Location on Google Maps</span>
              </a>
            )}
            {b?.phone && (
              <a
                href={telHref(b.phone)}
                className={clsx('hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors md:inline-flex', light ? 'hover:bg-cream/10' : 'hover:bg-latte/60')}
              >
                <Phone size={16} className="text-caramel" aria-hidden />
                <span className="hidden 2xl:inline">{formatPhone(b.phone)}</span>
                <span className="sr-only 2xl:hidden">Call {formatPhone(b.phone)}</span>
              </a>
            )}
            <Magnetic className="hidden sm:inline-block">
              <Link to="/reservations" className="btn btn-primary min-h-11 px-5 text-sm">
                Book a Table
              </Link>
            </Magnetic>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className={clsx('grid h-11 w-11 place-items-center rounded-full xl:hidden', light ? 'ring-1 ring-cream/30' : 'ring-1 ring-espresso/20')}
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-nav"
            >
              <span className="flex w-5 flex-col gap-[5px]" aria-hidden>
                <span className="h-px w-full bg-current" />
                <span className="h-px w-3/4 self-end bg-current" />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && <MobileNav onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

function MobileNav({ onClose }: { onClose: () => void }) {
  const { data } = useSite();
  const b = data?.business;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);

  return (
    <motion.div
      id="mobile-nav"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      className="grain fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-espresso text-cream"
      initial={{ clipPath: 'circle(0% at calc(100% - 2.5rem) 2.4rem)' }}
      animate={{ clipPath: 'circle(150% at calc(100% - 2.5rem) 2.4rem)' }}
      exit={{ clipPath: 'circle(0% at calc(100% - 2.5rem) 2.4rem)' }}
      transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="container-x flex h-[4.75rem] shrink-0 items-center justify-between">
        <Logo onClick={onClose} />
        <button ref={closeRef} onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-cream/30" aria-label="Close menu">
          <X size={20} />
        </button>
      </div>
      <nav aria-label="Mobile" className="container-x flex-1 pt-8">
        <ul>
          {NAV.map((item, i) => (
            <motion.li
              key={item.to}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="border-b border-cream/10"
            >
              <NavLink
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  clsx('flex items-baseline justify-between py-4 font-display text-[2.6rem] leading-none sm:text-6xl', isActive ? 'text-caramel' : 'text-cream')
                }
              >
                {item.label}
                <span className="font-sans text-xs text-cream/40">0{i + 1}</span>
              </NavLink>
            </motion.li>
          ))}
        </ul>
      </nav>
      <motion.div
        className="container-x grid gap-6 py-10 text-sm text-cream/70 sm:grid-cols-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        {b && (
          <>
            <a href={b.mapsUrl || '#'} target="_blank" rel="noopener noreferrer" className="flex gap-3">
              <MapPin size={18} className="mt-0.5 shrink-0 text-caramel" /> {fullAddress(b)}
            </a>
            <a href={telHref(b.phone)} className="flex items-center gap-3">
              <Phone size={18} className="text-caramel" /> {formatPhone(b.phone)}
            </a>
          </>
        )}
        <Link to="/reservations" onClick={onClose} className="btn btn-primary sm:col-span-2">
          Book a Table
        </Link>
      </motion.div>
    </motion.div>
  );
}
