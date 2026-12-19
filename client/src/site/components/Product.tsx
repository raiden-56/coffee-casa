import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import clsx from 'clsx';
import type { MenuItem } from '@/lib/types';
import { DIETARY_LABEL, formatPrice } from '@/lib/format';
import { DietaryMark } from './DietaryMark';
import { SmartImage } from './SmartImage';
import { useLenis } from '../layout/SmoothScroll';

export type ItemWithCategory = MenuItem & { categoryName: string; categorySlug: string; categoryImage: string | null };

/** Typographic tile used when a dish has no photograph yet (no stand-in photos of the wrong dish). */
export function DishPlaceholder({ name, className }: { name: string; className?: string }) {
  return (
    <div className={clsx('relative grid h-full w-full place-items-center overflow-hidden bg-latte/70', className)}>
      <svg aria-hidden viewBox="0 0 100 100" className="absolute -right-6 -bottom-6 h-40 w-40 text-caramel/15">
        <ellipse cx="50" cy="50" rx="30" ry="42" fill="currentColor" />
        <path d="M50 10 C 40 35, 60 65, 50 92" stroke="var(--color-latte)" strokeWidth="5" fill="none" />
      </svg>
      <span className="relative px-6 text-center font-display text-3xl leading-tight text-espresso/70 italic">{name}</span>
    </div>
  );
}

export function ProductCard({ item, onOpen, index = 0, sizes = '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw' }: { item: ItemWithCategory; onOpen: (i: ItemWithCategory) => void; index?: number; sizes?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.article
      layout={!reduced}
      initial={reduced ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: Math.min(index, 8) * 0.04 }}
      className="group relative"
    >
      <button type="button" onClick={() => onOpen(item)} className="block w-full text-left" aria-haspopup="dialog">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-latte">
          {item.imageUrl ? (
            <SmartImage src={item.imageUrl} alt={item.name} sizes={sizes} width={800} wrapperClassName="h-full" className="transition-transform duration-[1.2s] group-hover:scale-[1.07]" />
          ) : (
            <DishPlaceholder name={item.name} />
          )}
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-espresso/50 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          <span className="absolute right-4 bottom-4 hidden h-11 w-11 translate-y-3 sm:grid place-items-center rounded-full bg-paper text-espresso opacity-0 transition-all duration-500 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100">
            <ArrowUpRight size={18} aria-hidden />
          </span>
          {!item.available && <span className="absolute top-3 left-3 rounded-full bg-espresso/85 px-3 py-1 text-xs font-semibold text-cream">Currently unavailable</span>}
          {item.isNew && item.available && <span className="absolute top-3 left-3 rounded-full bg-olive px-3 py-1 text-xs font-semibold text-paper">New</span>}
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:mt-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div>
            <p className="text-xs font-semibold text-caramel">{item.categoryName}</p>
            <h3 className="mt-1 font-display text-xl leading-tight sm:text-2xl">{item.name}</h3>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end sm:pt-1">
            {item.price !== null && <span className="text-base font-semibold tabular-nums">{formatPrice(item.price)}</span>}
            <DietaryMark type={item.dietary} />
          </div>
        </div>
      </button>
    </motion.article>
  );
}

export function ProductModal({ item, onClose }: { item: ItemWithCategory | null; onClose: () => void }) {
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!item) return;
    lastFocus.current = document.activeElement as HTMLElement;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    const t = setTimeout(() => closeRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      lenis?.start();
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      lastFocus.current?.focus?.();
    };
  }, [item, lenis, onClose]);

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-espresso/70" onClick={onClose} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-title"
            data-lenis-prevent
            className="relative grid max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-t-2xl bg-paper sm:grid-cols-2 sm:rounded-sm"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="relative aspect-[4/3] sm:aspect-auto sm:min-h-[30rem]">
              {item.imageUrl ? (
                <SmartImage src={item.imageUrl} alt={item.name} sizes="(min-width: 640px) 448px, 100vw" width={1000} wrapperClassName="absolute inset-0" />
              ) : (
                <DishPlaceholder name={item.name} className="absolute inset-0" />
              )}
            </div>
            <div className="flex flex-col p-7 sm:p-10">
              <button ref={closeRef} onClick={onClose} className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-paper/90 text-espresso ring-1 ring-latte hover:bg-latte" aria-label="Close">
                <X size={18} />
              </button>
              <p className="text-sm font-semibold text-caramel">{item.categoryName}</p>
              <h2 id="product-title" className="mt-2 pr-10 font-display text-4xl leading-[1.05] sm:text-5xl">{item.name}</h2>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {item.price !== null && <span className="text-2xl font-semibold tabular-nums">{formatPrice(item.price)}</span>}
                <span className="rounded-full bg-cream px-3 py-1"><DietaryMark type={item.dietary} withLabel /></span>
                {item.tags.map((t) => (
                  <span key={t} className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-ink-soft">{t}</span>
                ))}
              </div>
              {item.description ? (
                <p className="lede mt-6">{item.description}</p>
              ) : (
                <p className="mt-6 text-ink-soft">Ask our team for today’s preparation details.</p>
              )}
              <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-latte pt-6 text-sm">
                <div>
                  <dt className="text-ink-soft">Availability</dt>
                  <dd className={clsx('mt-1 font-semibold', item.available ? 'text-veg' : 'text-nonveg')}>{item.available ? 'Available today' : 'Currently unavailable'}</dd>
                </div>
                <div>
                  <dt className="text-ink-soft">Dietary</dt>
                  <dd className="mt-1 font-semibold">{DIETARY_LABEL[item.dietary]}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-3 pt-8">
                <Link to="/reservations" className="btn btn-dark" onClick={onClose}>Book a Table</Link>
                <Link to={`/menu?category=${item.categorySlug}`} className="btn btn-ghost-dark" onClick={onClose}>More {item.categoryName}</Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function flattenMenu(cats: { name: string; slug: string; imageUrl: string | null; items: MenuItem[] }[]): ItemWithCategory[] {
  return cats.flatMap((c) => c.items.map((i) => ({ ...i, categoryName: c.name, categorySlug: c.slug, categoryImage: c.imageUrl })));
}
