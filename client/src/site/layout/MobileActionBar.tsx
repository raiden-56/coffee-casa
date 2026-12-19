import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, MessageCircle, Phone } from 'lucide-react';
import { useSite } from '../hooks/data';
import { telHref, waHref } from '@/lib/format';

/** Thumb-reach contact bar on phones, shown after the first screen. */
export function MobileActionBar() {
  const { data } = useSite();
  const { pathname } = useLocation();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  if (!data) return null;
  const b = data.business;
  const onBooking = pathname.startsWith('/reservations');

  return (
    <AnimatePresence>
      {show && (
        <motion.nav
          aria-label="Quick contact"
          initial={{ y: '120%' }}
          animate={{ y: 0 }}
          exit={{ y: '120%' }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex gap-2 rounded-full bg-espresso p-1.5 text-cream shadow-[0_18px_40px_-12px_rgba(43,24,18,0.55)] md:hidden"
        >
          <a href={telHref(b.phone)} className="flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold">
            <Phone size={16} className="text-caramel" aria-hidden /> Call
          </a>
          {b.whatsapp && (
            <a href={waHref(b.whatsapp, 'Hi Coffee Casa!')} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold">
              <MessageCircle size={16} className="text-caramel" aria-hidden /> WhatsApp
            </a>
          )}
          {!onBooking && data.reservations.enabled && (
            <Link to="/reservations" className="flex flex-[1.3] items-center justify-center gap-2 rounded-full bg-caramel py-3 text-sm font-semibold text-paper">
              <CalendarDays size={16} aria-hidden /> Book a Table
            </Link>
          )}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
