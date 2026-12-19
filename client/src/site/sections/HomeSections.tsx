import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, MapPin, Navigation, Phone } from 'lucide-react';
import clsx from 'clsx';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { GalleryImage, MenuCategory, SiteData } from '@/lib/types';
import { formatPhone, formatTime, fullAddress, telHref, WEEKDAYS } from '@/lib/format';
import { ClipReveal, FadeIn, TextReveal } from '../components/Reveal';
import { SmartImage } from '../components/SmartImage';
import { Magnetic } from '../components/Magnetic';
import { ProductCard, ProductModal, flattenMenu, type ItemWithCategory } from '../components/Product';

gsap.registerPlugin(ScrollTrigger);

/** Scrubbed vertical parallax on every [data-parallax] child. */
function useParallax(scope: React.RefObject<HTMLElement | null>) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !scope.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const amount = Number(el.dataset.parallax || 12);
        gsap.fromTo(el, { yPercent: -amount / 2 }, { yPercent: amount / 2, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }, scope);
    return () => ctx.revert();
  }, [reduced, scope]);
}

// ---------------------------------------------------------------------------
export function Story({ site }: { site: SiteData }) {
  const s = site.content.story;
  const ref = useRef<HTMLElement>(null);
  useParallax(ref);
  return (
    <section id="story" ref={ref} aria-labelledby="story-title" className="relative bg-cream py-24 sm:py-36">
      <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <FadeIn><p className="eyebrow">{s.eyebrow}</p></FadeIn>
            <TextReveal id="story-title" text={s.heading} className="display-lg mt-6" />
            <FadeIn delay={0.15}><p className="lede mt-8 max-w-md">{s.body}</p></FadeIn>
            <FadeIn delay={0.25}>
              <Link to="/about" className="mt-10 inline-flex items-center gap-3 font-semibold text-espresso">
                <span className="link-underline">Read our story</span>
                <ArrowRight size={18} className="text-caramel" aria-hidden />
              </Link>
            </FadeIn>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:col-span-7">
          {s.items.map((item, i) => (
            <figure key={item.title} className={clsx(i % 2 === 1 && 'mt-14 sm:mt-24')}>
              <ClipReveal className="aspect-[3/4] rounded-[2px]" delay={i * 0.08}>
                <div className="relative h-full overflow-hidden">
                  <div data-parallax="14" className="absolute -inset-y-[10%] inset-x-0">
                    <SmartImage src={item.image} alt={item.title} sizes="(min-width: 1024px) 28vw, 45vw" width={900} wrapperClassName="h-full" />
                  </div>
                </div>
              </ClipReveal>
              <figcaption className="mt-4">
                <span className="text-xs font-semibold text-caramel">0{i + 1}</span>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.text}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
export function SignatureMenu({ menu }: { menu: MenuCategory[] }) {
  const all = useMemo(() => flattenMenu(menu), [menu]);
  const featured = useMemo(() => all.filter((i) => i.featured), [all]);
  const chips = useMemo(() => {
    const seen = new Map<string, string>();
    featured.forEach((i) => seen.set(i.categorySlug, i.categoryName));
    return [...seen.entries()];
  }, [featured]);
  const [cat, setCat] = useState<string>('all');
  const [open, setOpen] = useState<ItemWithCategory | null>(null);
  const shown = (cat === 'all' ? featured : featured.filter((i) => i.categorySlug === cat)).slice(0, 8);

  if (!featured.length) return null;
  return (
    <section aria-labelledby="signature-title" className="bg-paper py-20 sm:py-28">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end lg:gap-10">
          <div className="shrink-0">
            <FadeIn><p className="eyebrow">From our kitchen &amp; bar</p></FadeIn>
            <TextReveal id="signature-title" text="Signature Menu" className="display-lg mt-4 whitespace-nowrap" />
          </div>
          <FadeIn delay={0.1}>
            <div role="tablist" aria-label="Filter signature menu" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 lg:justify-end">
              {[['all', 'All'] as const, ...chips].map(([slug, name]) => (
                <button
                  key={slug}
                  role="tab"
                  aria-selected={cat === slug}
                  onClick={() => setCat(slug)}
                  className={clsx(
                    'relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                    cat === slug ? 'text-paper' : 'text-ink-soft ring-1 ring-latte hover:text-espresso',
                  )}
                >
                  {cat === slug && <motion.span layoutId="sig-chip" className="absolute inset-0 rounded-full bg-espresso" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className="relative">{name}</span>
                </button>
              ))}
            </div>
          </FadeIn>
        </div>

        <motion.div layout className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-14 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {shown.map((item, i) => (
              <ProductCard key={item.id} item={item} index={i} onOpen={setOpen} />
            ))}
          </AnimatePresence>
        </motion.div>

        <div className="mt-16 flex justify-center">
          <Magnetic>
            <Link to="/menu" className="btn btn-dark gap-3 px-8">
              Explore Full Menu <span className="text-caramel">· {all.length} dishes &amp; drinks</span>
            </Link>
          </Magnetic>
        </div>
      </div>
      <ProductModal item={open} onClose={() => setOpen(null)} />
    </section>
  );
}

// ---------------------------------------------------------------------------
export function WhyCasa({ site }: { site: SiteData }) {
  const f = site.content.features;
  return (
    <section aria-labelledby="why-title" className="bg-cream py-24 sm:py-36">
      <div className="container-x">
        <div className="max-w-3xl">
          <FadeIn><p className="eyebrow">{f.eyebrow}</p></FadeIn>
          <TextReveal id="why-title" text={f.heading} className="display-lg mt-6" />
        </div>
        <ol className="mt-16 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:mt-24 lg:grid-cols-4">
          {f.items.map((item, i) => (
            <li key={item.title} className={clsx('group', i % 2 === 1 && 'lg:mt-20')}>
              <ClipReveal className="aspect-[4/5] rounded-[2px]" delay={i * 0.1}>
                <SmartImage src={item.image} alt="" sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw" width={800} wrapperClassName="h-full" className="transition-transform duration-[1.4s] ease-out-expo group-hover:scale-105" />
              </ClipReveal>
              <FadeIn delay={0.15 + i * 0.05}>
                <div className="mt-6 flex items-baseline gap-4 border-t border-espresso/15 pt-5">
                  <span className="font-display text-xl text-caramel italic">0{i + 1}</span>
                  <h3 className="font-display text-3xl leading-tight">{item.title}</h3>
                </div>
                <p className="mt-3 leading-relaxed text-ink-soft">{item.text}</p>
              </FadeIn>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
export function GalleryStrip({ images }: { images: GalleryImage[] }) {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !track.current || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(track.current, { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } });
    }, ref);
    return () => ctx.revert();
  }, [reduced, images.length]);
  if (!images.length) return null;
  const pics = images.slice(0, 8);
  return (
    <section ref={ref} aria-labelledby="gallery-strip-title" className="grain relative overflow-hidden bg-espresso py-24 text-cream sm:py-32">
      <div className="container-x flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <FadeIn><p className="eyebrow">Gallery</p></FadeIn>
          <TextReveal id="gallery-strip-title" text="Moments at the Casa" className="display-lg mt-6" />
        </div>
        <FadeIn>
          <Link to="/gallery" className="inline-flex items-center gap-2 font-semibold text-cream hover:text-caramel">
            <span className="link-underline">View the full gallery</span> <ArrowUpRight size={18} aria-hidden />
          </Link>
        </FadeIn>
      </div>
      <div className="mt-16 overflow-x-auto [scrollbar-width:none] sm:overflow-visible" data-lenis-prevent-touch>
        <div ref={track} className="flex w-max gap-4 px-5 sm:gap-6 sm:px-12">
          {pics.map((g, i) => (
            <Link key={g.id} to={`/gallery?photo=${g.id}`} className={clsx('group relative block shrink-0 overflow-hidden rounded-[2px]', i % 3 === 0 ? 'h-[22rem] w-[17rem] sm:h-[30rem] sm:w-[24rem]' : i % 3 === 1 ? 'h-[18rem] w-[24rem] self-end sm:h-[24rem] sm:w-[34rem]' : 'h-[20rem] w-[16rem] sm:h-[27rem] sm:w-[21rem]')}>
              <SmartImage src={g.url} alt={g.alt} sizes="(min-width: 640px) 34rem, 24rem" width={900} wrapperClassName="h-full" className="transition-transform duration-[1.4s] ease-out-expo group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-espresso/80 to-transparent p-5 pt-10 text-sm font-medium transition-transform duration-500 ease-out-expo group-hover:translate-y-0">{g.title}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
export function AboutPreview({ site }: { site: SiteData }) {
  const a = site.content.about;
  const ref = useRef<HTMLElement>(null);
  useParallax(ref);
  return (
    <section ref={ref} aria-labelledby="about-title" className="overflow-hidden bg-paper py-24 sm:py-36">
      <div className="container-x grid items-center gap-16 lg:grid-cols-2">
        <div className="relative pb-20 sm:pb-28">
          <ClipReveal className="aspect-[4/5] w-[82%] rounded-[2px]">
            <div className="relative h-full overflow-hidden">
              <div data-parallax="12" className="absolute -inset-y-[8%] inset-x-0">
                <SmartImage src={a.image} alt="Inside Coffee Casa" sizes="(min-width: 1024px) 40vw, 80vw" width={1000} wrapperClassName="h-full" />
              </div>
            </div>
          </ClipReveal>
          {a.secondaryImage && (
            <ClipReveal className="absolute right-0 bottom-0 aspect-square w-[48%] rounded-[2px] ring-[10px] ring-paper" delay={0.25} from="left">
              <SmartImage src={a.secondaryImage} alt="" sizes="(min-width: 1024px) 22vw, 45vw" width={700} wrapperClassName="h-full" />
            </ClipReveal>
          )}
        </div>
        <div>
          <FadeIn><p className="eyebrow">{a.eyebrow}</p></FadeIn>
          <TextReveal id="about-title" text={a.heading} className="display-lg mt-6" />
          {a.paragraphs.map((p, i) => (
            <FadeIn key={i} delay={0.1 + i * 0.08}>
              <p className="lede mt-6 max-w-xl">{p}</p>
            </FadeIn>
          ))}
          <FadeIn delay={0.3}>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link to="/about" className="btn btn-dark">Discover Our Café</Link>
              <Link to="/reservations" className="btn btn-ghost-dark">Reserve a Table</Link>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
export function Visit({ site, headingLevel = 'h2' }: { site: SiteData; headingLevel?: 'h1' | 'h2' }) {
  const b = site.business;
  const c = site.content.contact;
  const directions = b.mapsUrl || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress(b))}`;
  const [mapOn, setMapOn] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mapRef.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setMapOn(true), io.disconnect()), { rootMargin: '400px' });
    io.observe(mapRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="visit-title" className="bg-cream py-24 sm:py-36">
      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <FadeIn><p className="eyebrow">Find us</p></FadeIn>
          <TextReveal id="visit-title" as={headingLevel} text={c.heading} className="display-lg mt-6" />
          <FadeIn delay={0.1}><p className="lede mt-6 max-w-md">{c.intro}</p></FadeIn>
          <FadeIn delay={0.15}>
            <dl className="mt-10 space-y-6 border-t border-espresso/15 pt-8">
              <div className="flex gap-4">
                <MapPin className="mt-1 shrink-0 text-caramel" size={20} aria-hidden />
                <div>
                  <dt className="text-sm font-semibold">Address</dt>
                  <dd className="mt-1 text-ink-soft"><address className="not-italic">{fullAddress(b)}</address></dd>
                </div>
              </div>
              <div className="flex gap-4">
                <Phone className="mt-1 shrink-0 text-caramel" size={20} aria-hidden />
                <div>
                  <dt className="text-sm font-semibold">Phone</dt>
                  <dd className="mt-1"><a href={telHref(b.phone)} className="link-underline text-ink-soft hover:text-espresso">{formatPhone(b.phone)}</a></dd>
                </div>
              </div>
              {site.hours.published && (
                <div className="flex gap-4">
                  <span className="mt-1 w-5 shrink-0" aria-hidden />
                  <div className="w-full">
                    <dt className="text-sm font-semibold">Opening hours</dt>
                    <dd className="mt-2 grid max-w-xs grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm text-ink-soft">
                      {site.hours.days.map((d, i) => (
                        <span key={i} className="contents">
                          <span>{WEEKDAYS[i]}</span>
                          <span className="text-right tabular-nums">{d.closed || !d.open || !d.close ? 'Closed' : `${formatTime(d.open)} – ${formatTime(d.close)}`}</span>
                        </span>
                      ))}
                    </dd>
                    {site.hours.note && <p className="mt-2 text-sm text-ink-soft">{site.hours.note}</p>}
                  </div>
                </div>
              )}
            </dl>
          </FadeIn>
          <FadeIn delay={0.2}>
            <div className="mt-10 flex flex-wrap gap-3">
              <a href={directions} target="_blank" rel="noopener noreferrer" className="btn btn-dark"><Navigation size={16} aria-hidden /> Get Directions</a>
              {site.reservations.enabled && <Link to="/reservations" className="btn btn-primary">Book a Table</Link>}
              <a href={telHref(b.phone)} className="btn btn-ghost-dark"><Phone size={16} aria-hidden /> Call Now</a>
            </div>
          </FadeIn>
        </div>
        <div className="lg:col-span-7">
          <ClipReveal className="h-full min-h-[24rem] rounded-[2px] sm:min-h-[32rem]">
            <div ref={mapRef} className="relative h-full min-h-[24rem] bg-latte sm:min-h-[32rem]">
              {mapOn && (
                <iframe
                  title={`Map showing ${b.name}, ${b.locality}`}
                  src={`https://www.google.com/maps?q=${encodeURIComponent(b.mapsEmbedQuery || fullAddress(b))}&output=embed`}
                  className="absolute inset-0 h-full w-full grayscale-[35%] sepia-[18%]"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              )}
            </div>
          </ClipReveal>
        </div>
      </div>
    </section>
  );
}
