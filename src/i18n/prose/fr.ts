// Data-driven French copy. Rules: see .claude/skills/ecriture-humaine/SKILL.md.
// Sentences are only written when the data makes them worth saying, and openings vary per spot (deterministic hash).
import {
  anomaly, climateOf, latestSst, monthlyHistory, nearby, normalNow, normalOn, trend7, waterNow, average, averageNormal,
  byWaterTemp, placesNear, nearestCity, CURRENT_MONTH, CLIMATE_PERIOD, groupMonth, monthNormal, type Spot,
} from '../../lib/data';
import { PARENT_SEA, TIDAL_SEAS } from '../../lib/geo';
import { fr as t } from '../fr';
import { desc as D155 } from '../fit';
import { pick, monthsAbove, addDays, lastObserved, gearBand, feelBand, type Prose, type MonthGroup, type GroupKind } from './common';

const MONTHS = t.months;
const { atPlace, inPlace, cap } = t;
const deg = (v: number, d = 1) => `${t.num(v, d)}°`;
// Where the figure comes from: the model hour ("en ce moment") or a dated satellite measurement.
const asOf = (o: { model: boolean; date: string }) => (o.model ? 'en ce moment' : `d'après la mesure du ${t.monthDay(o.date)}`);
const abs = (v: number) => deg(Math.abs(v));
const plural = (n: number, one: string, many: string) => `${t.int(n)} ${n > 1 ? many : one}`;
const span = (idx: number[]) => t.monthSpan(idx.map((i) => MONTHS[i]));

/** "de la mi-octobre", "du début octobre", "de la fin octobre" */
const periodOf = (iso: string) => {
  const d = Number(iso.slice(8, 10)), m = MONTHS[Number(iso.slice(5, 7)) - 1];
  return d <= 10 ? `du début ${m}` : d <= 20 ? `de la mi-${m}` : `de la fin ${m}`;
};

/** What a water temperature feels like, several wordings per band so 3,500 pages don't all say the same thing. */
const FEEL = [
  [
    'Sans combinaison, la plupart des gens ressortent au bout de deux ou trois minutes.',
    "C'est une eau pour les habitués du froid. Les autres y trempent les pieds.",
    'Le souffle se coupe en entrant : sans combinaison, on ne reste pas longtemps.',
  ],
  [
    'On rentre en serrant les dents. Sans combinaison, une baignade dure rarement plus de dix minutes.',
    "Il faut un peu de courage pour y aller, et on ne s'y attarde pas.",
    "Baignable, mais courte : au bout de dix minutes, la plupart des gens ont froid.",
  ],
  [
    "Ça saisit à l'entrée, puis ça passe si on nage.",
    "L'entrée est un peu rude ; une fois dedans, on s'habitue.",
    'Fraîche mais baignable, surtout par une journée de soleil.',
  ],
  [
    'On entre sans trop hésiter et on peut rester un bon moment.',
    "Une eau où l'on se baigne sans y penser.",
    "Bonne pour nager, et assez douce pour rester une demi-heure.",
  ],
  [
    "On peut rester dans l'eau longtemps, enfants compris.",
    "On y reste aussi longtemps qu'on veut.",
    "Même les plus frileux y vont sans hésiter.",
  ],
  [
    'Presque tiède : elle ne rafraîchit plus beaucoup.',
    "C'est chaud, au point que l'eau ne rafraîchit plus vraiment.",
  ],
];
const feel = (w: number, seed: string) => pick(FEEL[feelBand(w)], seed + 'feel');

/** What to wear to stay a while in water at t °C, with its article ("une combinaison 4/3 mm"), or null if nothing. */
const GEAR = ['une combinaison 5/4 mm, avec chaussons et cagoule', 'une combinaison de 4/3 à 5/4 mm', 'une combinaison 4/3 mm', 'une combinaison 3/2 mm', 'un shorty ou un top néoprène', null];
const gear = (w: number) => GEAR[gearBand(w)];

/** Seasonal profile from 12 monthly normals, shared by spot and hub texts. */
function seasonSentence(months: number[], where: string, period: string, seed: string): string {
  const hi = months.indexOf(Math.max(...months)), lo = months.indexOf(Math.min(...months));
  const swing = months[hi] - months[lo];
  const warm = monthsAbove(months, 20);
  const parts: string[] = [];
  parts.push(pick([
    `Sur ${period}, l'eau ${where} est la plus chaude en ${MONTHS[hi]} (${deg(months[hi])} en moyenne) et la plus froide en ${MONTHS[lo]} (${deg(months[lo])}).`,
    `${cap(MONTHS[hi])} est le mois le plus chaud ${where}, avec ${deg(months[hi])} en moyenne sur ${period}. Au plus froid, en ${MONTHS[lo]}, on descend à ${deg(months[lo])}.`,
  ], seed));
  if (hi === 8) parts.push("Le pic arrive tard, en septembre : la mer continue de chauffer après le cœur de l'été.");
  if (swing < 5) parts.push(`L'écart entre l'hiver et l'été est faible ici, à peine ${deg(swing)}.`);
  else if (swing > 13) parts.push(pick([
    `Entre les deux, il y a ${deg(swing)} d'écart : c'est une mer qui change beaucoup avec les saisons.`,
    `Soit ${deg(swing)} de différence entre l'hiver et l'été.`,
    `${deg(swing)} d'écart d'une saison à l'autre, c'est beaucoup.`,
  ], seed + 'swing'));
  if (warm.length === 12) parts.push("L'eau reste au-dessus de 20° toute l'année en moyenne, ce qui est rare en Europe.");
  else if (warm.length) parts.push(`Pour une eau à plus de 20°, il faut venir ${span(warm)}.`);
  else parts.push(`Même en ${MONTHS[hi]}, la moyenne reste sous les 20° : ici, on se baigne dans une eau fraîche, ou en combinaison.`);
  return parts.join(' ');
}

// ---- "Autour de…": named beaches, ports, lighthouses (Wikidata) ----
const withArticle = (n: string) => {
  // "Plage du Lido" → "la plage du Lido"; local names (Spiaggia di…, Playa de…) are kept as they are.
  n = n.charAt(0).toUpperCase() + n.slice(1);
  if (/^(Grande|Petite) plage\b/i.test(n)) return `la ${n}`;
  const m = /^(Plage|Port|Phare|Île|Ile|Cap|Pointe|Anse|Crique|Calanque|Baie)\b(.*)$/i.exec(n);
  if (m && !/^ of\b/i.test(m[2])) {
    const w = m[1].toLowerCase();
    const art = /^(î|i)le$/.test(w) || w === 'anse' ? "l'" : ['plage', 'pointe', 'crique', 'calanque', 'baie'].includes(w) ? 'la ' : 'le ';
    return `${art}${w}${m[2]}`;
  }
  return n;
};
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`);

export const prose: Prose = {
  spotIntro(s) {
    const obs = latestSst(s);
    const cl = climateOf(s);
    const at = atPlace(s.name);
    const out: string[] = [];

    // 1. Today, against the seasonal normal.
    if (obs) {
      const w = deg(obs.value);
      const an = anomaly(s), n = normalNow(s);
      const per = periodOf(obs.date);
      let p: string;
      if (an == null || n == null) {
        p = `L'eau est à ${w} ${at} ${asOf(obs)}.`;
      } else if (Math.abs(an) < 0.5) {
        p = pick([
          `L'eau est à ${w} ${at}, pile dans la normale ${per} (${deg(n)}).`,
          `${cap(at)}, la mer est à ${w} ${asOf(obs)}. Rien d'inhabituel : la normale ${per} est de ${deg(n)}.`,
          `${w} ${at} ${asOf(obs)}, soit à peu près ce qu'on mesure d'habitude à cette date (${deg(n)}).`,
        ], s.id);
      } else {
        const warm = an > 0;
        const how = Math.abs(an) >= 3 ? (warm ? 'beaucoup plus chaude' : 'beaucoup plus froide') : Math.abs(an) >= 1.5 ? (warm ? 'nettement plus chaude' : 'nettement plus froide') : (warm ? 'un peu plus chaude' : 'un peu plus fraîche');
        p = pick([
          `L'eau est à ${w} ${at}, ${how} que d'habitude : la normale ${per} est de ${deg(n)}.`,
          `${cap(at)}, la mer est à ${w}. C'est ${abs(an)} ${warm ? 'de plus' : 'de moins'} que la normale ${per} (${deg(n)}).`,
          `${w} ${at} ${asOf(obs)}, alors qu'on tourne d'habitude autour de ${deg(n)} à cette période.`,
        ], s.id);
        if (Math.abs(an) >= 3) p += warm ? ' Un tel écart reste assez rare.' : ' Un écart pareil arrive surtout après plusieurs jours de vent fort.';
      }
      out.push(`${p} ${feel(obs.value, s.id)}`);
    }

    // 2. Last 7 days and last year, only when it says something.
    const extra: string[] = [];
    const tr = trend7(s);
    if (obs && tr != null) {
      const n0 = normalOn(s, addDays(obs.date, -7)), n1 = normalOn(s, obs.date);
      const expected = n0 != null && n1 != null ? n1 - n0 : 0;
      if (Math.abs(tr) < 0.3) extra.push("La température n'a presque pas bougé depuis une semaine.");
      else {
        extra.push(tr > 0
          ? pick([`Elle a pris ${abs(tr)} en sept jours.`, `En une semaine, elle a gagné ${abs(tr)}.`, `Elle monte : +${abs(tr)} depuis la semaine dernière.`], s.id + 'tr')
          : pick([`Elle a perdu ${abs(tr)} en sept jours.`, `En une semaine, elle a baissé de ${abs(tr)}.`, `Elle descend : ${abs(tr)} de moins que la semaine dernière.`], s.id + 'tr'));
        if (Math.sign(tr) !== Math.sign(expected) && Math.abs(expected) >= 0.2) {
          extra.push(tr > 0 ? `C'est à contre-courant de la saison : en ${MONTHS[CURRENT_MONTH]}, la mer perd normalement des degrés.` : `C'est inhabituel en ${MONTHS[CURRENT_MONTH]}, où l'eau se réchauffe en temps normal.`);
        } else if (tr <= -1.5) {
          extra.push("Une baisse aussi rapide suit souvent un coup de vent qui a brassé l'eau de surface.");
        }
      }
    }
    const lastYear = monthlyHistory(s, 13).find((h) => Number(h.month.slice(5)) - 1 === CURRENT_MONTH);
    if (lastYear && obs) {
      const d = obs.value - lastYear.avg;
      const y = lastYear.month.slice(0, 4), m = MONTHS[CURRENT_MONTH];
      extra.push(Math.abs(d) < 0.5
        ? pick([`En ${m} ${y}, l'eau était à ${deg(lastYear.avg)} en moyenne, à peu près comme cette année.`, `L'an dernier à la même époque, on était au même niveau (${deg(lastYear.avg)} en moyenne sur ${m}).`], s.id + 'ly')
        : pick([
          `En ${m} ${y}, l'eau était à ${deg(lastYear.avg)} en moyenne sur le mois (entre ${deg(lastYear.min)} et ${deg(lastYear.max)}).`,
          `L'an dernier, ${m} s'était terminé sur une moyenne de ${deg(lastYear.avg)}, ${d > 0 ? 'moins' : 'plus'} qu'aujourd'hui.`,
          `Pour comparer : ${deg(lastYear.avg)} en moyenne en ${m} ${y}.`,
        ], s.id + 'ly'));
    }
    if (extra.length) out.push(extra.join(' '));

    // 3. Season profile.
    if (cl) out.push(seasonSentence(cl.months, at, cl.period, s.id + 'season'));

    // 4. Neighbours: only name the ones that actually differ.
    const base = s.name.split(/[ -]/)[0];
    const nb = nearby(s, 10).filter((x) => x.km >= 4 && x.km <= 40 && !x.name.startsWith(base)).map((x) => ({ ...x, w: waterNow(x) })).filter((x) => x.w != null) as (Spot & { km: number; w: number })[];
    if (obs && nb.length) {
      const warmer = nb.filter((x) => x.w - obs.value >= 0.5).sort((a, b) => b.w - a.w)[0];
      const colder = nb.filter((x) => obs.value - x.w >= 0.5).sort((a, b) => a.w - b.w)[0];
      if (!warmer && !colder) {
        const two = nb.slice(0, 2);
        const names = two.map((x) => x.name).join(' et ');
        const withKm = two.map((x) => `${x.name} (${x.km} km)`).join(' et ');
        const are = two.length > 1 ? 'sont' : 'est';
        out.push(pick([
          `${names} ${are} au même niveau, à quelques dixièmes près.`,
          `Pas la peine de changer de plage pour trouver plus chaud : ${withKm} ${are} à la même température.`,
          `Autour, ${withKm} ${two.length > 1 ? 'affichent' : 'affiche'} la même valeur. À quelques kilomètres près, c'est la même eau.`,
          `Même chose ${atPlace(two[0].name)}, à ${two[0].km} km.`,
        ], s.id + 'nb'));
      } else {
        const bits: string[] = [];
        if (warmer) bits.push(`Pour un peu plus chaud, ${warmer.name} (${warmer.km} km) est à ${deg(warmer.w)}.`);
        if (colder) bits.push(`${warmer ? 'À l\'inverse, ' : ''}${colder.name}, à ${colder.km} km, n'est qu'à ${deg(colder.w)}.`);
        out.push(bits.join(' '));
      }
    }
    return out;
  },

  spotVerdict(s) {
    const w = waterNow(s);
    if (w == null) return 'Pas de donnée récente pour ce point.';
    const label = t.comfort(w).label;
    const an = anomaly(s), tr = trend7(s);
    let v = an == null || Math.abs(an) < 0.5
      ? `${label}, et normale pour la saison.`
      : `${label}, ${Math.abs(an) >= 1.5 ? 'nettement' : 'un peu'} ${an > 0 ? 'plus chaude' : 'plus froide'} que d'habitude.`;
    if (tr != null && Math.abs(tr) >= 0.5) v += tr > 0 ? ` Elle a pris ${abs(tr)} en une semaine.` : ` Elle a perdu ${abs(tr)} en une semaine.`;
    return v;
  },

  spotFaq(s) {
    const obs = latestSst(s);
    const cl = climateOf(s);
    const at = atPlace(s.name);
    const faq: { q: string; a: string }[] = [];
    if (obs) {
      const w = obs.value;
      faq.push({
        q: `Quelle est la température de l'eau ${at} aujourd'hui ?`,
        a: `${deg(w)} ${asOf(obs)}. ${feel(w, s.id + 'faq')}`,
      });
      const suit = gear(w)?.replace(/^une combinaison (de )?/, '') ?? '';
      faq.push({
        q: `Faut-il une combinaison pour se baigner ${at} ?`,
        a: w >= 22
          ? `Non, pas à ${deg(w)}. Un lycra peut servir contre le soleil, c'est tout.`
          : w >= 19
            ? `Pas vraiment. À ${deg(w)}, la plupart des gens s'en passent ; un shorty ou un top néoprène aide si vous restez longtemps dans l'eau, en snorkeling par exemple.`
            : w >= 13
              ? `Oui, si vous comptez rester plus de quelques minutes : à ${deg(w)}, prévoyez une ${suit}. Les habitués de l'eau froide s'en passent pour une baignade courte.`
              : `Oui. À ${deg(w)}, il faut une ${suit}, sauf pour une immersion de quelques instants.`,
      });
    }
    if (cl) {
      const m = cl.months;
      const order = m.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
      const [first, second] = order;
      faq.push({
        q: `Quand l'eau est-elle la plus chaude ${at} ?`,
        a: `En ${MONTHS[first[1]]}, avec ${deg(first[0])} en moyenne sur ${cl.period}. `
          + (first[0] - second[0] <= 1 ? `${cap(MONTHS[second[1]])} suit de près (${deg(second[0])}).` : `Ensuite vient ${MONTHS[second[1]]}, à ${deg(second[0])}.`),
      });
      const ok = monthsAbove(m, 18), warm = monthsAbove(m, 20);
      faq.push({
        q: `Quand se baigner ${at} ?`,
        a: ok.length === 12
          ? `Toute l'année, si 18° vous suffisent : la moyenne ne descend pas en dessous. ${warm.length ? `Pour plus de 20°, venez ${span(warm)}.` : ''}`.trim()
          : ok.length
            ? `L'eau passe 18° en moyenne ${span(ok)}.${warm.length ? ` Pour une eau vraiment agréable, au-dessus de 20°, c'est ${span(warm)}.` : ` Elle n'atteint pas 20° en moyenne, même en ${MONTHS[first[1]]}.`}`
            : `L'eau reste sous 18° en moyenne toute l'année. Le meilleur moment, c'est ${MONTHS[first[1]]} (${deg(first[0])}), et même là une combinaison n'est pas de trop.`,
      });
    }
    return faq;
  },

  spotDescription(s) {
    // Meta description: the figure and the keyword first, no date (the page shows the current value as "now").
    const obs = latestSst(s), an = anomaly(s), at = atPlace(s.name);
    const region = s.region !== s.name ? ` (${s.region})` : '';
    if (!obs) return D155(`Température de la mer ${at}${region} : prévisions à 7 jours et normales mois par mois.`);
    const vs = an != null && Math.abs(an) >= 0.5 ? `${abs(an)} ${an > 0 ? 'au-dessus' : 'en dessous'} de la normale` : 'dans la normale de saison';
    const head = (r: string) => `Température de la mer ${at}${r} aujourd'hui : ${deg(obs.value)}, ${vs}.`;
    return D155(
      `${head(region)} Prévisions à 7 jours, 60 derniers jours et normales mois par mois.`,
      `${head('')} Prévisions à 7 jours, 60 derniers jours et normales mois par mois.`,
      `${head('')} Prévisions à 7 jours et normales mois par mois.`,
      head(''),
    );
  },


  hubIntro(spots, where, seed, months, period) {
    const out: string[] = [];
    const ranked = byWaterTemp(spots).filter((s) => s.water != null) as (Spot & { water: number })[];
    const avg = average(spots), n = averageNormal(spots);
    const date = ranked.length ? latestSst(ranked[0])?.date : undefined;
    if (avg != null && ranked.length) {
      let p = `L'eau est à ${deg(avg)} en moyenne ${where} aujourd'hui, sur ${plural(ranked.length, 'point de mesure', 'points de mesure')}.`;
      if (n != null && date) {
        const an = avg - n;
        p += Math.abs(an) < 0.5
          ? ` C'est la normale ${periodOf(date)}.`
          : ` C'est ${abs(an)} ${an > 0 ? 'de plus' : 'de moins'} que la normale ${periodOf(date)} (${deg(n)}).`;
      }
      out.push(p);
      if (ranked.length > 2) {
        const hot = ranked[0], cold = ranked.at(-1)!;
        const gap = hot.water - cold.water;
        const warmer = ranked.filter((s) => (anomaly(s) ?? 0) >= 0.5).length;
        const colder = ranked.filter((s) => (anomaly(s) ?? 0) <= -0.5).length;
        const bits = [gap >= 3
          ? `D'un bout à l'autre, l'écart est grand : ${deg(hot.water)} ${atPlace(hot.name)}, ${deg(cold.water)} seulement ${atPlace(cold.name)}.`
          : `Les écarts sont faibles d'un endroit à l'autre, de ${deg(cold.water)} ${atPlace(cold.name)} à ${deg(hot.water)} ${atPlace(hot.name)}.`];
        if (warmer > ranked.length * 0.7) bits.push(`Presque partout, la mer est plus chaude que d'habitude.`);
        else if (colder > ranked.length * 0.7) bits.push(`Presque partout, la mer est plus froide que d'habitude.`);
        else if (warmer && colder) bits.push(`${plural(warmer, 'lieu est', 'lieux sont')} au-dessus de la normale, ${colder} en dessous.`);
        out.push(bits.join(' '));
      }
    }
    if (months && period) {
      // Mixed coasts (France = Brittany + Riviera): an average season would mislead, give the real range instead.
      const hi = months.indexOf(Math.max(...months));
      const peak = spots.map((s) => ({ s, v: climateOf(s)?.months[hi] })).filter((x): x is { s: Spot; v: number } => x.v != null).sort((x, y) => x.v - y.v);
      const lo = peak[0], top = peak.at(-1);
      if (lo && top && top.v - lo.v > 4) {
        out.push(`Au plus chaud de l'année, en ${MONTHS[hi]}, la moyenne ${period} va de ${deg(lo.v)} ${atPlace(lo.s.name)} à ${deg(top.v)} ${atPlace(top.s.name)}. `
          + `La bonne période pour se baigner dépend donc beaucoup de l'endroit, et chaque page de ville donne la sienne.`);
      } else out.push(seasonSentence(months, where, period, seed));
    }
    return out;
  },

  aroundText(s) {
    const at = atPlace(s.name);
    const stem = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().slice(0, 4);
    const near = placesNear(s, 8).filter((p) => !/\d/.test(p.n)
      // Not the island the town is on ("Rhodos" around Rhodes).
      && !(p.t === 'island' && (stem(p.n) === stem(s.name) || stem(p.n) === stem(s.region))));
    const out: string[] = [];

    const beaches = near.filter((p) => p.t === 'beach' || p.t === 'cove' || p.t === 'calanque');
    if (beaches.length >= 2) {
      const named = beaches.slice(0, 4).map((b) => `${withArticle(b.n)} (${b.km} km)`);
      out.push(pick([
        `${cap(at)} et dans un rayon de 8 km, on compte ${beaches.length} plages et criques qui portent un nom, dont ${list(named)}.`,
        `Les plages ne manquent pas ${t.around(s.name)} : ${list(named)}${beaches.length > 4 ? `, et ${beaches.length - 4} autres à moins de 8 km` : ''}.`,
      ], s.id + 'beach'));
    } else if (beaches.length === 1) {
      out.push(`La plage la plus proche qui porte un nom est ${withArticle(beaches[0].n)}, à ${beaches[0].km} km.`);
    }

    const sea: string[] = [];
    const port = near.find((p) => p.t === 'marina' || p.t === 'port');
    if (port) sea.push(`${withArticle(port.n)}${port.km > 1 ? ` à ${port.km} km` : ''}`);
    const light = near.find((p) => p.t === 'lighthouse');
    if (light) sea.push(`${withArticle(light.n)}${light.km > 1 ? ` à ${light.km} km` : ''}`);
    const cape = near.find((p) => p.t === 'cape');
    if (cape) sea.push(withArticle(cape.n));
    const isle = near.find((p) => p.t === 'island');
    if (isle) sea.push(`${withArticle(isle.n)}, au large`);
    if (sea.length) out.push(`Côté mer, il y a ${beaches.length ? 'aussi ' : ''}${list(sea)}.`);

    // Practical bits that depend on the sea and the season.
    const practical: string[] = [];
    const city = s.pop < 100_000 ? nearestCity(s) : null;
    if (city) practical.push(`La grande ville la plus proche est ${city.name}, à ${city.km} km.`);
    if (TIDAL_SEAS.includes(s.sea)) {
      practical.push(s.countryKey === 'france'
        ? "Ici, la marée compte : regardez les horaires avant de vous baigner, et pour la pêche à pied, respectez les tailles minimales et les zones autorisées."
        : 'Ici, la marée compte : regardez les horaires avant de vous baigner ou de partir à pied sur le sable.');
    } else if (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee' || s.sea === 'mer-noire') {
      practical.push("La marée est presque nulle : le niveau de l'eau ne bouge que de quelques centimètres dans la journée.");
    }
    const cl = climateOf(s);
    if (cl) {
      const warm = cl.months.map((v, i) => [v, i] as const).filter(([v]) => v >= 21).map(([, i]) => MONTHS[i]);
      const clear = s.sea !== 'mer-noire' && (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee');
      if (warm.length) {
        practical.push(clear
          ? `De ${warm[0]} à ${warm.at(-1)}, l'eau dépasse 21° en moyenne : c'est la période pour le masque et le tuba sans combinaison.`
          : `De ${warm[0]} à ${warm.at(-1)}, l'eau dépasse 21° en moyenne, assez pour le paddle ou le kayak sans combinaison.`);
      } else if (TIDAL_SEAS.includes(s.sea)) {
        practical.push("L'eau reste fraîche même en été : pour rester longtemps dedans, mieux vaut une combinaison.");
      }
    }
    if (practical.length) out.push(practical.join(' '));
    return out;
  },

  monthIntro(spots, i, where, seed, groups: MonthGroup[] = [], kind: GroupKind = 'country') {
    const g = groupMonth(spots, i);
    if (!g) return [];
    const all = Array.from({ length: 12 }, (_, k) => groupMonth(spots, k)!.avg);
    const hi = all.indexOf(Math.max(...all)), lo = all.indexOf(Math.min(...all));
    const m = MONTHS[i], prev = (i + 11) % 12, next = (i + 1) % 12;
    const out: string[] = [];

    // 1. The figure, and where the month sits in the year.
    let p = pick([
      `En ${m}, l'eau est à ${deg(g.avg)} en moyenne ${where} (moyenne ${CLIMATE_PERIOD} sur ${t.int(g.n)} ${g.n > 1 ? 'points' : 'point'} de mesure).`,
      `${cap(where)}, la mer tourne autour de ${deg(g.avg)} en ${m} : c'est la moyenne ${CLIMATE_PERIOD} de nos ${t.int(g.n)} ${g.n > 1 ? 'points' : 'point'} de mesure.`,
    ], seed + i);
    const dPrev = g.avg - all[prev], dNext = all[next] - g.avg;
    if (i === hi) p += ` C'est le mois le plus chaud de l'année${dNext <= -0.5 ? `, et la baisse commence dès ${MONTHS[next]}` : ''}.`;
    else if (i === lo) p += ` C'est le mois le plus froid de l'année.`;
    else if (Math.abs(dPrev) >= 0.5) {
      p += dPrev > 0 ? ` L'eau a gagné ${abs(dPrev)} depuis ${MONTHS[prev]}` : ` Elle a perdu ${abs(dPrev)} depuis ${MONTHS[prev]}`;
      p += Math.abs(dNext) >= 0.5 ? (dNext > 0 ? ` et prendra encore ${abs(dNext)} en ${MONTHS[next]}.` : ` et en perdra encore ${abs(dNext)} en ${MONTHS[next]}.`) : '.';
      if (hi === next || hi === (i + 2) % 12) p += ` Le pic arrive en ${MONTHS[hi]} (${deg(all[hi])}).`;
    } else p += ` C'est à peu près comme en ${MONTHS[prev]}.`;
    out.push(p);

    // 2. How much it varies from one place to another.
    const warm = spots.filter((s) => (monthNormal(s, i) ?? 0) >= 20).length;
    const share = Math.round((warm / g.n) * 100);
    let q = g.max - g.min >= 3
      ? `D'un endroit à l'autre, l'écart est grand : ${deg(g.min)} ${atPlace(g.coldest.name)}, ${deg(g.max)} ${atPlace(g.warmest.name)}.`
      : `D'un endroit à l'autre, ça change peu : de ${deg(g.min)} ${atPlace(g.coldest.name)} à ${deg(g.max)} ${atPlace(g.warmest.name)}.`;
    if (warm === 0) q += ` Nulle part l'eau n'atteint 20° en moyenne ce mois-là.`;
    else if (warm === g.n) q += ` Partout, elle dépasse 20°.`;
    else if (g.n >= 5) q += ` ${share >= 1 ? share : '<1'} % des lieux ont une eau à 20° ou plus.`;
    out.push(q);

    // 3. Which areas are warmest and coldest.
    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 3) {
      const [a, b, c] = ranked, z = ranked.at(-1)!;
      out.push(kind === 'country'
        ? `L'eau la plus chaude est ${inPlace(a.name)} (${deg(a.avg)}), puis ${inPlace(b.name)} (${deg(b.avg)}) et ${inPlace(c.name)} (${deg(c.avg)}). `
          + `À l'opposé, ${inPlace(z.name)}, la moyenne reste à ${deg(z.avg)}.`
        : `Les régions les plus chaudes sont ${a.name} (${deg(a.avg)}), ${b.name} (${deg(b.avg)}) et ${c.name} (${deg(c.avg)}). La plus fraîche est ${z.name}, à ${deg(z.avg)}.`);
    }

    // 4. What it means in the water, and how the last year compared.
    // A "what it feels like" line only makes sense when the average describes most places.
    const bits = g.max - g.min <= 8 ? [feel(g.avg, seed + m)] : [];
    const cold = gear(g.min);
    if (g.max - g.min >= 3 && cold) bits.push(`${cap(atPlace(g.coldest.name))}, le point le plus froid, il faut ${cold} pour rester un moment dans l'eau.`);
    const last = lastObserved(spots, i);
    if (last) {
      const d = last.avg - g.avg, y = last.month.slice(0, 4);
      bits.push(Math.abs(d) < 0.5
        ? `En ${m} ${y}, nos relevés ont donné ${deg(last.avg)} en moyenne, dans la normale.`
        : `En ${m} ${y}, nos relevés ont donné ${deg(last.avg)} en moyenne, ${abs(d)} ${d > 0 ? 'de plus' : 'de moins'} que la normale.`);
    }
    out.push(bits.join(' '));
    return out;
  },

  monthFaq(spots, i, where, subject, groups: MonthGroup[] = [], kind: GroupKind = 'country') {
    const g = groupMonth(spots, i);
    if (!g) return [];
    const m = MONTHS[i];
    const all = Array.from({ length: 12 }, (_, k) => groupMonth(spots, k)!.avg);
    const hi = all.indexOf(Math.max(...all)), lo = all.indexOf(Math.min(...all));
    const out = [{
      q: `Quelle est la température ${subject} en ${m} ?`,
      a: `${deg(g.avg)} en moyenne sur ${CLIMATE_PERIOD}, de ${deg(g.min)} ${atPlace(g.coldest.name)} à ${deg(g.max)} ${atPlace(g.warmest.name)}.`,
    }];
    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 2) out.push({
      q: `Où l'eau est-elle la plus chaude ${where} en ${m} ?`,
      a: `${kind === 'country' ? cap(inPlace(ranked[0].name)) : ranked[0].name}, avec ${deg(ranked[0].avg)} en moyenne, puis ${kind === 'country' ? inPlace(ranked[1].name) : ranked[1].name} (${deg(ranked[1].avg)}). Le lieu le plus chaud de nos relevés est ${g.warmest.name} (${deg(g.max)}).`,
    });
    const suit = gear(g.avg);
    out.push({
      q: `Faut-il une combinaison ${where} en ${m} ?`,
      a: !suit
        ? `En général non : à ${deg(g.avg)} en moyenne, on se baigne sans.${g.min < 19 ? ` Sauf ${atPlace(g.coldest.name)}, où l'eau descend à ${deg(g.min)}.` : ''}`
        : `Pour nager longtemps, oui. À ${deg(g.avg)} en moyenne, prévoyez ${suit}.${g.max >= 22 ? ` Les plus frileux peuvent aussi viser ${g.warmest.name}, à ${deg(g.max)}.` : ''}`,
    });
    out.push({
      q: `Quel est le mois où l'eau est la plus chaude ${where} ?`,
      a: `${cap(MONTHS[hi])}, avec ${deg(all[hi])} en moyenne. Le plus froid est ${MONTHS[lo]} (${deg(all[lo])}).`,
    });
    return out;
  },
};
