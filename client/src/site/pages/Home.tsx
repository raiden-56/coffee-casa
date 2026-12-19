import { Hero } from '../sections/Hero';
import { AboutPreview, GalleryStrip, SignatureMenu, Story, Visit, WhyCasa } from '../sections/HomeSections';
import { ExploreSection } from '../sections/ExploreSection';
import { Seo } from '../components/Seo';
import { useRestaurantJsonLd } from '../components/RestaurantJsonLd';
import { useGallery, useMenu, useSite } from '../hooks/data';
import { PageState } from '../components/PageState';

export default function Home() {
  const site = useSite();
  const menu = useMenu();
  const gallery = useGallery();
  const jsonLd = useRestaurantJsonLd();

  if (!site.data) return <PageState query={site} />;
  return (
    <>
      <Seo jsonLd={jsonLd} />
      <Hero site={site.data} />
      <Story site={site.data} />
      {menu.data && <SignatureMenu menu={menu.data} />}
      {menu.data && <ExploreSection site={site.data} menu={menu.data} />}
      <WhyCasa site={site.data} />
      {gallery.data && <GalleryStrip images={gallery.data} />}
      <AboutPreview site={site.data} />
      <Visit site={site.data} />
    </>
  );
}
