import { useLocation } from 'react-router-dom';
import { useSite } from '../hooks/data';
import { imgSrc } from '@/lib/format';

type Props = { title?: string; description?: string; image?: string; noindex?: boolean; jsonLd?: object };

/** React 19 hoists <title>/<meta>/<link> into <head>. */
export function Seo({ title, description, image, noindex, jsonLd }: Props) {
  const { data } = useSite();
  const { pathname } = useLocation();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const seo = data?.content.seo;
  const fullTitle = title ? `${title} · Coffee Casa` : (seo?.title ?? 'Coffee Casa – Brewing Happiness, Serving Flavours');
  const desc = description ?? seo?.description ?? '';
  const ogImage = image ?? seo?.ogImage ?? '';
  const ogAbs = ogImage ? (ogImage.startsWith('http') ? imgSrc(ogImage, 1200) : origin + ogImage) : '';
  const url = origin + (pathname === '/' ? '/' : pathname.replace(/\/$/, ''));
  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Coffee Casa" />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:url" content={url} />
      {ogAbs && <meta property="og:image" content={ogAbs} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      {ogAbs && <meta name="twitter:image" content={ogAbs} />}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </>
  );
}
