import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import clsx from 'clsx';
import type { MenuCategory, SiteData } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { FadeIn, TextReveal } from '../components/Reveal';
import { SmartImage } from '../components/SmartImage';
import { DishPlaceholder } from '../components/Product';

type Entry = { slug: string; name: string; count: number; from: number | null; image: string | null };

/**
 * "Explore the menu": every real category with its real item count and starting price.
 * Desktop: an index list; hovering or focusing a row swaps the large preview photo.
 * Phones: a swipeable row of category cards.
 */
export function ExploreSection({ site, menu }: { site: SiteData; menu: MenuCategory[] }) {
  const c = site.content.explore;
  const reduced = useReducedMotion();

  const entries = useMemo<Entry[]>(
    () =>
      menu
        .filter((cat) => cat.items.length > 0)
        .map((cat) => {
          const prices = cat.items.map((i) => i.price).filter((p): p is number => p !== null);
          return {
            slug: cat.slug,
            name: cat.name,
            count: cat.items.length,
            from: prices.length ? Math.min(...prices) : null,
            // the category cover, else the first dish photo in it, else a typographic tile
            image: cat.imageUrl ?? cat.items.find((i) => i.imageUrl)?.imageUrl ?? null,
          };
        }),
    [menu],
  );
  const [active, setActive] = useState(0);
  if (!entries.length) return null;
  const current = entries[Math.min(active, entries.length - 1)];
  const half = Math.ceil(entries.length / 2);

  return (
    <section aria-labelledby="explore-title" className="grain relative overflow-hidden bg-roast py-20 text-cream sm:py-24">
      <div className="container-x flex flex-col justify-between gap-5 lg:flex-row lg:items-end lg:gap-16">
        <div>
          <FadeIn><p className="eyebrow">{c.eyebrow}</p></FadeIn>
          <TextReveal id="explore-title" text={c.heading} className="display-lg mt-4" />
        </div>
        <FadeIn delay={0.1} className="lg:max-w-sm lg:pb-1">
          <p className="text-[0.95rem] leading-relaxed text-cream/70">{c.intro}</p>
          <Link to="/menu" className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-caramel hover:text-cream">
            See the full menu <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeIn>
      </div>

      <div className="container-x mt-12 hidden gap-12 lg:grid lg:grid-cols-12">
        <div className="lg:col-span-5">
          {/* live preview of the hovered category (desktop) */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-espresso">
            <AnimatePresence initial={false}>
              <motion.div
                key={current.slug}
                className="absolute inset-0"
                initial={reduced ? false : { opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                {current.image ? (
                  <SmartImage src={current.image} alt="" sizes="(min-width: 1024px) 36vw, 0px" width={900} wrapperClassName="h-full" />
                ) : (
                  <DishPlaceholder name={current.name} />
                )}
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-espresso/85 to-transparent p-5 pt-16">
              <div>
                <p className="font-display text-2xl">{current.name}</p>
                <p className="mt-0.5 text-sm text-cream/70">
                  {current.count} {current.count === 1 ? 'item' : 'items'}
                  {current.from !== null && <> · from {formatPrice(current.from)}</>}
                </p>
              </div>
              <Link to={`/menu?category=${current.slug}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper text-espresso transition-transform hover:rotate-45" aria-label={`Open ${current.name}`}>
                <ArrowUpRight size={18} aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        {/* index list (desktop) */}
        <div className="grid grid-cols-2 gap-x-10 self-center lg:col-span-7">
          {[entries.slice(0, half), entries.slice(half)].map((col, ci) => (
            <ul key={ci} className="border-t border-cream/10">
              {col.map((e, i) => {
                const index = ci * half + i;
                const on = index === active;
                return (
                  <li key={e.slug} className="border-b border-cream/10">
                    <Link
                      to={`/menu?category=${e.slug}`}
                      onMouseEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      className="group flex items-baseline gap-4 py-3.5"
                    >
                      <span className="w-6 text-xs tabular-nums text-caramel/80">{String(index + 1).padStart(2, '0')}</span>
                      <span className={clsx('flex-1 font-display text-[1.4rem] leading-tight transition-all duration-300', on ? 'translate-x-1.5 text-caramel' : 'text-cream')}>{e.name}</span>
                      <span className="text-xs tabular-nums text-cream/50">
                        {e.from !== null ? `from ${formatPrice(e.from)}` : `${e.count} items`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>

      {/* swipeable cards (phones and tablets) */}
      <ul className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 sm:scroll-px-8 [scrollbar-width:none] sm:gap-4 sm:px-8 lg:hidden" data-lenis-prevent-touch>
        {entries.map((e) => (
          <li key={e.slug} className="w-[58%] shrink-0 snap-start sm:w-[34%]">
            <Link to={`/menu?category=${e.slug}`} className="block">
              <div className="aspect-[4/5] overflow-hidden rounded-[2px] bg-espresso">
                {e.image ? <SmartImage src={e.image} alt="" sizes="(min-width: 640px) 34vw, 58vw" width={600} wrapperClassName="h-full" /> : <DishPlaceholder name={e.name} />}
              </div>
              <p className="mt-3 font-display text-xl leading-tight">{e.name}</p>
              <p className="mt-0.5 text-xs text-cream/60">
                {e.count} {e.count === 1 ? 'item' : 'items'}
                {e.from !== null && <> · from {formatPrice(e.from)}</>}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
