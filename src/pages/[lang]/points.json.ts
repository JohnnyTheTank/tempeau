import type { APIRoute } from 'astro';
import { mapPoints, spotsOf, spotIn, LANGS, type Lang } from '../../lib/data';

export function getStaticPaths() {
  return LANGS.map((lang) => ({ params: { lang } }));
}

// All spots for the Europe map and the search (loaded by the browser, keeps the HTML light).
// `x`: the place's names in the other languages, so a search for "Napoli" or "Neapel" finds Naples.
export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Lang;
  const spots = spotsOf(lang);
  const points = mapPoints(spots).map(({ i: _, ...p }, i) => { // the position is the array index here
    const s = spots[i];
    const others = [...new Set(LANGS.filter((l) => l !== lang).map((l) => spotIn(l, s.id).name))].filter((n) => n !== s.name);
    return others.length ? { ...p, x: others.join('|') } : p;
  });
  return new Response(JSON.stringify(points), { headers: { 'Content-Type': 'application/json' } });
};
