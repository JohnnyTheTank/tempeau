import type { Crumb } from '../components/Breadcrumbs.astro';

export function breadcrumbLd(items: Crumb[], site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: new URL(c.url, site).href,
    })),
  };
}

export function faqLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function placeLd(p: { name: string; lat: number; lon: number; country: string; url: string }, site: URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Beach',
    name: p.name,
    url: new URL(p.url, site).href,
    geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon },
    address: { '@type': 'PostalAddress', addressCountry: p.country },
  };
}
