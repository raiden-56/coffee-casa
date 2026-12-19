import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Magnetic } from '../components/Magnetic';
import { SmartImage } from '../components/SmartImage';
import { DietaryMark } from '../components/DietaryMark';
import { hasWebGL } from '../hooks/useMedia';
import { useMenu } from '../hooks/data';
import { formatPrice } from '@/lib/format';
import type { SiteData } from '@/lib/types';
import { asset } from '@/lib/preview';

const HeroScene = lazy(() => import('../three/HeroScene'));
const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Homepage banner: an editorial split. Copy and live menu facts on the left; on the right the
 * 3D cup sits in an arched "doorway" frame with a rotating tagline seal and a signature pick
 * from the real menu. A ticker of the real menu categories runs along the bottom.
 */
export function Hero({ site }: { site: SiteData }) {
  const h = site.content.hero;
  const reduced = useReducedMotion();
  const menu = useMenu();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const { scrollY } = useScroll();
  const copyY = useTransform(scrollY, [0, 800], [0, reduced ? 0 : -80]);
  const archY = useTransform(scrollY, [0, 800], [0, reduced ? 0 : 60]);

  useEffect(() => setWebgl(hasWebGL()), []);

  // Facts and the signature pick come from the live menu, never hardcoded
  const facts = useMemo(() => {
    const cats = menu.data ?? [];
    const items = cats.flatMap((c) => c.items.map((i) => ({ ...i, category: c.name })));
    const pick = items.find((i) => i.featured && i.available && i.price !== null) ?? null;
    return { items: items.length, categories: cats.length, pick };
  }, [menu.data]);

  const rise = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, ease: EASE, delay },
  });
  const line = (delay: number) => ({
    initial: reduced ? false : { y: '105%' },
    animate: { y: '0%' },
    transition: { duration: 1.2, ease: EASE, delay },
  });

  return (
    <section aria-labelledby="hero-title" className="grain relative isolate flex h-svh min-h-[36rem] max-h-[64rem] flex-col overflow-hidden bg-espresso text-cream">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[34rem] w-[34rem] rounded-full bg-roast blur-[120px]" />
      </div>

      <div className="container-x grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-6 pt-[calc(var(--header-h)+1.25rem)] pb-5 lg:grid-cols-12 lg:grid-rows-1 lg:items-center lg:gap-10 lg:pt-[var(--header-h)] lg:pb-6">
        {/* Copy */}
        <motion.div style={{ y: copyY }} className="lg:col-span-6">
          <motion.p className="eyebrow" {...rise(0.15)}>{h.eyebrow}</motion.p>
          <h1 id="hero-title" className="hero-title mt-4 lg:mt-6">
            <span className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block" {...line(0.25)}>{h.headline}</motion.span>
            </span>
            <span className="block overflow-hidden pb-[0.1em]">
              <motion.em className="block text-caramel" {...line(0.4)}>{h.headlineAccent}</motion.em>
            </span>
          </h1>
          <motion.p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-cream/70 lg:mt-6 lg:text-base" {...rise(0.65)}>
            {h.description}
          </motion.p>
          <motion.div className="mt-5 flex flex-wrap gap-2.5 sm:gap-3 lg:mt-8" {...rise(0.8)}>
            <Magnetic>
              <Link to={h.primaryCta.href} className="btn btn-primary max-sm:min-h-11 max-sm:px-4 max-sm:text-sm">{h.primaryCta.label}</Link>
            </Magnetic>
            <Magnetic>
              <Link to={h.secondaryCta.href} className="btn btn-ghost-light max-sm:min-h-11 max-sm:px-4 max-sm:text-sm">{h.secondaryCta.label}</Link>
            </Magnetic>
          </motion.div>

          {facts.items > 0 && (
            <motion.dl className="mt-10 hidden max-w-lg grid-cols-3 border-t border-cream/10 pt-5 lg:grid" {...rise(1)}>
              <div>
                <dt className="text-xs text-cream/50">On the menu</dt>
                <dd className="mt-1 font-display text-3xl">{facts.items}</dd>
              </div>
              <div className="border-l border-cream/10 pl-5">
                <dt className="text-xs text-cream/50">Categories</dt>
                <dd className="mt-1 font-display text-3xl">{facts.categories}</dd>
              </div>
              <div className="border-l border-cream/10 pl-5">
                <dt className="text-xs text-cream/50">Options for</dt>
                <dd className="mt-3 flex items-center gap-2">
                  <DietaryMark type="VEG" /> <DietaryMark type="NON_VEG" /> <DietaryMark type="EGG" />
                  <span className="sr-only">veg, non-veg and egg</span>
                </dd>
              </div>
            </motion.dl>
          )}
        </motion.div>

        {/* Arched frame with the 3D cup */}
        <motion.div style={{ y: archY }} className="relative flex min-h-0 items-end justify-center lg:col-span-6 lg:h-full lg:items-center lg:justify-end">
          <motion.div
            className="relative aspect-[4/5] h-full max-h-full max-w-full lg:h-[min(74svh,40rem)]"
            initial={reduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.2 }}
          >
            {/* outline arch, offset like a doorway trim */}
            <div aria-hidden className="absolute -inset-2.5 rounded-t-full border border-caramel/35 sm:-inset-3.5" />
            <div className="absolute inset-0 overflow-hidden rounded-t-full bg-roast">
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_62%,rgba(184,121,69,0.55),rgba(60,36,27,0)_68%)]" />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-[22%] bg-espresso/45" />
              {webgl === false && (
                <SmartImage src={h.fallbackImage} alt="" priority sizes="(min-width: 1024px) 40vw, 80vw" wrapperClassName="h-full" className="opacity-80" />
              )}
              {webgl && (
                <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 1.2 }}>
                  <Suspense fallback={null}>
                    <HeroScene animate={!reduced} onReady={() => setReady(true)} />
                  </Suspense>
                </motion.div>
              )}
            </div>

            {/* rotating tagline seal */}
            <motion.div className="absolute -top-2 -left-8 hidden sm:block lg:-left-14" {...rise(1.1)}>
              <Seal text={`${site.business.tagline} · `} spin={!reduced} />
            </motion.div>

            {/* signature pick from the live menu */}
            {facts.pick && (
              <motion.div className="absolute bottom-[12%] -left-6 hidden sm:block lg:-left-20" {...rise(1.25)}>
                <Link
                  to={`/menu?item=${facts.pick.slug}`}
                  className="group flex items-center gap-3 rounded-full bg-paper py-2 pr-5 pl-2 text-espresso shadow-[0_20px_40px_-18px_rgba(0,0,0,0.6)] transition-transform hover:-translate-y-0.5"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-espresso text-caramel">
                    <ArrowUpRight size={16} className="transition-transform group-hover:rotate-45" aria-hidden />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[0.7rem] font-semibold text-caramel-deep">Signature · {facts.pick.category}</span>
                    <span className="block font-display text-lg whitespace-nowrap">
                      {facts.pick.name} <span className="font-sans text-sm font-semibold tabular-nums text-ink-soft">{formatPrice(facts.pick.price!)}</span>
                    </span>
                  </span>
                </Link>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </div>

      {/* category ticker */}
      {site.categories.length > 0 && (
        <nav aria-label="Menu categories" className="relative overflow-hidden border-t border-cream/10 py-3 text-sm text-cream/55">
          <div className={reduced ? 'flex w-max gap-8 px-5' : 'flex w-max animate-[ticker_50s_linear_infinite] gap-8 hover:[animation-play-state:paused]'}>
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 gap-8" aria-hidden={copy === 1 || undefined}>
                {site.categories.map((c) => (
                  <li key={c.slug} className="flex items-center gap-8 whitespace-nowrap">
                    <Link to={`/menu?category=${c.slug}`} tabIndex={copy === 1 ? -1 : undefined} className="transition-colors hover:text-cream">
                      {c.name}
                    </Link>
                    <BeanGlyph />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </nav>
      )}
    </section>
  );
}

function BeanGlyph() {
  return (
    <svg width="9" height="12" viewBox="0 0 10 13" aria-hidden className="text-caramel/70">
      <ellipse cx="5" cy="6.5" rx="4.2" ry="5.8" fill="currentColor" />
      <path d="M5 1.4c-1.6 2.2 1.6 5.4 0 10.2" stroke="#2B1812" strokeWidth="1" fill="none" />
    </svg>
  );
}

/** Circular text seal, slowly rotating. */
function Seal({ text, spin }: { text: string; spin: boolean }) {
  return (
    <div className="relative grid h-28 w-28 place-items-center rounded-full bg-espresso ring-1 ring-caramel/30 lg:h-32 lg:w-32">
      <svg viewBox="0 0 120 120" className={spin ? 'absolute inset-0 animate-[spin_28s_linear_infinite]' : 'absolute inset-0'} aria-hidden>
        <defs>
          <path id="seal-path" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
        </defs>
        <text className="fill-cream/75" style={{ fontSize: 9, letterSpacing: '0.12em' }}>
          <textPath href="#seal-path" textLength="280" lengthAdjust="spacingAndGlyphs">{text + text}</textPath>
        </text>
      </svg>
      <img src={asset('/logo-160.png')} alt="" width={44} height={46} className="relative h-10 w-10 lg:h-11 lg:w-11" />
    </div>
  );
}
