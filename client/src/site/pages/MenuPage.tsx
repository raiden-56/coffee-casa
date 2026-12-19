import { useCallback, useDeferredValue, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import clsx from 'clsx';
import type { Dietary, MenuCategory } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { useMenu } from '../hooks/data';
import { Seo } from '../components/Seo';
import { PageHeader } from '../components/PageHeader';
import { PageState } from '../components/PageState';
import { DietaryMark } from '../components/DietaryMark';
import { SmartImage } from '../components/SmartImage';
import { FadeIn } from '../components/Reveal';
import { ProductCard, ProductModal, flattenMenu, type ItemWithCategory } from '../components/Product';
import { useLenis } from '../layout/SmoothScroll';
import { useMediaQuery } from '../hooks/useMedia';

const DIETS: { key: 'all' | Dietary; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'VEG', label: 'Veg' },
  { key: 'NON_VEG', label: 'Non-veg' },
  { key: 'EGG', label: 'Egg' },
];

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

export default function MenuPage() {
  const menu = useMenu();
  const [params, setParams] = useSearchParams();
  const lenis = useLenis();
  const reduced = useReducedMotion();
  const q = params.get('q') ?? '';
  const deferredQ = useDeferredValue(q);
  const cat = params.get('category') ?? 'all';
  const diet = (params.get('diet') ?? 'all') as 'all' | Dietary;
  const itemSlug = params.get('item');

  const update = useCallback(
    (patch: Record<string, string | null>, opts: { scroll?: boolean } = {}) => {
      const next = new URLSearchParams(params);
      for (const [k, v] of Object.entries(patch)) (v === null || v === '' || v === 'all' ? next.delete(k) : next.set(k, v));
      setParams(next, { replace: true, preventScrollReset: true });
      if (opts.scroll) {
        const el = document.getElementById('menu-list');
        if (el) lenis ? lenis.scrollTo(el, { offset: -160 }) : el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      }
    },
    [params, setParams, lenis, reduced],
  );

  const all = useMemo(() => (menu.data ? flattenMenu(menu.data) : []), [menu.data]);

  const filtered = useMemo(() => {
    if (!menu.data) return [] as (Omit<MenuCategory, 'items'> & { items: ItemWithCategory[] })[];
    const needle = norm(deferredQ.trim());
    return menu.data
      .filter((c) => cat === 'all' || c.slug === cat)
      .map((c) => ({
        ...c,
        items: all.filter(
          (i) =>
            i.categorySlug === c.slug &&
            (diet === 'all' || i.dietary === diet) &&
            (!needle || norm(`${i.name} ${i.description ?? ''} ${i.tags.join(' ')} ${c.name}`).includes(needle)),
        ),
      }))
      .filter((c) => c.items.length > 0);
  }, [menu.data, all, cat, diet, deferredQ]);

  const total = filtered.reduce((n, c) => n + c.items.length, 0);
  const featured = all.filter((i) => i.featured);
  const newArrivals = all.filter((i) => i.isNew);
  const browsing = !q && cat === 'all' && diet === 'all';
  const open = itemSlug ? (all.find((i) => i.slug === itemSlug) ?? null) : null;
  const openItem = (i: ItemWithCategory) => update({ item: i.slug });
  const closeItem = useCallback(() => update({ item: null }), [update]);

  const wide = useMediaQuery('(min-width: 40rem)');

  if (!menu.data) return <PageState query={menu} />;

  return (
    <>
      <Seo
        title={open ? open.name : 'Menu'}
        description={
          open?.description ??
          `Explore Coffee Casa’s menu: ${menu.data.map((c) => c.name.toLowerCase()).slice(0, 8).join(', ')} and more — with veg, non-veg and egg options in Kalyananagar, Bangalore.`
        }
        image={open?.imageUrl ?? undefined}
      />
      <PageHeader eyebrow="Our menu" title="Something for every mood." intro={`${all.length} coffees, coolers, plates and desserts — with veg, non-veg and egg options across the menu.`} />

      {/* Sticky filter bar */}
      <div className="sticky z-30 border-b border-latte bg-paper/95 shadow-[0_8px_24px_-20px_rgba(43,24,18,0.5)] transition-[top] duration-500" style={{ top: 'var(--header-offset)' }}>
        <div className="container-x flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:gap-6">
          <div className="flex items-center gap-3">
            <label className="relative block min-w-0 flex-1 lg:w-72 lg:flex-none">
              <span className="sr-only">Search the menu</span>
              <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft sm:left-4" aria-hidden />
              <input
                type="search"
                value={q}
                onChange={(e) => update({ q: e.target.value })}
                placeholder={wide ? 'Search latte, pizza, paneer…' : 'Search menu'}
                className={clsx('h-11 w-full rounded-full border border-latte bg-cream/60 pl-10 text-[0.95rem] outline-none placeholder:text-ink-soft/60 focus:border-caramel focus:bg-paper focus:ring-4 focus:ring-caramel/15 sm:pl-11', q ? 'pr-10' : 'pr-3')}
              />
              {q && (
                <button type="button" onClick={() => update({ q: null })} className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-ink-soft hover:bg-latte" aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </label>
            <div role="radiogroup" aria-label="Dietary preference" className="flex shrink-0 rounded-full bg-cream p-1 ring-1 ring-latte">
              {DIETS.map((d) => (
                <button
                  key={d.key}
                  role="radio"
                  aria-checked={diet === d.key}
                  onClick={() => update({ diet: d.key })}
                  className={clsx('relative flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm sm:px-3 font-semibold transition-colors', diet === d.key ? 'text-paper' : 'text-ink-soft hover:text-espresso')}
                >
                  {diet === d.key && <motion.span layoutId="diet-pill" className="absolute inset-0 rounded-full bg-espresso" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative flex items-center gap-1.5">
                    {d.key !== 'all' && <DietaryMark type={d.key} className={diet === d.key ? 'rounded-[3px] bg-paper p-px' : ''} />}
                    <span className={clsx(d.key !== 'all' && 'max-sm:sr-only')}>{d.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <nav aria-label="Menu categories" className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:flex-1" data-lenis-prevent-touch>
            <LayoutGroup id="cats">
              <ul className="flex w-max gap-1.5">
                {[{ slug: 'all', name: 'All' }, ...menu.data].map((c) => (
                  <li key={c.slug}>
                    <button
                      onClick={() => update({ category: c.slug }, { scroll: window.scrollY > 600 })}
                      aria-pressed={cat === c.slug}
                      className={clsx('relative h-9 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors', cat === c.slug ? 'text-paper' : 'text-ink-soft hover:text-espresso')}
                    >
                      {cat === c.slug && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-caramel" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                      <span className="relative">{c.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </LayoutGroup>
          </nav>
        </div>
      </div>

      {browsing && featured.length > 0 && (
        <section aria-labelledby="featured-title" className="bg-paper pt-16 pb-4 sm:pt-24">
          <div className="container-x">
            <div className="flex items-end justify-between gap-4">
              <h2 id="featured-title" className="display-md">Featured</h2>
              <p className="hidden text-sm text-ink-soft sm:block">Tap a dish for details</p>
            </div>
            <div className="-mx-5 mt-8 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:px-0" data-lenis-prevent-touch>
              <div className="grid w-max auto-cols-[15rem] grid-flow-col gap-5 sm:w-auto sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                {featured.map((i, n) => (
                  <ProductCard key={i.id} item={i} index={n} onOpen={openItem} sizes="(min-width: 1280px) 18vw, (min-width: 1024px) 23vw, (min-width: 640px) 45vw, 15rem" />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {browsing && newArrivals.length > 0 && (
        <section aria-labelledby="new-title" className="bg-paper pt-12">
          <div className="container-x">
            <h2 id="new-title" className="display-md">New arrivals</h2>
            <div className="mt-8 grid grid-cols-2 gap-5 lg:grid-cols-4">
              {newArrivals.map((i, n) => (
                <ProductCard key={i.id} item={i} index={n} onOpen={openItem} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="menu-list" aria-label="Full menu" className="bg-paper py-16 sm:py-24">
        <div className="container-x">
          <p className="text-sm text-ink-soft" aria-live="polite">
            {browsing ? 'The full menu' : `${total} ${total === 1 ? 'item' : 'items'} found`}
          </p>

          {filtered.length === 0 ? (
            <div className="py-24 text-center">
              <p className="display-md">Nothing matches that — yet.</p>
              <p className="lede mt-4">Try a different search or clear the filters.</p>
              <button className="btn btn-dark mt-8" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</button>
            </div>
          ) : (
            <div className="mt-8 space-y-20 sm:space-y-28">
              <AnimatePresence mode="popLayout" initial={false}>
                {filtered.map((c) => (
                  <motion.section
                    key={c.slug}
                    layout={!reduced}
                    initial={reduced ? false : { opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    aria-labelledby={`cat-${c.slug}`}
                    className="grid gap-8 lg:grid-cols-12 lg:gap-12"
                  >
                    <div className="lg:col-span-4">
                      <div className="lg:sticky" style={{ top: 'calc(var(--header-offset) + 7rem)' }}>
                        {c.imageUrl && (
                          <div className="mb-6 hidden aspect-[4/3] overflow-hidden rounded-[2px] lg:block">
                            <SmartImage src={c.imageUrl} alt="" sizes="30vw" width={800} wrapperClassName="h-full" />
                          </div>
                        )}
                        <h2 id={`cat-${c.slug}`} className="font-display text-5xl leading-none sm:text-6xl">{c.name}</h2>
                        <p className="mt-3 text-sm text-ink-soft">{c.items.length} {c.items.length === 1 ? 'item' : 'items'}</p>
                        {c.description && <p className="mt-3 text-ink-soft">{c.description}</p>}
                      </div>
                    </div>
                    <ul className="grid gap-x-10 sm:grid-cols-2 lg:col-span-8">
                      {c.items.map((i) => (
                        <MenuRow key={i.id} item={i} onOpen={openItem} />
                      ))}
                    </ul>
                  </motion.section>
                ))}
              </AnimatePresence>
            </div>
          )}

          <FadeIn className="mt-24 border-t border-latte pt-8 text-sm text-ink-soft">
            <p className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <DietaryMark type="VEG" withLabel /> <DietaryMark type="NON_VEG" withLabel /> <DietaryMark type="EGG" withLabel />
              <span>Prices in Indian Rupees. Menu and availability may change — please ask our team about ingredients and allergens.</span>
            </p>
          </FadeIn>
        </div>
      </section>

      <ProductModal item={open} onClose={closeItem} />
    </>
  );
}

function MenuRow({ item, onOpen }: { item: ItemWithCategory; onOpen: (i: ItemWithCategory) => void }) {
  return (
    <li className="border-b border-latte">
      <button type="button" onClick={() => onOpen(item)} className="group flex w-full gap-4 py-5 text-left" aria-haspopup="dialog">
        {item.imageUrl && (
          <span className="block h-16 w-16 shrink-0 overflow-hidden rounded-[2px]">
            <SmartImage src={item.imageUrl} alt="" sizes="64px" width={160} wrapperClassName="h-full" className="transition-transform duration-700 group-hover:scale-110" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-3">
            <DietaryMark type={item.dietary} className="translate-y-[2px]" />
            <span className={clsx('font-display text-[1.45rem] leading-tight transition-colors group-hover:text-caramel', !item.available && 'text-ink-soft line-through decoration-1')}>{item.name}</span>
            <span aria-hidden className="mb-1.5 min-w-4 flex-1 border-b border-dotted border-ink-soft/35" />
            <span className="shrink-0 font-semibold tabular-nums">{formatPrice(item.price)}</span>
          </span>
          {(item.description || item.tags.length > 0 || !item.available || item.isNew) && (
            <span className="mt-1.5 flex flex-wrap items-center gap-2 pl-[1.4rem] text-sm text-ink-soft">
              {item.description && <span>{item.description}</span>}
              {item.tags.map((t) => (
                <span key={t} className="rounded-full bg-caramel/12 px-2 py-0.5 text-xs font-semibold text-caramel-deep">{t}</span>
              ))}
              {item.isNew && <span className="rounded-full bg-olive/15 px-2 py-0.5 text-xs font-semibold text-olive">New</span>}
              {!item.available && <span className="text-xs font-semibold text-nonveg">Currently unavailable</span>}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
