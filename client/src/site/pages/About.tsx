import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useMenu, useSite } from '../hooks/data';
import { Seo } from '../components/Seo';
import { PageHeader } from '../components/PageHeader';
import { PageState } from '../components/PageState';
import { ClipReveal, FadeIn, TextReveal } from '../components/Reveal';
import { SmartImage } from '../components/SmartImage';
import { Story, Visit, WhyCasa } from '../sections/HomeSections';

export default function About() {
  const site = useSite();
  const menu = useMenu();
  const stats = useMemo(() => {
    if (!menu.data) return null;
    const items = menu.data.flatMap((c) => c.items);
    return [
      { value: items.length, label: 'dishes & drinks on the menu' },
      { value: menu.data.length, label: 'menu categories' },
      { value: items.filter((i) => i.dietary === 'VEG').length, label: 'vegetarian options' },
      { value: menu.data.find((c) => c.slug === 'coffee')?.items.length ?? 0, label: 'hot coffee classics' },
    ];
  }, [menu.data]);

  if (!site.data) return <PageState query={site} />;
  const a = site.data.content.about;
  return (
    <>
      <Seo title="Our Story" description={a.paragraphs[0]} image={a.image} />
      <PageHeader eyebrow={a.eyebrow} title={a.heading} intro={site.data.business.tagline} />

      <section aria-label="About Coffee Casa" className="bg-paper py-24 sm:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ClipReveal className="aspect-[16/11] rounded-[2px]">
              <SmartImage src={a.image} alt="Inside Coffee Casa" sizes="(min-width: 1024px) 55vw, 100vw" width={1400} wrapperClassName="h-full" priority />
            </ClipReveal>
          </div>
          <div className="flex flex-col justify-center lg:col-span-5">
            {a.paragraphs.map((p, i) => (
              <FadeIn key={i} delay={i * 0.08}>
                <p className={i === 0 ? 'font-display text-3xl leading-snug sm:text-4xl' : 'lede mt-6'}>{p}</p>
              </FadeIn>
            ))}
            <FadeIn delay={0.2}>
              <div className="mt-10 flex flex-wrap gap-3">
                <Link to="/menu" className="btn btn-dark">See the Menu</Link>
                <Link to="/reservations" className="btn btn-ghost-dark">Book a Table</Link>
              </div>
            </FadeIn>
          </div>
        </div>

        {stats && (
          <dl className="container-x mt-24 grid grid-cols-2 gap-px overflow-hidden rounded-[2px] bg-latte lg:grid-cols-4">
            {stats.map((s, i) => (
              <FadeIn key={s.label} delay={i * 0.06} className="bg-paper p-6 sm:p-10">
                <dt className="order-2 mt-2 text-sm text-ink-soft">{s.label}</dt>
                <dd className="font-display text-6xl leading-none text-caramel sm:text-7xl">{s.value}</dd>
              </FadeIn>
            ))}
          </dl>
        )}
      </section>

      <Story site={site.data} />
      <WhyCasa site={site.data} />

      <section className="bg-espresso py-24 text-cream sm:py-32">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <TextReveal text="Come in for a coffee. Stay for the conversation." className="display-lg" />
          {a.secondaryImage && (
            <ClipReveal className="aspect-[4/3] rounded-[2px]">
              <SmartImage src={a.secondaryImage} alt="" sizes="(min-width: 1024px) 45vw, 100vw" width={1200} wrapperClassName="h-full" />
            </ClipReveal>
          )}
        </div>
      </section>
      <Visit site={site.data} />
    </>
  );
}
