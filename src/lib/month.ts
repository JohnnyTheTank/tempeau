// Hero (photo, figure, map) for the month pages: normals of the month instead of today's measurements.
import { groupMonth, byMonthTemp, mapPointsMonth, groupPhoto, knownSpots, spotUrl, CLIMATE_PERIOD, type Spot } from './data';
import { T, type Lang } from '../i18n';
import type { Crumb } from '../components/Breadcrumbs.astro';

export function monthHero(o: { lang: Lang; spots: Spot[]; month: number; title: string; crumbs: Crumb[]; diverseKey: (s: Spot) => string; sub: (s: Spot) => string; bounds?: [[number, number], [number, number]] }) {
  const t = T(o.lang);
  const m = t.months[o.month];
  const g = groupMonth(o.spots, o.month);
  const onePerKey = (list: Spot[]) => {
    const seen = new Set<string>();
    return list.filter((s) => { const k = o.diverseKey(s); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  const ranked = byMonthTemp(o.spots, o.month).filter((s) => s.water != null);
  // Places people know first (Sliema rather than Birkirkara); all places if that leaves too few.
  const known = knownSpots(o.spots);
  const famous = onePerKey(ranked.filter((s) => known.has(s.id)));
  const diverse = famous.length >= 5 ? famous : onePerKey(ranked);
  return {
    lang: o.lang,
    title: o.title,
    live: false,
    crumbs: o.crumbs,
    figure: g?.avg ?? null,
    figureLabel: t.month.avgLabel(m, CLIMATE_PERIOD),
    lead: g ? `${t.fromTo(g.min, g.coldest.name, g.max, g.warmest.name)} ${t.comfort(g.avg).detail}` : undefined,
    points: mapPointsMonth(o.spots, o.month),
    bounds: o.bounds,
    topTitle: t.month.warmestIn(m),
    // The photo comes from the warmest places of the month, so each month page shows somewhere worth going.
    image: groupPhoto(diverse.slice(0, 10)),
    top: diverse.slice(0, 5).map((s) => ({ name: s.name, url: spotUrl(s), water: s.water, sub: o.sub(s) })),
  };
}
