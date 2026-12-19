import type { ReactNode } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import type { SiteContent } from '@/lib/types';
import { FormSection } from '../../ui/Field';
import { CImage, CLink, CList, CSwitch, CText } from './fields';

export type ContentKey = keyof SiteContent;

const imageCard = (prefix: string) => (
  <>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid content-start gap-4">
        <CText name={`${prefix}.title`} label="Title" max={80} />
        <CText name={`${prefix}.text`} label="Text" max={400} rows={4} />
      </div>
      <CImage name={`${prefix}.image`} label="Image" />
    </div>
  </>
);

const headingFields = (eyebrowMax = 60) => (
  <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
    <CText name="eyebrow" label="Eyebrow" max={eyebrowMax} hint="Small label above the heading." />
    <CText name="heading" label="Heading" max={120} />
  </div>
);

function SeoPreview() {
  const { control } = useFormContext();
  const title = (useWatch({ control, name: 'title' }) as string) || 'Page title';
  const description = (useWatch({ control, name: 'description' }) as string) || 'Description';
  return (
    <div className="rounded-lg border border-latte bg-paper p-4" aria-label="Search result preview">
      <p className="text-xs text-ink-soft">Search result preview</p>
      <p className="mt-2 truncate text-[1.05rem] leading-snug text-[#5b3a1a]">{title}</p>
      <p className="truncate text-xs text-olive">coffeecasa.co</p>
      <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-soft">{description}</p>
    </div>
  );
}

export const SECTIONS: Record<ContentKey, { title: string; description: string; path: string; render: () => ReactNode }> = {
  hero: {
    title: 'Hero',
    description: 'The first screen of the homepage.',
    path: '/',
    render: () => (
      <>
        <CText name="eyebrow" label="Eyebrow" max={80} hint="Small label above the headline." />
        <div className="grid gap-4 sm:grid-cols-2">
          <CText name="headline" label="Headline" max={120} />
          <CText name="headlineAccent" label="Headline accent" max={120} hint="Second line, shown in italic." />
        </div>
        <CText name="description" label="Description" max={300} rows={3} />
        <div className="grid gap-4 lg:grid-cols-2">
          <CLink name="primaryCta" label="Primary button" />
          <CLink name="secondaryCta" label="Secondary button" />
        </div>
        <CImage name="fallbackImage" label="Fallback image" hint="Shown instead of the 3D scene on devices without WebGL or with reduced motion on." />
      </>
    ),
  },
  promo: {
    title: 'Promo banner',
    description: 'An optional announcement strip at the top of every page.',
    path: '/',
    render: () => (
      <>
        <CSwitch name="enabled" label="Show the banner" description="Turn off to hide it without losing the text." />
        <CText name="text" label="Message" max={160} />
        <div className="grid gap-4 sm:grid-cols-2">
          <CText name="linkLabel" label="Link text" max={40} />
          <CText name="href" label="Link" max={200} placeholder="/reservations" />
        </div>
      </>
    ),
  },
  story: {
    title: 'Story',
    description: 'The “Crafted with passion” section on the homepage.',
    path: '/',
    render: () => (
      <>
        {headingFields()}
        <CText name="body" label="Body" max={800} rows={4} />
        <FormSection title="Cards" description="Up to 6 image cards.">
          <CList name="items" max={6} itemLabel={(i) => `Card ${i + 1}`} newItem={() => ({ title: '', text: '', image: '' })} render={imageCard} />
        </FormSection>
      </>
    ),
  },
  explore: {
    title: 'Explore the menu',
    description: 'The category index on the homepage. Categories, item counts and starting prices come from the menu.',
    path: '/',
    render: () => (
      <>
        {headingFields()}
        <CText name="intro" label="Intro" max={300} rows={3} />
      </>
    ),
  },
  features: {
    title: 'Features',
    description: 'The “Why Coffee Casa?” cards.',
    path: '/',
    render: () => (
      <>
        {headingFields()}
        <FormSection title="Cards" description="Between 1 and 4 cards.">
          <CList name="items" min={1} max={4} itemLabel={(i) => `Card ${i + 1}`} newItem={() => ({ title: '', text: '', image: '' })} render={imageCard} />
        </FormSection>
      </>
    ),
  },
  about: {
    title: 'About',
    description: 'The About page introduction.',
    path: '/about',
    render: () => (
      <>
        {headingFields()}
        <FormSection title="Paragraphs" description="Between 1 and 5 paragraphs.">
          <CList name="paragraphs" min={1} max={5} itemLabel={(i) => `Paragraph ${i + 1}`} newItem={() => ({ text: '' })} render={(p) => <CText name={`${p}.text`} label="Text" max={800} rows={4} />} />
        </FormSection>
        <div className="grid gap-4 sm:grid-cols-2">
          <CImage name="image" label="Main image" />
          <CImage name="secondaryImage" label="Secondary image" />
        </div>
      </>
    ),
  },
  contact: {
    title: 'Contact',
    description: 'Heading and intro on the Contact page. Address and phone come from Settings.',
    path: '/contact',
    render: () => (
      <>
        <CText name="heading" label="Heading" max={120} />
        <CText name="intro" label="Introduction" max={400} rows={3} />
      </>
    ),
  },
  footer: {
    title: 'Footer',
    description: 'The short blurb in the site footer.',
    path: '/',
    render: () => <CText name="blurb" label="Blurb" max={300} rows={3} />,
  },
  seo: {
    title: 'Search & sharing',
    description: 'Default title, description and image used by search engines and social previews.',
    path: '/',
    render: () => (
      <>
        <CText name="title" label="Page title" max={70} hint="Around 50–60 characters is ideal." />
        <CText name="description" label="Meta description" max={170} rows={3} hint="Around 150 characters is ideal." />
        <SeoPreview />
        <CImage name="ogImage" label="Social share image" hint="1200 × 630 works best." />
      </>
    ),
  },
};

export const SECTION_ORDER: ContentKey[] = ['hero', 'promo', 'story', 'explore', 'features', 'about', 'contact', 'footer', 'seo'];

/** about.paragraphs is a string array on the server; field arrays need objects. */
export function toForm(key: ContentKey, value: SiteContent[ContentKey]): Record<string, unknown> {
  if (key === 'about') {
    const v = value as SiteContent['about'];
    return { ...v, paragraphs: v.paragraphs.map((text) => ({ text })) };
  }
  return structuredClone(value) as Record<string, unknown>;
}

export function fromForm(key: ContentKey, values: Record<string, unknown>): unknown {
  if (key === 'about') {
    const v = values as Omit<SiteContent['about'], 'paragraphs'> & { paragraphs: { text: string }[] };
    return { ...v, paragraphs: v.paragraphs.map((p) => p.text) };
  }
  return values;
}
