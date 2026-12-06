import { existsSync, readFileSync } from 'node:fs';
import spotsJson from '../../data/spots.json';
import namesJson from '../../data/names.json';
import climateJson from '../../data/climate.json';
import { PARENT_SEA, type Sea } from './geo';
import imagesJson from '../../data/images.json';
import placesJson from '../../data/places.json';
import deptJson from '../../data/departments.json';
import crwCellsJson from '../../data/crw-cells.json';
import { slugify } from './geo';
import { LANGS, type Lang } from '../i18n/langs';
import { COUNTRY_NAMES, SEA_SLUGS, SEA_FORMS, MONTH_NAMES, MONTH_SLUGS, SEGMENTS, slugFor } from '../i18n/places';

export { LANGS };
export type { Lang };

/** A spot as stored in data/spots.json (French names and slugs). */
type RawSpot = {
  id: string; slug: string; name: string;
  country: string; countrySlug: string;
  region: string; regionSlug: string;
  lat: number; lon: number; sea: Sea; pop: number;
  cell: string; // NOAA OISST grid cell "latIdx_lonIdx"
};
/**
 * A spot in one language: names and slugs in that language, everything else shared. `id` (built from the French slugs)
 * is the same in every language, like `countryKey` (French country slug) and `regionKey` ("france/bretagne"):
 * they tie the translations of a page together.
 */
export type Spot = RawSpot & { lang: Lang; countryKey: string; regionKey: string };

type CellSst = { daily: [string, number][]; months: Record<string, [number, number, number]> };
type Climate = { period: string; source: string; cells: Record<string, { months: number[]; min: number[]; max: number[] }> };

const rawSpots = spotsJson as RawSpot[];
const localNames = namesJson as Record<string, Partial<Record<Lang, [string, string]>>>;
/** Number of spots (the same in every language). */
export const SPOT_COUNT = rawSpots.length;
const indexById = new Map(rawSpots.map((r, i) => [r.id, i]));
/** Position of a spot in every language list, /{lang}/points.json and /normals.json (the same order everywhere). */
export const spotIndex = (s: { id: string }) => indexById.get(s.id)!;

const countryName = (lang: Lang, key: string, fr: string) => (lang === 'fr' ? fr : COUNTRY_NAMES[lang][key] ?? fr);
const countrySlugOf = (lang: Lang, key: string, fr: string) => (lang === 'fr' ? key : slugFor(lang, countryName(lang, key, fr)));

const spotsCache = new Map<Lang, Spot[]>();
/** Every spot, named in `lang`. Slugs come from the localized names (Neapel → /de/italien/kampanien/neapel/). */
export function spotsOf(lang: Lang): Spot[] {
  let list = spotsCache.get(lang);
  if (list) return list;
  const used = new Set<string>();
  list = rawSpots.map((r) => {
    const base: Spot = { ...r, lang, countryKey: r.countrySlug, regionKey: `${r.countrySlug}/${r.regionSlug}` };
    if (lang === 'fr') return base;
    const [name, region] = localNames[r.id]?.[lang] ?? [r.name, r.region];
    const country = countryName(lang, r.countrySlug, r.country);
    const countrySlug = countrySlugOf(lang, r.countrySlug, r.country), regionSlug = slugFor(lang, region) || r.regionSlug;
    let slug = slugFor(lang, name) || r.slug;
    if (used.has(`${countrySlug}/${regionSlug}/${slug}`)) slug = `${slug}-${r.slug}`;
    used.add(`${countrySlug}/${regionSlug}/${slug}`);
    return { ...base, name, region, country, countrySlug, regionSlug, slug };
  });
  spotsCache.set(lang, list);
  return list;
}
const byIdCache = new Map<Lang, Map<string, Spot>>();
/** The same spot in another language. */
export function spotIn(lang: Lang, id: string): Spot {
  if (!byIdCache.has(lang)) byIdCache.set(lang, new Map(spotsOf(lang).map((s) => [s.id, s])));
  return byIdCache.get(lang)!.get(id)!;
}

const climate = climateJson as Climate;
const sstStore: { updated: string; cells: Record<string, CellSst> } = existsSync('data/sst.json')
  ? JSON.parse(readFileSync('data/sst.json', 'utf8'))
  : { updated: new Date(0).toISOString(), cells: {} };

// Build time = "now" for every page of this build.
export const BUILD_TIME = new Date();

// Copernicus Marine model (scripts/fetch-model.py): hourly temperature for 72 h from 00:00 UTC today, daily means for
// 10 days, waves every 3 h for 7 days. Values in tenths (°C; wave height in dm). Absent locally until the script has run:
// pages then fall back on the satellite measurement.
type ModelSpot = { h?: (number | null)[]; d?: (number | null)[]; w?: [number, number, number][] };
const model: { start: string; day0: string; wstart: string; spots: Record<string, ModelSpot> } | null = existsSync('data/model.json')
  ? JSON.parse(readFileSync('data/model.json', 'utf8'))
  : null;
const HOUR = 3600_000;
const hourIndex = (d: Date) => (model ? Math.floor((d.getTime() - Date.parse(model.start)) / HOUR) : -1);
const TODAY = BUILD_TIME.toISOString().slice(0, 10);

/** When the data shown was last refreshed (for the "live" badge). */
export const SST_UPDATED = model ? BUILD_TIME.toISOString() : sstStore.updated;

// A satellite measurement older than this is not shown as "today".
// NOAA usually publishes with 1-2 days of delay, but has gone 5+ days late (November 2026). Pages show the measurement
// date, so a figure up to 10 days old stays useful; older ones would mislead (a mistral or a storm changes the water in a day).
const MAX_SST_AGE_DAYS = 10;
const r1 = (v: number) => Math.round(v * 10) / 10;
/** Month names in a language ("janvier", "January", "Januar", "gennaio"). */
export const monthNames = (lang: Lang) => MONTH_NAMES[lang];
export const CURRENT_MONTH = BUILD_TIME.getUTCMonth();
export const CLIMATE_PERIOD = (climateJson as { period: string }).period;

// ---- water temperature ----
// Daily values: the spot's Coral Reef Watch pixel (5 km). Normals (climate.json) stay on the OISST cell `s.cell`.
const crwCells = crwCellsJson as Record<string, string>;
const cellOf = (s: Spot) => sstStore.cells[crwCells[s.id]];

/** Model temperature at an hour index (counted from model.start), or null. */
function modelAt(s: Spot, i: number): number | null {
  const v = model?.spots[s.id]?.h?.[i];
  return v == null ? null : v / 10;
}

/**
 * The water temperature shown as "now": the model value for the current hour, or the latest satellite measurement when
 * the model has nothing for this spot. `model` says which (a satellite value carries its own date).
 */
export function latestSst(s: Spot): { date: string; value: number; model: boolean } | null {
  const m = modelAt(s, hourIndex(BUILD_TIME));
  if (m != null) return { date: TODAY, value: m, model: true };
  const sat = satelliteSst(s);
  return sat && { ...sat, model: false };
}

// Time zone of a spot, for "this afternoon". Country default, with the Atlantic islands apart.
const TZ: Record<string, string> = {
  'royaume-uni': 'Europe/London', irlande: 'Europe/Dublin', portugal: 'Europe/Lisbon', 'iles-feroe': 'Atlantic/Faroe', islande: 'Atlantic/Reykjavik',
  grece: 'Europe/Athens', chypre: 'Asia/Nicosia', bulgarie: 'Europe/Sofia', roumanie: 'Europe/Bucharest', finlande: 'Europe/Helsinki',
  estonie: 'Europe/Tallinn', lettonie: 'Europe/Riga', lituanie: 'Europe/Vilnius',
};
export function timeZoneOf(s: Pick<Spot, 'countryKey' | 'lat' | 'lon'>): string {
  if (s.lon < -24) return 'Atlantic/Azores';
  if (s.lat < 30 && s.lon < -12) return 'Atlantic/Canary';
  return TZ[s.countryKey] ?? 'Europe/Paris';
}
const localFmt = new Map<string, Intl.DateTimeFormat>();
/** Local date ("2026-12-01") and hour of an instant in a time zone. */
function localTime(d: Date, tz: string): { day: string; hour: number } {
  if (!localFmt.has(tz)) localFmt.set(tz, new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }));
  const p = Object.fromEntries(localFmt.get(tz)!.formatToParts(d).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

/** Waves at a moment: height (m), direction they come from (°), peak period (s). */
export type Waves = { height: number; from: number; period: number };
function wavesAt(s: Spot, d: Date): Waves | null {
  const w = model?.spots[s.id]?.w;
  if (!w) return null;
  const i = Math.round((d.getTime() - Date.parse(model!.wstart)) / (3 * HOUR));
  const x = w[i];
  return x ? { height: x[0] / 10, from: x[1], period: x[2] } : null;
}

const AFTERNOON = 15; // local hour shown as "this afternoon"
/**
 * Forecast for the afternoon (15:00 local): today's until 14:00 local, then tomorrow's.
 */
export function afternoon(s: Spot): { tomorrow: boolean; water: number | null; waves: Waves | null } | null {
  if (!model) return null;
  const tz = timeZoneOf(s);
  const now = localTime(BUILD_TIME, tz);
  const tomorrow = now.hour >= AFTERNOON - 1;
  const target = tomorrow ? addDaysIso(now.day, 1) : now.day;
  for (let i = Math.max(hourIndex(BUILD_TIME), 0); i < (model.spots[s.id]?.h?.length ?? 0); i++) {
    const at = new Date(Date.parse(model.start) + i * HOUR);
    const l = localTime(at, tz);
    if (l.day === target && l.hour === AFTERNOON) {
      const water = modelAt(s, i), waves = wavesAt(s, at);
      return water == null && !waves ? null : { tomorrow, water, waves };
    }
  }
  return null;
}

/** Day-by-day forecast from today: daily mean water temperature and the day's biggest waves (06:00-18:00 UTC). */
export function forecastDays(s: Spot, n = 7): { day: string; water: number | null; waves: Waves | null }[] {
  const m = model?.spots[s.id];
  if (!model || !m?.d) return [];
  const out: { day: string; water: number | null; waves: Waves | null }[] = [];
  for (let i = 0; i < m.d.length && out.length < n; i++) {
    const day = addDaysIso(model.day0, i);
    if (day < TODAY) continue;
    let waves: Waves | null = null;
    for (const h of [6, 9, 12, 15, 18]) {
      const w = wavesAt(s, new Date(`${day}T${String(h).padStart(2, '0')}:00:00Z`));
      if (w && (!waves || w.height > waves.height)) waves = w;
    }
    const v = m.d[i];
    out.push({ day, water: v == null ? null : v / 10, waves });
  }
  return out;
}
const addDaysIso = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);

/** Latest satellite measurement, if recent enough. */
export function satelliteSst(s: Spot): { date: string; value: number } | null {
  const last = cellOf(s)?.daily.at(-1);
  if (!last || BUILD_TIME.getTime() - Date.parse(last[0]) > MAX_SST_AGE_DAYS * 86400_000) return null;
  return { date: last[0], value: last[1] };
}

export const waterNow = (s: Spot): number | null => latestSst(s)?.value ?? null;

/** Last `n` daily measurements, oldest first. */
export const recentDaily = (s: Spot, n = 60): [string, number][] => (cellOf(s)?.daily ?? []).slice(-n);

/** Change over the last 7 days (°C), from observations. */
export function trend7(s: Spot): number | null {
  const d = cellOf(s)?.daily ?? [];
  if (d.length < 8) return null;
  return r1(d.at(-1)![1] - d.at(-8)![1]);
}

/** Monthly averages of the last `n` complete months, newest first. */
export function monthlyHistory(s: Spot, n = 24) {
  return Object.entries(cellOf(s)?.months ?? {})
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, n)
    .map(([month, [avg, min, max]]) => ({ month, avg, min, max }));
}

/** 10-year monthly normals. */
export function climateOf(s: Spot) {
  const c = climate.cells[s.cell];
  return c ? { ...c, period: climate.period } : null;
}

/** Seasonal normal for a given date, interpolated between mid-month normals. */
export function normalOn(s: Spot, date: string): number | null {
  const c = climateOf(s);
  if (!c) return null;
  const d = new Date(`${date}T00:00:00Z`);
  const m = d.getUTCMonth(), day = d.getUTCDate();
  const days = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate();
  const pos = m + (day - 0.5) / days - 0.5; // months, 0 = mid-January
  const i0 = Math.floor(pos), k = pos - i0;
  const v0 = c.months[(i0 + 12) % 12], v1 = c.months[(i0 + 13) % 12];
  return r1(v0 + (v1 - v0) * k);
}

/** Seasonal normal for the date of the latest measurement (interpolated day by day, not the monthly mean). */
export const normalNow = (s: Spot): number | null => normalOn(s, latestSst(s)?.date ?? BUILD_TIME.toISOString().slice(0, 10));

export function anomaly(s: Spot): number | null {
  const w = waterNow(s), n = normalNow(s);
  return w != null && n != null ? r1(w - n) : null;
}

export const seaName = (sea: Sea, lang: Lang): string => SEA_FORMS[lang][sea].name;
export const seaForms = (sea: Sea, lang: Lang) => SEA_FORMS[lang][sea];

// ---- URLs ----
type In = { lang: Lang };
export const homeUrl = (lang: Lang) => `/${lang}/`;
export const spotUrl = (s: In & Pick<Spot, 'countrySlug' | 'regionSlug' | 'slug'>) => `/${s.lang}/${s.countrySlug}/${s.regionSlug}/${s.slug}/`;
export const regionUrl = (s: In & Pick<Spot, 'countrySlug' | 'regionSlug'>) => `/${s.lang}/${s.countrySlug}/${s.regionSlug}/`;
export const countryUrl = (s: In & Pick<Spot, 'countrySlug'>) => `/${s.lang}/${s.countrySlug}/`;
/** Slug of a country page from its French key ("france" → "frankreich"). */
export const countrySlugByKey = (lang: Lang, key: string) => countries(lang).find((c) => c.key === key)!.slug;
/** Index and fixed pages: /fr/mers/, /en/months/, /de/impressum/… */
export const sectionUrl = (lang: Lang, section: keyof (typeof SEGMENTS)['fr']) => `/${lang}/${SEGMENTS[lang][section]}/`;
export const seaUrl = (sea: Sea, lang: Lang) => `/${lang}/${SEGMENTS[lang].seas}/${SEA_SLUGS[lang][sea]}/`;
export const monthSlugs = (lang: Lang) => MONTH_SLUGS[lang];
export const monthUrl = (i: number, lang: Lang) => `/${lang}/${SEGMENTS[lang].months}/${MONTH_SLUGS[lang][i]}/`;
export const seaMonthUrl = (sea: Sea, i: number, lang: Lang) => `${seaUrl(sea, lang)}${MONTH_SLUGS[lang][i]}/`;
export const countryMonthUrl = (c: In & Pick<Spot, 'countrySlug'>, i: number) => `${countryUrl(c)}${SEGMENTS[c.lang].months}/${MONTH_SLUGS[c.lang][i]}/`;
/** Countries big enough for their own month-by-month pages. */
export const MONTH_PAGES_MIN_SPOTS = 10;

// ---- grouping ----
const byPop = (a: Spot, b: Spot) => b.pop - a.pop;

export type Country = { lang: Lang; key: string; name: string; slug: string; countrySlug: string; spots: Spot[] };
const countryCache = new Map<Lang, Country[]>();
export function countries(lang: Lang): Country[] {
  if (!countryCache.has(lang)) {
    const map = new Map<string, Country>();
    for (const s of spotsOf(lang)) {
      if (!map.has(s.countryKey)) map.set(s.countryKey, { lang, key: s.countryKey, name: s.country, slug: s.countrySlug, countrySlug: s.countrySlug, spots: [] });
      map.get(s.countryKey)!.spots.push(s);
    }
    countryCache.set(lang, [...map.values()].sort((a, b) => b.spots.length - a.spots.length));
  }
  return countryCache.get(lang)!;
}

export type Region = { lang: Lang; key: string; name: string; slug: string; regionSlug: string; country: string; countrySlug: string; countryKey: string; spots: Spot[] };
const regionCache = new Map<Lang, Region[]>();
export function regions(lang: Lang): Region[] {
  if (!regionCache.has(lang)) {
    const map = new Map<string, Region>();
    for (const s of spotsOf(lang)) {
      if (!map.has(s.regionKey)) map.set(s.regionKey, { lang, key: s.regionKey, name: s.region, slug: s.regionSlug, regionSlug: s.regionSlug, country: s.country, countrySlug: s.countrySlug, countryKey: s.countryKey, spots: [] });
      map.get(s.regionKey)!.spots.push(s);
    }
    for (const r of map.values()) r.spots.sort(byPop);
    regionCache.set(lang, [...map.values()]);
  }
  return regionCache.get(lang)!;
}

export type SeaGroup = { lang: Lang; sea: Sea; name: string; spots: Spot[] };
const seaCache = new Map<Lang, SeaGroup[]>();
export function seas(lang: Lang): SeaGroup[] {
  if (!seaCache.has(lang)) {
    const map = new Map<Sea, Spot[]>();
    const add = (sea: Sea, s: Spot) => map.set(sea, [...(map.get(sea) ?? []), s]);
    for (const s of spotsOf(lang)) {
      add(s.sea, s);
      const parent = PARENT_SEA[s.sea];
      if (parent) add(parent, s);
    }
    seaCache.set(lang, [...map.entries()].map(([sea, list]) => ({ lang, sea, name: SEA_FORMS[lang][sea].name, spots: list.sort(byPop) })));
  }
  return seaCache.get(lang)!;
}

export function distanceKm(a: Pick<Spot, 'lat' | 'lon'>, b: Pick<Spot, 'lat' | 'lon'>): number {
  const R = 6371, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const nearbyCache = new Map<string, (Spot & { km: number })[]>();
/** Closest spots (up to 20 cached), nearest first, in the spot's language. */
export function nearby(s: Spot, n = 6): (Spot & { km: number })[] {
  const k = `${s.lang}:${s.id}`;
  if (!nearbyCache.has(k)) {
    const list = spotsOf(s.lang)
      .filter((x) => x.id !== s.id && Math.abs(x.lat - s.lat) < 2 && Math.abs(x.lon - s.lon) < 3)
      .map((x) => ({ ...x, km: Math.round(distanceKm(s, x)) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 20);
    nearbyCache.set(k, list);
  }
  return nearbyCache.get(k)!.slice(0, n);
}

/** Spots sorted by current water temperature, warmest first (spots without data last). */
export function byWaterTemp<T extends Spot>(list: T[]): (T & { water: number | null })[] {
  return list.map((s) => ({ ...s, water: waterNow(s) })).sort((a, b) => (b.water ?? -99) - (a.water ?? -99));
}

/** Points for maps (compact, serialisable). */
export function mapPoints(list: Spot[]) {
  return list.map((s) => ({ i: spotIndex(s), n: s.name, r: s.region, c: s.country, a: s.lat, o: s.lon, u: spotUrl(s), w: waterNow(s), p: s.pop }));
}

/** Average monthly history and normals over a group of spots (countries, regions, seas). */
export function groupHistory(list: Spot[], n = 26) {
  const acc = new Map<string, number[][]>();
  for (const s of list) for (const h of monthlyHistory(s, n)) {
    acc.set(h.month, [...(acc.get(h.month) ?? []), [h.avg, h.min, h.max]]);
  }
  const mean = (v: number[]) => r1(v.reduce((a, b) => a + b, 0) / v.length);
  const history = [...acc.entries()].sort(([a], [b]) => b.localeCompare(a)).slice(0, n)
    .map(([month, v]) => ({ month, avg: mean(v.map((x) => x[0])), min: r1(Math.min(...v.map((x) => x[1]))), max: r1(Math.max(...v.map((x) => x[2]))) }));
  const cls = list.map(climateOf).filter((c) => c != null);
  const normals = cls.length ? Array.from({ length: 12 }, (_, i) => mean(cls.map((c) => c!.months[i]))) : null;
  return { history, normals, period: climate.period };
}

export function averageNormal(list: Spot[]): number | null {
  const w = list.map(normalNow).filter((v): v is number => v != null);
  return w.length ? r1(w.reduce((a, b) => a + b, 0) / w.length) : null;
}

export function average(list: Spot[]): number | null {
  const w = list.map(waterNow).filter((v): v is number => v != null);
  return w.length ? r1(w.reduce((a, b) => a + b, 0) / w.length) : null;
}

/** Menu / footer navigation: seas and countries with today's average, computed once per build and language. */
type Nav = { seas: { name: string; url: string; avg: number | null }[]; countries: { name: string; url: string; avg: number | null }[] };
const navCache = new Map<Lang, Nav>();
export function navData(lang: Lang): Nav {
  if (!navCache.has(lang)) navCache.set(lang, {
    seas: seas(lang).filter((x) => !PARENT_SEA[x.sea]).sort((a, b) => b.spots.length - a.spots.length)
      .map((x) => ({ name: SEA_FORMS[lang][x.sea].short, url: seaUrl(x.sea, lang), avg: average(x.spots) })),
    countries: countries(lang).map((c) => ({ name: c.name, url: countryUrl(c), avg: average(c.spots) })).sort((a, b) => a.name.localeCompare(b.name, lang)),
  });
  return navCache.get(lang)!;
}

// ---- Photos (Wikimedia Commons, hotlinked thumbnails, credited where shown) ----
export type Photo = { src: string; w: number; h: number; artist: string; license: string; page: string; title: string };
const images = imagesJson as Record<string, Photo | null>;
/** The spot's own photo, if one was found near it. */
export const photoOf = (s: Spot): Photo | null => images[s.id] ?? null;
/** Smaller thumbnail of the same file (Wikimedia standard widths). */
export const photoSrc = (p: Photo, width: 330 | 500 | 960 = 960) => p.src.replace(/\/\d+px-/, `/${width}px-`);
/** The spot's photo, or the nearest one within 25 km (with where it was taken). */
export function photoNear(s: Spot): { photo: Photo; from?: string; km?: number } | null {
  const own = photoOf(s);
  if (own) return { photo: own };
  // Borrowed photos: a beach or sea view within 25 km first, so a city without its own photo does not get
  // an inland church from the next suburb; otherwise the nearest plain view.
  const around = nearby(s, 20).filter((n) => n.km <= 25).map((n) => ({ n, p: photoOf(n) }))
    .filter((x): x is { n: typeof x.n; p: Photo } => !!x.p && !NOT_VIEW.test(x.p.title));
  const pick = around.find((x) => BEACH_PHOTO.test(x.p.title)) ?? around.find((x) => SEA_PHOTO.test(x.p.title)) ?? around[0];
  return pick ? { photo: pick.p, from: pick.n.name, km: pick.n.km } : null;
}
/** Best photo for a group of spots (hub banners): a beach first, then any sea view, then any photo, most populated first. */
// Whole words only: "port" must not match "Portrait", nor "faro" "Mont Faron", nor "sea" "Museum".
const W = (words: string) => new RegExp(`(?:^|[\\s_(,'-])(${words})(?=$|[\\s_).,'-])`, 'i');
const BEACH_PHOTO = W('plages?|beach(es)?|playas?|platja|spiaggia|praia|plaža|strand|calas?|calanques?|criques?|cove|seafront|bord de mer');
const SEA_PHOTO = W('baie|bay|bah[ií]a|golfe|golfo|harbou?r|marina|puerto|port|falaises?|cliffs?|phare|faro|mer|sea|coast|rade|côte|costa');
const NOT_VIEW_RE = /\d{6}|north strand|fairview strand|strand (road|rd|street)|marshal+ing|car ?park|ballroom|railway|rail\b|hotel|h[ôo]tel|station|train|tram|bus\b|registration|check-in|lobby|interior|int[ée]rieur|museum|mus[ée]e|church|[ée]glise|cath[ée]dral|plaza|street|rue\b|gare\b|ch[aâ]let|villa\b|painting|peinture|gem[aä]lde|courbet|monet|boudin|turner|coccinell|insect|night|nacht|nuit|road\b|supermarket|gardens?\b|airport|a[ée]roport|entrance|admiralty|chart\b|ca\. 1[89]\d\d/i;
// geograph.org.uk and Panoramio titles end with a long photo id, not the kind of number NOT_VIEW_RE is after.
const NOT_VIEW = { test: (t: string) => NOT_VIEW_RE.test(t.replace(/(geograph\.org\.uk|panoramio)( \(\d+\))?( - \d+)?/gi, '')) };
export function groupPhoto(list: Spot[]): Photo | null {
  const byPop = [...list].sort((a, b) => b.pop - a.pop);
  for (const test of [BEACH_PHOTO, SEA_PHOTO]) {
    for (const s of byPop) { const p = photoOf(s); if (p && test.test(p.title) && !NOT_VIEW.test(p.title)) return p; }
  }
  for (const s of byPop) { const p = photoOf(s); if (p) return p; }
  return null;
}

// ---- Places around a spot (Wikidata, CC0): named beaches, marinas, ports, lighthouses, islands, capes, coves ----
export type Place = { t: 'beach' | 'marina' | 'port' | 'lighthouse' | 'island' | 'cape' | 'cove' | 'calanque'; n: string; a: number; o: number };
const placeGrid = new Map<string, Place[]>();
for (const p of placesJson as Place[]) {
  const k = `${Math.floor(p.a * 10)}_${Math.floor(p.o * 10)}`;
  (placeGrid.get(k) ?? placeGrid.set(k, []).get(k)!).push(p);
}
/** Places within `km` of the spot, nearest first, one per name. */
export function placesNear(s: Spot, km = 8): (Place & { km: number })[] {
  const out: (Place & { km: number })[] = [];
  const la = Math.floor(s.lat * 10), lo = Math.floor(s.lon * 10);
  for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) {
    for (const p of placeGrid.get(`${la + i}_${lo + j}`) ?? []) {
      const d = distanceKm(s, { lat: p.a, lon: p.o });
      if (d <= km) out.push({ ...p, km: Math.max(1, Math.round(d)) });
    }
  }
  const seen = new Set<string>();
  return out.sort((a, b) => a.km - b.km).filter((p) => !seen.has(p.n.toLowerCase()) && seen.add(p.n.toLowerCase()));
}
/** Nearest big town (≥ 100,000 inhabitants) within 80 km, other than the spot itself. */
export function nearestCity(s: Spot): (Spot & { km: number }) | null {
  let best: (Spot & { km: number }) | null = null;
  for (const x of spotsOf(s.lang)) {
    if (x.pop < 100_000 || x.id === s.id || x.countryKey !== s.countryKey || Math.abs(x.lat - s.lat) > 1 || Math.abs(x.lon - s.lon) > 1.5) continue;
    const km = Math.round(distanceKm(s, x));
    if (km <= 80 && (!best || km < best.km)) best = { ...x, km };
  }
  return best;
}

// ---- Months: 10-year normals (2016-2025) per month, for the "mois par mois" pages ----
export const monthNormal = (s: Spot, i: number): number | null => climateOf(s)?.months[i] ?? null;

/** Average, coldest and warmest monthly normal over a group of spots. */
export function groupMonth(list: Spot[], i: number) {
  const v = list.map((s) => ({ s, t: monthNormal(s, i) })).filter((x): x is { s: Spot; t: number } => x.t != null).sort((a, b) => a.t - b.t);
  if (!v.length) return null;
  return { avg: r1(v.reduce((a, x) => a + x.t, 0) / v.length), min: v[0].t, max: v.at(-1)!.t, coldest: v[0].s, warmest: v.at(-1)!.s, n: v.length };
}

/** Spots sorted by their normal for month i, warmest first, with `water` set to that normal (for tables and maps). */
export function byMonthTemp<T extends Spot>(list: T[], i: number): (T & { water: number | null })[] {
  return list.map((s) => ({ ...s, water: monthNormal(s, i) })).sort((a, b) => (b.water ?? -99) - (a.water ?? -99));
}

export function mapPointsMonth(list: Spot[], i: number) {
  // `m`: the month shown, so a big map can take the figures from /normals.json instead of the page.
  return list.map((s) => ({ i: spotIndex(s), m: i, n: s.name, r: s.region, c: s.country, a: s.lat, o: s.lon, u: spotUrl(s), w: monthNormal(s, i), p: s.pop }));
}

/** Today's coldest and warmest measurement in a group. */
export function rangeNow(list: Spot[]): { min: number; max: number } | null {
  const w = list.map(waterNow).filter((v): v is number => v != null);
  return w.length ? { min: Math.min(...w), max: Math.max(...w) } : null;
}

// ---- French départements (geo.api.gouv.fr), as an extra level next to the regions ----
// Names stay French in every language (Var, Vendée); pages sit under the French country page: /de/frankreich/var/.
const deptOfSpot = deptJson as Record<string, { code: string; name: string }>;
export type Dept = { lang: Lang; name: string; code: string; slug: string; region: string; regionSlug: string; countrySlug: string; spots: Spot[] };
export const deptUrl = (d: Pick<Dept, 'lang' | 'countrySlug' | 'slug'>) => `/${d.lang}/${d.countrySlug}/${d.slug}/`;
const deptCache = new Map<Lang, Dept[]>();
export function departments(lang: Lang): Dept[] {
  if (!deptCache.has(lang)) {
    const map = new Map<string, Dept>();
    for (const s of spotsOf(lang)) {
      const d = deptOfSpot[s.id];
      if (!d) continue;
      if (!map.has(d.code)) map.set(d.code, { lang, name: d.name, code: d.code, slug: slugify(d.name), region: s.region, regionSlug: s.regionSlug, countrySlug: s.countrySlug, spots: [] });
      map.get(d.code)!.spots.push(s);
    }
    for (const d of map.values()) d.spots.sort(byPop);
    deptCache.set(lang, [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr')));
  }
  return deptCache.get(lang)!;
}
export const deptOf = (s: Spot): Dept | null => {
  const d = deptOfSpot[s.id];
  return d ? departments(s.lang).find((x) => x.code === d.code) ?? null : null;
};

// Names a visitor knows: holiday towns where we have them, otherwise the 5 most populated places of the country
// (population alone puts Birkirkara or Égkomi ahead of Sliema and Paphos). French names, matched on the French spots.
const FAMOUS: Record<string, string[]> = {
  chypre: ['Limassol', 'Larnaca', 'Paphos', 'Ayia Napa', 'Protaras'],
  malte: ['La Valette', 'Sliema', 'Mellieha', 'San Pawl il-Bahar', 'Marsaskala'],
  albanie: ['Saranda', 'Durrës', 'Vlora', 'Ksamil', 'Himarë'],
  italie: ['Naples', 'Palerme', 'Catane', 'Bari', 'Rimini', 'Sorrente', 'Cagliari', 'Alghero', 'Positano'],
  grece: ['Athènes', 'Héraklion', 'La Canée', 'Rhodes', 'Corfou', 'Thessalonique', 'Réthymnon', 'Kos'],
  espagne: ['Barcelone', 'Valence', 'Málaga', 'Palma', 'Alicante', 'Benidorm', 'Marbella', 'Ibiza', 'Las Palmas de Gran Canaria'],
  portugal: ['Lisbonne', 'Porto', 'Faro', 'Lagos', 'Albufeira', 'Funchal', 'Cascais', 'Nazaré'],
  croatie: ['Split', 'Dubrovnik', 'Zadar', 'Pula', 'Rovinj', 'Makarska', 'Hvar'],
  montenegro: ['Budva', 'Herceg Novi', 'Ulcinj', 'Bar'],
  slovenie: ['Piran', 'Koper', 'Izola'],
  bulgarie: ['Varna', 'Bourgas', 'Nessebar', 'Sozopol'],
  roumanie: ['Constanța', 'Mangalia'],
  france: ['Nice', 'Marseille', 'Ajaccio', 'Bastia', 'Biarritz', 'Cannes', 'Saint-Tropez', 'Perpignan', 'Montpellier', 'Toulon'],
};
/** Ids of the places a visitor knows, in each country of `list` (ids are the same in every language). */
export function knownSpots(list: Spot[]): Set<string> {
  return new Set(countries('fr').filter((c) => list.some((s) => s.countryKey === c.key)).flatMap((c) => {
    const names = FAMOUS[c.key];
    const picked = names ? c.spots.filter((s) => names.includes(s.name)) : [];
    return (picked.length ? picked : [...c.spots].sort((a, b) => b.pop - a.pop).slice(0, 5)).map((s) => s.id);
  }));
}
