// Shared helpers for the data-driven prose of every language (src/i18n/prose/<lang>.ts).
import { groupHistory, type Spot } from '../../lib/data';

/** Deterministic choice: the same page gets the same wording at every build, neighbouring pages get different ones. */
export const pick = <T,>(arr: T[], seed: string) => {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return arr[h % arr.length];
};

/** Longest run of consecutive months (wrapping over the year) where the normal is ≥ t, as month indexes. */
export function monthsAbove(months: number[], t: number): number[] {
  const ok = months.map((v) => v >= t);
  if (ok.every(Boolean)) return Array.from({ length: 12 }, (_, i) => i);
  const start = ok.findIndex((v, i) => v && !ok[(i + 11) % 12]);
  if (start < 0) return [];
  const out: number[] = [];
  for (let i = start; ok[i % 12] && out.length < 12; i++) out.push(i % 12);
  return out;
}

export const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86400_000).toISOString().slice(0, 10);

/** Most recent observed monthly average for month i over a group. */
export function lastObserved(list: Spot[], i: number) {
  const mm = String(i + 1).padStart(2, '0');
  return groupHistory(list, 26).history.find((h) => h.month.endsWith(`-${mm}`)) ?? null;
}

/** Wetsuit band for a water temperature: 0 = 5/4 mm + boots and hood … 4 = shorty, 5 = nothing. */
export const gearBand = (t: number) => (t < 10 ? 0 : t < 13 ? 1 : t < 16 ? 2 : t < 19 ? 3 : t < 22 ? 4 : 5);

/** Comfort band: 0 very cold (< 14°) … 5 hot (≥ 26°). */
export const feelBand = (t: number) => (t < 14 ? 0 : t < 17 ? 1 : t < 20 ? 2 : t < 23 ? 3 : t < 26 ? 4 : 5);

/**
 * Wikidata gives French labels first, even for foreign places ("Port de Naples", "Phare de Shoreham"). On English, German
 * and Italian pages those are dropped outside France, where the local name would be expected.
 */
const FRENCH_LABEL = /^(Plage|Phare|Île|Îlot|Ile|Pointe|Anse|Baie|Calanque|Crique|Golfe|Presqu'île|Cap|Port|Môle)\s+(de|du|des|d'|de la|de l')\b|^(Plage|Phare|Île|Îlot|Anse|Calanque|Crique)\b/i;
export const readableHere = (name: string, countryKey: string) => countryKey === 'france' || !FRENCH_LABEL.test(name);

export type Faq = { q: string; a: string }[];
export type MonthGroup = { name: string; avg: number | null };
/** Countries read well with a preposition ("en Espagne"); regional admin names often don't, so they are listed bare. */
export type GroupKind = 'country' | 'region';

export interface Prose {
  spotIntro(s: Spot): string[];
  spotVerdict(s: Spot): string;
  spotFaq(s: Spot): Faq;
  spotDescription(s: Spot): string;
  hubIntro(list: Spot[], where: string, seed: string, months?: number[] | null, period?: string): string[];
  aroundText(s: Spot): string[];
  monthIntro(list: Spot[], i: number, where: string, seed: string, groups?: MonthGroup[], kind?: GroupKind): string[];
  monthFaq(list: Spot[], i: number, where: string, subject: string, groups?: MonthGroup[], kind?: GroupKind): Faq;
}
