import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import clsx from 'clsx';
import { useGallery } from '../hooks/data';
import { Seo } from '../components/Seo';
import { PageHeader } from '../components/PageHeader';
import { PageState } from '../components/PageState';
import { SmartImage } from '../components/SmartImage';
import { Lightbox } from '../components/Lightbox';

const LABELS: Record<string, string> = { coffee: 'Coffee', food: 'Food', interior: 'Interior', people: 'People', ambience: 'Ambience', cafe: 'Café' };
const label = (c: string) => LABELS[c] ?? c.charAt(0).toUpperCase() + c.slice(1);

export default function GalleryPage() {
  const gallery = useGallery();
  const [params, setParams] = useSearchParams();
  const reduced = useReducedMotion();
  const cat = params.get('category') ?? 'all';
  const photo = params.get('photo');

  const cats = useMemo(() => [...new Set((gallery.data ?? []).map((g) => g.category))], [gallery.data]);
  const shown = useMemo(() => (gallery.data ?? []).filter((g) => cat === 'all' || g.category === cat), [gallery.data, cat]);
  const index = photo ? shown.findIndex((g) => g.id === photo) : -1;

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v === null || v === 'all' ? next.delete(k) : next.set(k, v));
    setParams(next, { replace: true, preventScrollReset: true });
  };

  if (!gallery.data) return <PageState query={gallery} />;
  return (
    <>
      <Seo title="Gallery" description="Coffee, food and moments from Coffee Casa in Kalyananagar, Bangalore." image={gallery.data[0]?.url} />
      <PageHeader eyebrow="Gallery" title="Moments at the Casa." intro="Coffee, food and the little moments in between." />
      <section aria-label="Photo gallery" className="bg-paper py-14 sm:py-20">
        <div className="container-x">
          {cats.length > 1 && (
            <div role="tablist" aria-label="Filter photos" className="-mx-5 mb-10 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
              {['all', ...cats].map((c) => (
                <button
                  key={c}
                  role="tab"
                  aria-selected={cat === c}
                  onClick={() => set({ category: c, photo: null })}
                  className={clsx('relative shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors', cat === c ? 'text-paper' : 'text-ink-soft ring-1 ring-latte hover:text-espresso')}
                >
                  {cat === c && <motion.span layoutId="gal-chip" className="absolute inset-0 rounded-full bg-espresso" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className="relative">{c === 'all' ? 'All' : label(c)}</span>
                </button>
              ))}
            </div>
          )}

          {shown.length === 0 ? (
            <p className="py-24 text-center text-ink-soft">No photos here yet.</p>
          ) : (
            <motion.ul layout={!reduced} className="columns-1 gap-5 xs:columns-2 lg:columns-3 [&>li]:mb-5">
              <AnimatePresence mode="popLayout">
                {shown.map((g, i) => (
                  <motion.li
                    key={g.id}
                    layout={!reduced}
                    initial={reduced ? false : { opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 9) * 0.04 }}
                    className="break-inside-avoid"
                  >
                    <button onClick={() => set({ photo: g.id })} className="group relative block w-full overflow-hidden rounded-[2px]" aria-label={`Open photo: ${g.title}`}>
                      <span className="block" style={{ aspectRatio: g.width && g.height ? `${g.width} / ${g.height}` : '4 / 3' }}>
                        <SmartImage src={g.url} alt={g.alt} sizes="(min-width: 1024px) 31vw, (min-width: 416px) 48vw, 100vw" width={900} wrapperClassName="h-full" className="transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.06]" />
                      </span>
                      <span className="absolute inset-0 flex items-end bg-gradient-to-t from-espresso/75 via-espresso/0 to-transparent p-5 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                        <span className="text-left text-cream">
                          <span className="block text-xs font-semibold text-caramel">{label(g.category)}</span>
                          <span className="font-display text-2xl">{g.title}</span>
                        </span>
                      </span>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      </section>
      <Lightbox images={shown} index={index >= 0 ? index : null} onChange={(i) => set({ photo: shown[i].id })} onClose={() => set({ photo: null })} />
    </>
  );
}
