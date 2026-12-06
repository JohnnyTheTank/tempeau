// Data-driven English copy. Same logic as prose/fr.ts, written for English readers (plain, factual, no brochure words).
import {
  anomaly, climateOf, latestSst, monthlyHistory, nearby, normalNow, normalOn, trend7, waterNow, average, averageNormal,
  byWaterTemp, placesNear, nearestCity, CURRENT_MONTH, CLIMATE_PERIOD, groupMonth, monthNormal, type Spot,
} from '../../lib/data';
import { PARENT_SEA, TIDAL_SEAS } from '../../lib/geo';
import { en as t } from '../en';
import { desc as D155 } from '../fit';
import { pick, monthsAbove, addDays, lastObserved, gearBand, feelBand, readableHere, type Prose, type MonthGroup, type GroupKind } from './common';

const MONTHS = t.months;
const { atPlace, inPlace, cap } = t;
const deg = (v: number, d = 1) => `${t.num(v, d)}°`;
// Where the figure comes from: the model hour ("right now") or a dated satellite reading.
const asOf = (o: { model: boolean; date: string }) => (o.model ? 'right now' : `according to the reading of ${t.monthDay(o.date)}`);
const abs = (v: number) => deg(Math.abs(v));
const plural = (n: number, one: string, many: string) => `${t.int(n)} ${n === 1 ? one : many}`;
const span = (idx: number[]) => t.monthSpan(idx.map((i) => MONTHS[i]));

/** "early October", "mid-October", "late October" */
const periodOf = (iso: string) => {
  const d = Number(iso.slice(8, 10)), m = MONTHS[Number(iso.slice(5, 7)) - 1];
  return d <= 10 ? `early ${m}` : d <= 20 ? `mid-${m}` : `late ${m}`;
};

const FEEL = [
  [
    'Without a wetsuit, most people are out again after two or three minutes.',
    'This is water for cold-water regulars. Everyone else dips their toes.',
    "It knocks the breath out of you: without a wetsuit, you won't stay long.",
  ],
  [
    "You go in gritting your teeth. Without a wetsuit, a swim rarely lasts more than ten minutes.",
    "It takes some nerve to get in, and nobody hangs about.",
    'Swimmable, but short: after ten minutes most people are cold.',
  ],
  [
    "It's a shock at first, then fine once you start swimming.",
    'Getting in is a bit rough; once you are in, you get used to it.',
    'Cool but swimmable, especially on a sunny day.',
  ],
  [
    'You get in without much fuss and can stay a good while.',
    "Water you swim in without thinking about it.",
    'Good for a proper swim, and mild enough to stay in for half an hour.',
  ],
  [
    'You can stay in for ages, children included.',
    'You can stay in as long as you like.',
    'Even people who hate cold water go straight in.',
  ],
  [
    "Almost tepid: it doesn't cool you down much any more.",
    'Warm enough that a swim no longer really cools you off.',
  ],
];
const feel = (w: number, seed: string) => pick(FEEL[feelBand(w)], seed + 'feel');

/** What to wear to stay in a while at t °C, or null if nothing. */
const GEAR = ['a 5/4 mm wetsuit with boots and a hood', 'a 4/3 to 5/4 mm wetsuit', 'a 4/3 mm wetsuit', 'a 3/2 mm wetsuit', 'a shorty or a neoprene top', null];
const gear = (w: number) => GEAR[gearBand(w)];

function seasonSentence(months: number[], where: string, period: string, seed: string): string {
  const hi = months.indexOf(Math.max(...months)), lo = months.indexOf(Math.min(...months));
  const swing = months[hi] - months[lo];
  const warm = monthsAbove(months, 20);
  const parts: string[] = [];
  parts.push(pick([
    `Over ${period}, the water ${where} was warmest in ${MONTHS[hi]} (${deg(months[hi])} on average) and coldest in ${MONTHS[lo]} (${deg(months[lo])}).`,
    `${MONTHS[hi]} is the warmest month ${where}, at ${deg(months[hi])} on average over ${period}. At its coldest, in ${MONTHS[lo]}, it drops to ${deg(months[lo])}.`,
  ], seed));
  if (hi === 8) parts.push('The peak comes late, in September: the sea keeps warming after midsummer.');
  if (swing < 5) parts.push(`The gap between winter and summer is small here, barely ${deg(swing)}.`);
  else if (swing > 13) parts.push(pick([
    `That's a ${deg(swing)} swing: this sea changes a lot with the seasons.`,
    `A difference of ${deg(swing)} between winter and summer.`,
    `${deg(swing)} from one season to the other is a lot.`,
  ], seed + 'swing'));
  if (warm.length === 12) parts.push('The water stays above 20° all year on average, which is rare in Europe.');
  else if (warm.length) parts.push(`For water above 20°, come ${span(warm)}.`);
  else parts.push(`Even in ${MONTHS[hi]} the average stays below 20°: here you swim in cool water, or in a wetsuit.`);
  return parts.join(' ');
}

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

export const prose: Prose = {
  spotIntro(s) {
    const obs = latestSst(s);
    const cl = climateOf(s);
    const at = atPlace(s.name);
    const out: string[] = [];

    if (obs) {
      const w = deg(obs.value);
      const an = anomaly(s), n = normalNow(s);
      const per = periodOf(obs.date);
      let p: string;
      if (an == null || n == null) {
        p = `The water is ${w} ${at} ${asOf(obs)}.`;
      } else if (Math.abs(an) < 0.5) {
        p = pick([
          `The water is ${w} ${at}, right on the normal for ${per} (${deg(n)}).`,
          `${cap(at)}, the sea is ${w} ${asOf(obs)}. Nothing unusual: the normal for ${per} is ${deg(n)}.`,
          `${w} ${at} ${asOf(obs)}, about what you'd usually see at this time of year (${deg(n)}).`,
        ], s.id);
      } else {
        const warm = an > 0;
        const how = Math.abs(an) >= 3 ? (warm ? 'much warmer' : 'much colder') : Math.abs(an) >= 1.5 ? (warm ? 'clearly warmer' : 'clearly colder') : (warm ? 'a little warmer' : 'a little cooler');
        p = pick([
          `The water is ${w} ${at}, ${how} than usual: the normal for ${per} is ${deg(n)}.`,
          `${cap(at)}, the sea is ${w}. That's ${abs(an)} ${warm ? 'above' : 'below'} the normal for ${per} (${deg(n)}).`,
          `${w} ${at} ${asOf(obs)}, when it's usually around ${deg(n)} at this time of year.`,
        ], s.id);
        if (Math.abs(an) >= 3) p += warm ? ' A gap that big is fairly rare.' : ' A drop like this mostly follows several days of strong wind.';
      }
      out.push(`${p} ${feel(obs.value, s.id)}`);
    }

    const extra: string[] = [];
    const tr = trend7(s);
    if (obs && tr != null) {
      const n0 = normalOn(s, addDays(obs.date, -7)), n1 = normalOn(s, obs.date);
      const expected = n0 != null && n1 != null ? n1 - n0 : 0;
      if (Math.abs(tr) < 0.3) extra.push('The temperature has hardly moved in a week.');
      else {
        extra.push(tr > 0
          ? pick([`It has gained ${abs(tr)} in seven days.`, `In a week, it has risen by ${abs(tr)}.`, `It's going up: +${abs(tr)} since last week.`], s.id + 'tr')
          : pick([`It has lost ${abs(tr)} in seven days.`, `In a week, it has dropped by ${abs(tr)}.`, `It's going down: ${abs(tr)} less than last week.`], s.id + 'tr'));
        if (Math.sign(tr) !== Math.sign(expected) && Math.abs(expected) >= 0.2) {
          extra.push(tr > 0 ? `That goes against the season: in ${MONTHS[CURRENT_MONTH]} the sea normally loses heat.` : `That's unusual for ${MONTHS[CURRENT_MONTH]}, when the water normally warms up.`);
        } else if (tr <= -1.5) {
          extra.push('A drop this fast often follows a blow that has stirred up the surface water.');
        }
      }
    }
    const lastYear = monthlyHistory(s, 13).find((h) => Number(h.month.slice(5)) - 1 === CURRENT_MONTH);
    if (lastYear && obs) {
      const d = obs.value - lastYear.avg;
      const y = lastYear.month.slice(0, 4), m = MONTHS[CURRENT_MONTH];
      extra.push(Math.abs(d) < 0.5
        ? pick([`In ${m} ${y} the water averaged ${deg(lastYear.avg)}, much the same as this year.`, `This time last year it was at the same level (${deg(lastYear.avg)} on average over ${m}).`], s.id + 'ly')
        : pick([
          `In ${m} ${y} the water averaged ${deg(lastYear.avg)} over the month (between ${deg(lastYear.min)} and ${deg(lastYear.max)}).`,
          `Last year, ${m} ended with an average of ${deg(lastYear.avg)}, ${d > 0 ? 'less' : 'more'} than today.`,
          `For comparison: ${deg(lastYear.avg)} on average in ${m} ${y}.`,
        ], s.id + 'ly'));
    }
    if (extra.length) out.push(extra.join(' '));

    if (cl) out.push(seasonSentence(cl.months, at, cl.period, s.id + 'season'));

    const base = s.name.split(/[ -]/)[0];
    const nb = nearby(s, 10).filter((x) => x.km >= 4 && x.km <= 40 && !x.name.startsWith(base)).map((x) => ({ ...x, w: waterNow(x) })).filter((x) => x.w != null) as (Spot & { km: number; w: number })[];
    if (obs && nb.length) {
      const warmer = nb.filter((x) => x.w - obs.value >= 0.5).sort((a, b) => b.w - a.w)[0];
      const colder = nb.filter((x) => obs.value - x.w >= 0.5).sort((a, b) => a.w - b.w)[0];
      if (!warmer && !colder) {
        const two = nb.slice(0, 2);
        const names = two.map((x) => x.name).join(' and ');
        const withKm = two.map((x) => `${x.name} (${x.km} km)`).join(' and ');
        const are = two.length > 1 ? 'are' : 'is';
        out.push(pick([
          `${names} ${are} at the same level, give or take a few tenths.`,
          `No point moving beaches to find warmer water: ${withKm} ${are} at the same temperature.`,
          `Nearby, ${withKm} ${two.length > 1 ? 'show' : 'shows'} the same value. A few kilometres apart, it's the same water.`,
          `Same ${atPlace(two[0].name)}, ${two[0].km} km away.`,
        ], s.id + 'nb'));
      } else {
        const bits: string[] = [];
        if (warmer) bits.push(`For slightly warmer water, ${warmer.name} (${warmer.km} km) is at ${deg(warmer.w)}.`);
        if (colder) bits.push(`${warmer ? 'On the other hand, ' : ''}${colder.name}, ${colder.km} km away, is only ${deg(colder.w)}.`);
        out.push(bits.join(' '));
      }
    }
    return out;
  },

  spotVerdict(s) {
    const w = waterNow(s);
    if (w == null) return 'No recent data for this spot.';
    const label = t.comfort(w).label;
    const an = anomaly(s), tr = trend7(s);
    let v = an == null || Math.abs(an) < 0.5
      ? `${label}, and normal for the season.`
      : `${label}, ${Math.abs(an) >= 1.5 ? 'clearly' : 'a little'} ${an > 0 ? 'warmer' : 'colder'} than usual.`;
    if (tr != null && Math.abs(tr) >= 0.5) v += tr > 0 ? ` Up ${abs(tr)} in a week.` : ` Down ${abs(tr)} in a week.`;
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
        q: `What is the sea temperature ${at} today?`,
        a: `${deg(w)} ${asOf(obs)}. ${feel(w, s.id + 'faq')}`,
      });
      faq.push({
        q: `Do you need a wetsuit to swim ${at}?`,
        a: w >= 22
          ? `No, not at ${deg(w)}. A rash vest helps against the sun, that's all.`
          : w >= 19
            ? `Not really. At ${deg(w)} most people do without; a shorty or a neoprene top helps if you stay in a long time, snorkelling for example.`
            : w >= 13
              ? `Yes, if you plan to stay in for more than a few minutes: at ${deg(w)}, take ${gear(w)}. Cold-water regulars go without for a short dip.`
              : `Yes. At ${deg(w)} you need ${gear(w)}, except for a quick plunge.`,
      });
    }
    if (cl) {
      const m = cl.months;
      const order = m.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
      const [first, second] = order;
      faq.push({
        q: `When is the sea warmest ${at}?`,
        a: `In ${MONTHS[first[1]]}, at ${deg(first[0])} on average over ${cl.period}. `
          + (first[0] - second[0] <= 1 ? `${MONTHS[second[1]]} is close behind (${deg(second[0])}).` : `Next comes ${MONTHS[second[1]]}, at ${deg(second[0])}.`),
      });
      const ok = monthsAbove(m, 18), warm = monthsAbove(m, 20);
      faq.push({
        q: `When is the best time to swim ${at}?`,
        a: ok.length === 12
          ? `All year round, if 18° is enough for you: the average never drops below it. ${warm.length ? `For more than 20°, come ${span(warm)}.` : ''}`.trim()
          : ok.length
            ? `The water averages more than 18° ${span(ok)}.${warm.length ? ` For really pleasant water, above 20°, it's ${span(warm)}.` : ` It doesn't reach 20° on average, even in ${MONTHS[first[1]]}.`}`
            : `The water stays below 18° on average all year. The best time is ${MONTHS[first[1]]} (${deg(first[0])}), and even then a wetsuit is a good idea.`,
      });
    }
    return faq;
  },

  spotDescription(s) {
    // Meta description: the figure and the keyword first, no date (the page shows the current value as "now").
    const obs = latestSst(s), an = anomaly(s), at = atPlace(s.name);
    const region = s.region !== s.name ? ` (${s.region})` : '';
    if (!obs) return D155(`Sea temperature ${at}${region}: 7-day forecast and month-by-month normals.`);
    const vs = an != null && Math.abs(an) >= 0.5 ? `${abs(an)} ${an > 0 ? 'above' : 'below'} normal` : 'normal for the season';
    const head = (r: string) => `Sea temperature ${at}${r} today: ${deg(obs.value)}, ${vs}.`;
    return D155(`${head(region)} 7-day forecast, last 60 days and month-by-month normals.`, `${head('')} 7-day forecast, last 60 days and month-by-month normals.`, `${head('')} 7-day forecast and month-by-month normals.`, head(''));
  },


  hubIntro(spots, where, seed, months, period) {
    const out: string[] = [];
    const ranked = byWaterTemp(spots).filter((s) => s.water != null) as (Spot & { water: number })[];
    const avg = average(spots), n = averageNormal(spots);
    const date = ranked.length ? latestSst(ranked[0])?.date : undefined;
    if (avg != null && ranked.length) {
      let p = `The water averages ${deg(avg)} ${where} today, across ${plural(ranked.length, 'measuring point', 'measuring points')}.`;
      if (n != null && date) {
        const an = avg - n;
        p += Math.abs(an) < 0.5
          ? ` That's normal for ${periodOf(date)}.`
          : ` That's ${abs(an)} ${an > 0 ? 'above' : 'below'} the normal for ${periodOf(date)} (${deg(n)}).`;
      }
      out.push(p);
      if (ranked.length > 2) {
        const hot = ranked[0], cold = ranked.at(-1)!;
        const gap = hot.water - cold.water;
        const warmer = ranked.filter((s) => (anomaly(s) ?? 0) >= 0.5).length;
        const colder = ranked.filter((s) => (anomaly(s) ?? 0) <= -0.5).length;
        const bits = [gap >= 3
          ? `From one end to the other the gap is wide: ${deg(hot.water)} ${atPlace(hot.name)}, only ${deg(cold.water)} ${atPlace(cold.name)}.`
          : `Differences are small from place to place, from ${deg(cold.water)} ${atPlace(cold.name)} to ${deg(hot.water)} ${atPlace(hot.name)}.`];
        if (warmer > ranked.length * 0.7) bits.push('Almost everywhere, the sea is warmer than usual.');
        else if (colder > ranked.length * 0.7) bits.push('Almost everywhere, the sea is colder than usual.');
        else if (warmer && colder) bits.push(`${plural(warmer, 'place is', 'places are')} above normal, ${colder} below.`);
        out.push(bits.join(' '));
      }
    }
    if (months && period) {
      const hi = months.indexOf(Math.max(...months));
      const peak = spots.map((s) => ({ s, v: climateOf(s)?.months[hi] })).filter((x): x is { s: Spot; v: number } => x.v != null).sort((x, y) => x.v - y.v);
      const lo = peak[0], top = peak.at(-1);
      if (lo && top && top.v - lo.v > 4) {
        out.push(`At the warmest point of the year, in ${MONTHS[hi]}, the ${period} average runs from ${deg(lo.v)} ${atPlace(lo.s.name)} to ${deg(top.v)} ${atPlace(top.s.name)}. `
          + 'So the best time to swim depends a lot on where you are, and each town page gives its own.');
      } else out.push(seasonSentence(months, where, period, seed));
    }
    return out;
  },

  aroundText(s) {
    const stem = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().slice(0, 4);
    const near = placesNear(s, 8).filter((p) => !/\d/.test(p.n) && readableHere(p.n, s.countryKey)
      && !(p.t === 'island' && (stem(p.n) === stem(s.name) || stem(p.n) === stem(s.region))));
    const out: string[] = [];
    const name = (n: string) => n.charAt(0).toUpperCase() + n.slice(1);

    const beaches = near.filter((p) => p.t === 'beach' || p.t === 'cove' || p.t === 'calanque');
    if (beaches.length >= 2) {
      const named = beaches.slice(0, 4).map((b) => `${name(b.n)} (${b.km} km)`);
      out.push(pick([
        `Within 8 km of ${s.name} there are ${beaches.length} named beaches and coves, including ${list(named)}.`,
        `There's no shortage of beaches around ${s.name}: ${list(named)}${beaches.length > 4 ? `, and ${beaches.length - 4} more within 8 km` : ''}.`,
      ], s.id + 'beach'));
    } else if (beaches.length === 1) {
      out.push(`The nearest named beach is ${name(beaches[0].n)}, ${beaches[0].km} km away.`);
    }

    const sea: string[] = [];
    const port = near.find((p) => p.t === 'marina' || p.t === 'port');
    if (port) sea.push(`${name(port.n)}${port.km > 1 ? ` (${port.km} km)` : ''}`);
    const light = near.find((p) => p.t === 'lighthouse');
    if (light) sea.push(`${name(light.n)}${light.km > 1 ? ` (${light.km} km)` : ''}`);
    const cape = near.find((p) => p.t === 'cape');
    if (cape) sea.push(name(cape.n));
    const isle = near.find((p) => p.t === 'island');
    if (isle) sea.push(`${name(isle.n)}, offshore`);
    if (sea.length) out.push(`${beaches.length ? 'Also by the water' : 'By the water'}: ${list(sea)}.`);

    const practical: string[] = [];
    const city = s.pop < 100_000 ? nearestCity(s) : null;
    if (city) practical.push(`The nearest big town is ${city.name}, ${city.km} km away.`);
    if (TIDAL_SEAS.includes(s.sea)) {
      practical.push('The tide matters here: check the times before you swim or walk out across the sand.');
    } else if (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee' || s.sea === 'mer-noire') {
      practical.push('There is almost no tide: the water level moves only a few centimetres during the day.');
    }
    const cl = climateOf(s);
    if (cl) {
      const warm = cl.months.map((v, i) => [v, i] as const).filter(([v]) => v >= 21).map(([, i]) => MONTHS[i]);
      const clear = s.sea !== 'mer-noire' && (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee');
      if (warm.length) {
        practical.push(clear
          ? `From ${warm[0]} to ${warm.at(-1)} the water averages over 21°: that's the time for a mask and snorkel without a wetsuit.`
          : `From ${warm[0]} to ${warm.at(-1)} the water averages over 21°, warm enough for paddleboarding or kayaking without a wetsuit.`);
      } else if (TIDAL_SEAS.includes(s.sea)) {
        practical.push('The water stays cool even in summer: to stay in for long, a wetsuit is a good idea.');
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

    let p = pick([
      `In ${m}, the water averages ${deg(g.avg)} ${where} (${CLIMATE_PERIOD} average across ${t.int(g.n)} measuring ${g.n === 1 ? 'point' : 'points'}).`,
      `${cap(where)}, the sea is around ${deg(g.avg)} in ${m}: that's the ${CLIMATE_PERIOD} average of our ${t.int(g.n)} measuring ${g.n === 1 ? 'point' : 'points'}.`,
    ], seed + i);
    const dPrev = g.avg - all[prev], dNext = all[next] - g.avg;
    if (i === hi) p += ` It's the warmest month of the year${dNext <= -0.5 ? `, and the drop starts in ${MONTHS[next]}` : ''}.`;
    else if (i === lo) p += " It's the coldest month of the year.";
    else if (Math.abs(dPrev) >= 0.5) {
      p += dPrev > 0 ? ` The water has gained ${abs(dPrev)} since ${MONTHS[prev]}` : ` It has lost ${abs(dPrev)} since ${MONTHS[prev]}`;
      p += Math.abs(dNext) >= 0.5 ? (dNext > 0 ? ` and will gain another ${abs(dNext)} in ${MONTHS[next]}.` : ` and will lose another ${abs(dNext)} in ${MONTHS[next]}.`) : '.';
      if (hi === next || hi === (i + 2) % 12) p += ` The peak comes in ${MONTHS[hi]} (${deg(all[hi])}).`;
    } else p += ` About the same as in ${MONTHS[prev]}.`;
    out.push(p);

    const warm = spots.filter((s) => (monthNormal(s, i) ?? 0) >= 20).length;
    const share = Math.round((warm / g.n) * 100);
    let q = g.max - g.min >= 3
      ? `From place to place the gap is wide: ${deg(g.min)} ${atPlace(g.coldest.name)}, ${deg(g.max)} ${atPlace(g.warmest.name)}.`
      : `It changes little from place to place: from ${deg(g.min)} ${atPlace(g.coldest.name)} to ${deg(g.max)} ${atPlace(g.warmest.name)}.`;
    if (warm === 0) q += ' Nowhere does the water reach 20° on average that month.';
    else if (warm === g.n) q += ' Everywhere, it is above 20°.';
    else if (g.n >= 5) q += ` ${share >= 1 ? share : '<1'}% of places have water at 20° or more.`;
    out.push(q);

    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 3) {
      const [a, b, c] = ranked, z = ranked.at(-1)!;
      out.push(kind === 'country'
        ? `The warmest water is ${inPlace(a.name)} (${deg(a.avg)}), then ${inPlace(b.name)} (${deg(b.avg)}) and ${inPlace(c.name)} (${deg(c.avg)}). `
          + `At the other end, ${inPlace(z.name)}, the average stays at ${deg(z.avg)}.`
        : `The warmest regions are ${a.name} (${deg(a.avg)}), ${b.name} (${deg(b.avg)}) and ${c.name} (${deg(c.avg)}). The coolest is ${z.name}, at ${deg(z.avg)}.`);
    }

    const bits = g.max - g.min <= 8 ? [feel(g.avg, seed + m)] : [];
    const cold = gear(g.min);
    if (g.max - g.min >= 3 && cold) bits.push(`${cap(atPlace(g.coldest.name))}, the coldest spot, you need ${cold} to stay in for a while.`);
    const last = lastObserved(spots, i);
    if (last) {
      const d = last.avg - g.avg, y = last.month.slice(0, 4);
      bits.push(Math.abs(d) < 0.5
        ? `In ${m} ${y}, our readings averaged ${deg(last.avg)}, in line with the normal.`
        : `In ${m} ${y}, our readings averaged ${deg(last.avg)}, ${abs(d)} ${d > 0 ? 'above' : 'below'} the normal.`);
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
      q: `What is the temperature ${subject} in ${m}?`,
      a: `${deg(g.avg)} on average over ${CLIMATE_PERIOD}, from ${deg(g.min)} ${atPlace(g.coldest.name)} to ${deg(g.max)} ${atPlace(g.warmest.name)}.`,
    }];
    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 2) out.push({
      q: `Where is the water warmest ${where} in ${m}?`,
      a: `${kind === 'country' ? cap(inPlace(ranked[0].name)) : ranked[0].name}, at ${deg(ranked[0].avg)} on average, then ${kind === 'country' ? inPlace(ranked[1].name) : ranked[1].name} (${deg(ranked[1].avg)}). The warmest place in our readings is ${g.warmest.name} (${deg(g.max)}).`,
    });
    const suit = gear(g.avg);
    out.push({
      q: `Do you need a wetsuit ${where} in ${m}?`,
      a: !suit
        ? `Usually not: at ${deg(g.avg)} on average, people swim without one.${g.min < 19 ? ` Except ${atPlace(g.coldest.name)}, where the water drops to ${deg(g.min)}.` : ''}`
        : `For a long swim, yes. At ${deg(g.avg)} on average, take ${suit}.${g.max >= 22 ? ` If you feel the cold, aim for ${g.warmest.name}, at ${deg(g.max)}.` : ''}`,
    });
    out.push({
      q: `Which month has the warmest water ${where}?`,
      a: `${MONTHS[hi]}, at ${deg(all[hi])} on average. The coldest is ${MONTHS[lo]} (${deg(all[lo])}).`,
    });
    return out;
  },
};
