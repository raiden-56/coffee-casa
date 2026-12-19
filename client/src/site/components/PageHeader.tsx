import type { ReactNode } from 'react';
import { TextReveal, FadeIn } from './Reveal';

/** Dark editorial header used by inner pages (keeps the transparent nav legible). */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <header className="grain relative overflow-hidden bg-espresso pt-36 pb-16 text-cream sm:pt-44 sm:pb-24">
      <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] h-[36rem] w-[36rem] rounded-full bg-caramel/20 blur-[120px]" />
      <div className="container-x relative">
        <FadeIn>
          <p className="eyebrow">{eyebrow}</p>
        </FadeIn>
        <TextReveal as="h1" text={title} className="display-lg mt-6 max-w-5xl" />
        {intro && (
          <FadeIn delay={0.2}>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-cream/75">{intro}</p>
          </FadeIn>
        )}
        {children}
      </div>
    </header>
  );
}
