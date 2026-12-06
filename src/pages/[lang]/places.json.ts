import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import {
  countries, regions, departments, seas, average, countryUrl, regionUrl, deptUrl, seaUrl, monthUrl, monthNames, LANGS, type Lang,
} from '../../lib/data';
import { guideHref } from '../../lib/routes';
import { T } from '../../i18n';

export function getStaticPaths() {
  return LANGS.map((lang) => ({ params: { lang } }));
}

// The pages that are not a town, for the search: countries, regions, départements, seas, months and guides.
// n: name, d: what it is, u: url, w: average water temperature now (none for months and guides),
// p: rank among equal matches (countries first, then by number of places), x: names in the other languages.
export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang;
  const k = T(lang).ui.search.kinds;
  const others = <X extends { name: string }>(list: (l: Lang) => X[], same: (a: X) => boolean) =>
    [...new Set(LANGS.filter((l) => l !== lang).map((l) => list(l).find(same)?.name).filter((n): n is string => !!n))];
  const withX = <O extends object>(o: O, names: string[], own: string) => {
    const x = names.filter((n) => n !== own);
    return x.length ? { ...o, x: x.join('|') } : o;
  };

  const out: object[] = [];
  for (const c of countries(lang)) {
    out.push(withX({ n: c.name, d: k.country, u: countryUrl(c), w: average(c.spots), p: 1e7 + c.spots.length }, others(countries, (o) => o.key === c.key), c.name));
  }
  for (const s of seas(lang)) {
    out.push(withX({ n: s.name, d: k.sea, u: seaUrl(s.sea, lang), w: average(s.spots), p: 1e6 + s.spots.length }, others(seas, (o) => o.sea === s.sea), s.name));
  }
  for (const r of regions(lang).filter((r) => r.name !== r.country)) {
    out.push(withX({ n: r.name, d: `${k.region}, ${r.country}`, u: regionUrl(r), w: average(r.spots), p: 1e5 + r.spots.length }, others(regions, (o) => o.key === r.key), r.name));
  }
  for (const d of departments(lang)) {
    out.push({ n: d.name, d: `${k.dept}, ${d.region}`, u: deptUrl(d), w: average(d.spots), p: 1e5 + d.spots.length });
  }
  monthNames(lang).forEach((m, i) => out.push({ n: m.charAt(0).toUpperCase() + m.slice(1), d: k.month, u: monthUrl(i, lang), p: 1e4 }));
  for (const g of (await getCollection('guides')).filter((g) => g.id.startsWith(`${lang}/`))) {
    out.push({ n: g.data.title, d: k.guide, u: guideHref(g), p: 1 });
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};
