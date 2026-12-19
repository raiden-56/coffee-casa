import { useSite } from '../hooks/data';

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** schema.org CafeOrCoffeeShop built only from verified, admin-managed business data. */
export function useRestaurantJsonLd() {
  const { data } = useSite();
  if (!data) return undefined;
  const b = data.business;
  const origin = window.location.origin;
  const sameAs = Object.values(data.social).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'CafeOrCoffeeShop',
    name: b.name,
    slogan: b.tagline,
    url: origin,
    logo: `${origin}/icon-512.png`,
    image: data.content.seo.ogImage || `${origin}/icon-512.png`,
    telephone: b.phone,
    ...(b.email && { email: b.email }),
    ...(b.priceRange && { priceRange: b.priceRange }),
    servesCuisine: ['Cafe', 'Coffee', 'Italian', 'Continental'],
    menu: `${origin}/menu`,
    acceptsReservations: data.reservations.enabled ? `${origin}/reservations` : false,
    address: {
      '@type': 'PostalAddress',
      streetAddress: b.streetAddress,
      addressLocality: b.city,
      addressRegion: b.region,
      postalCode: b.postalCode,
      addressCountry: b.country,
    },
    ...(b.latitude !== null && b.longitude !== null && { geo: { '@type': 'GeoCoordinates', latitude: b.latitude, longitude: b.longitude } }),
    ...(b.mapsUrl && { hasMap: b.mapsUrl }),
    ...(sameAs.length && { sameAs }),
    ...(data.hours.published && {
      openingHoursSpecification: data.hours.days
        .map((d, i) => (d.closed || !d.open || !d.close ? null : { '@type': 'OpeningHoursSpecification', dayOfWeek: DAY[i], opens: d.open, closes: d.close }))
        .filter(Boolean),
    }),
  };
}
