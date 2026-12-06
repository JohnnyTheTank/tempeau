// Data-driven German copy. Same logic as prose/fr.ts, written for German readers: sachlich, konkret, keine Prospektsprache.
import {
  anomaly, climateOf, latestSst, monthlyHistory, nearby, normalNow, normalOn, trend7, waterNow, average, averageNormal,
  byWaterTemp, placesNear, nearestCity, CURRENT_MONTH, CLIMATE_PERIOD, groupMonth, monthNormal, type Spot,
} from '../../lib/data';
import { PARENT_SEA, TIDAL_SEAS } from '../../lib/geo';
import { de as t } from '../de';
import { desc as D155 } from '../fit';
import { pick, monthsAbove, addDays, lastObserved, gearBand, feelBand, readableHere, type Prose, type MonthGroup, type GroupKind } from './common';

const MONTHS = t.months;
const { atPlace, inPlace, cap } = t;
const deg = (v: number, d = 1) => `${t.num(v, d)}°`;
// The figure with where it comes from: the model hour ("gerade 17,6°") or a dated satellite measurement.
const asOf = (o: { model: boolean; date: string }, w: string) => (o.model ? `gerade ${w}` : `${w} (Messung vom ${t.monthDay(o.date)})`);
const abs = (v: number) => deg(Math.abs(v));
const span = (idx: number[]) => t.monthSpan(idx.map((i) => MONTHS[i]));

/** "Anfang Oktober", "Mitte Oktober", "Ende Oktober" */
const periodOf = (iso: string) => {
  const d = Number(iso.slice(8, 10)), m = MONTHS[Number(iso.slice(5, 7)) - 1];
  return d <= 10 ? `Anfang ${m}` : d <= 20 ? `Mitte ${m}` : `Ende ${m}`;
};

const FEEL = [
  [
    'Ohne Neoprenanzug sind die meisten nach zwei, drei Minuten wieder draußen.',
    'Das ist Wasser für Kaltbader. Alle anderen halten die Füße rein.',
    'Beim Reingehen bleibt einem die Luft weg: Ohne Neopren bleibt man nicht lange.',
  ],
  [
    'Man geht mit zusammengebissenen Zähnen rein. Ohne Neoprenanzug dauert ein Bad selten länger als zehn Minuten.',
    'Es kostet etwas Überwindung, und lange hält sich niemand im Wasser auf.',
    'Man kann baden, aber kurz: Nach zehn Minuten frieren die meisten.',
  ],
  [
    'Beim Reingehen zieht es, beim Schwimmen geht es dann.',
    'Der Einstieg ist etwas frisch; ist man einmal drin, gewöhnt man sich daran.',
    'Frisch, aber gut zum Baden, vor allem an einem sonnigen Tag.',
  ],
  [
    'Man geht ohne langes Zögern rein und kann eine ganze Weile bleiben.',
    'Wasser, in dem man badet, ohne groß darüber nachzudenken.',
    'Gut zum Schwimmen und mild genug für eine halbe Stunde im Wasser.',
  ],
  [
    'Man kann lange im Wasser bleiben, auch mit Kindern.',
    'Man bleibt so lange drin, wie man will.',
    'Selbst Frostbeulen gehen ohne Zögern rein.',
  ],
  [
    'Fast lauwarm: Abkühlung bringt das Wasser kaum noch.',
    'So warm, dass das Bad kaum noch erfrischt.',
  ],
];
const feel = (w: number, seed: string) => pick(FEEL[feelBand(w)], seed + 'feel');

/** What to wear to stay in a while at t °C (accusative, after "braucht man"), or null if nothing. */
const GEAR = ['einen 5/4-mm-Neoprenanzug mit Schuhen und Haube', 'einen Neoprenanzug mit 4/3 bis 5/4 mm', 'einen 4/3-mm-Neoprenanzug', 'einen 3/2-mm-Neoprenanzug', 'einen Shorty oder ein Neopren-Top', null];
const gear = (w: number) => GEAR[gearBand(w)];

function seasonSentence(months: number[], where: string, period: string, seed: string): string {
  const hi = months.indexOf(Math.max(...months)), lo = months.indexOf(Math.min(...months));
  const swing = months[hi] - months[lo];
  const warm = monthsAbove(months, 20);
  const parts: string[] = [];
  parts.push(pick([
    `Im Zeitraum ${period} war das Wasser ${where} im ${MONTHS[hi]} am wärmsten (${deg(months[hi])} im Mittel) und im ${MONTHS[lo]} am kältesten (${deg(months[lo])}).`,
    `Der ${MONTHS[hi]} ist ${where} der wärmste Monat, mit ${deg(months[hi])} im Mittel der Jahre ${period}. Am kältesten, im ${MONTHS[lo]}, sinkt das Wasser auf ${deg(months[lo])}.`,
  ], seed));
  if (hi === 8) parts.push('Der Höhepunkt kommt spät, im September: Das Meer wärmt sich nach dem Hochsommer noch weiter auf.');
  if (swing < 5) parts.push(`Der Unterschied zwischen Winter und Sommer ist hier klein, kaum ${deg(swing)}.`);
  else if (swing > 13) parts.push(pick([
    `Dazwischen liegen ${deg(swing)}: ein Meer, das sich mit den Jahreszeiten stark verändert.`,
    `Das sind ${deg(swing)} Unterschied zwischen Winter und Sommer.`,
    `${deg(swing)} von einer Jahreszeit zur anderen sind viel.`,
  ], seed + 'swing'));
  if (warm.length === 12) parts.push('Das Wasser bleibt im Mittel das ganze Jahr über 20°, was in Europa selten ist.');
  else if (warm.length) parts.push(`Für Wasser über 20° sollte man ${span(warm)} kommen.`);
  else parts.push(`Selbst im ${MONTHS[hi]} bleibt das Mittel unter 20°: Hier badet man in frischem Wasser oder im Neoprenanzug.`);
  return parts.join(' ');
}

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`);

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
        p = `Das Wasser hat ${at} ${asOf(obs, w)}.`;
      } else if (Math.abs(an) < 0.5) {
        p = pick([
          `Das Wasser hat ${at} ${w}, genau der Normalwert für ${per} (${deg(n)}).`,
          `${cap(at)} hat das Meer ${asOf(obs, w)}. Nichts Ungewöhnliches: Normal sind für ${per} ${deg(n)}.`,
          `${cap(asOf(obs, w))} ${at}, ungefähr das, was man um diese Zeit sonst misst (${deg(n)}).`,
        ], s.id);
      } else {
        const warm = an > 0;
        const how = Math.abs(an) >= 3 ? (warm ? 'viel wärmer' : 'viel kälter') : Math.abs(an) >= 1.5 ? (warm ? 'deutlich wärmer' : 'deutlich kälter') : (warm ? 'etwas wärmer' : 'etwas kühler');
        p = pick([
          `Das Wasser hat ${at} ${w} und ist damit ${how} als sonst: Normal sind für ${per} ${deg(n)}.`,
          `${cap(at)} hat das Meer ${w}. Das sind ${abs(an)} ${warm ? 'mehr' : 'weniger'} als der Normalwert für ${per} (${deg(n)}).`,
          `${cap(asOf(obs, w))} ${at}, obwohl es um diese Zeit meist um die ${deg(n)} sind.`,
        ], s.id);
        if (Math.abs(an) >= 3) p += warm ? ' Eine so große Abweichung ist ziemlich selten.' : ' So ein Einbruch kommt meist nach mehreren Tagen mit starkem Wind.';
      }
      out.push(`${p} ${feel(obs.value, s.id)}`);
    }

    const extra: string[] = [];
    const tr = trend7(s);
    if (obs && tr != null) {
      const n0 = normalOn(s, addDays(obs.date, -7)), n1 = normalOn(s, obs.date);
      const expected = n0 != null && n1 != null ? n1 - n0 : 0;
      if (Math.abs(tr) < 0.3) extra.push('Die Temperatur hat sich seit einer Woche kaum bewegt.');
      else {
        extra.push(tr > 0
          ? pick([`In sieben Tagen ist sie um ${abs(tr)} gestiegen.`, `Innerhalb einer Woche hat sie ${abs(tr)} zugelegt.`, `Sie steigt: +${abs(tr)} seit letzter Woche.`], s.id + 'tr')
          : pick([`In sieben Tagen ist sie um ${abs(tr)} gefallen.`, `Innerhalb einer Woche hat sie ${abs(tr)} verloren.`, `Sie sinkt: ${abs(tr)} weniger als letzte Woche.`], s.id + 'tr'));
        if (Math.sign(tr) !== Math.sign(expected) && Math.abs(expected) >= 0.2) {
          extra.push(tr > 0 ? `Das läuft gegen die Jahreszeit: Im ${MONTHS[CURRENT_MONTH]} verliert das Meer normalerweise an Wärme.` : `Das ist ungewöhnlich für den ${MONTHS[CURRENT_MONTH]}, in dem sich das Wasser normalerweise erwärmt.`);
        } else if (tr <= -1.5) {
          extra.push('Ein so schneller Rückgang folgt oft auf einen Sturm, der das Oberflächenwasser durchmischt hat.');
        }
      }
    }
    const lastYear = monthlyHistory(s, 13).find((h) => Number(h.month.slice(5)) - 1 === CURRENT_MONTH);
    if (lastYear && obs) {
      const d = obs.value - lastYear.avg;
      const y = lastYear.month.slice(0, 4), m = MONTHS[CURRENT_MONTH];
      extra.push(Math.abs(d) < 0.5
        ? pick([`Im ${m} ${y} hatte das Wasser im Mittel ${deg(lastYear.avg)}, ungefähr wie dieses Jahr.`, `Letztes Jahr um diese Zeit lag es auf dem gleichen Niveau (im ${m} im Mittel ${deg(lastYear.avg)}).`], s.id + 'ly')
        : pick([
          `Im ${m} ${y} hatte das Wasser im Monatsmittel ${deg(lastYear.avg)} (zwischen ${deg(lastYear.min)} und ${deg(lastYear.max)}).`,
          `Letztes Jahr endete der ${m} mit einem Mittel von ${deg(lastYear.avg)}, ${d > 0 ? 'weniger' : 'mehr'} als heute.`,
          `Zum Vergleich: ${deg(lastYear.avg)} im Mittel im ${m} ${y}.`,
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
        const names = two.map((x) => x.name).join(' und ');
        const withKm = two.map((x) => `${x.name} (${x.km} km)`).join(' und ');
        const are = two.length > 1 ? 'liegen' : 'liegt';
        out.push(pick([
          `${names} ${are} auf dem gleichen Niveau, bis auf ein paar Zehntel.`,
          `Für wärmeres Wasser muss man nicht den Strand wechseln: ${withKm} ${are} bei derselben Temperatur.`,
          `In der Umgebung ${two.length > 1 ? 'zeigen' : 'zeigt'} ${withKm} denselben Wert. Ein paar Kilometer weiter ist es dasselbe Wasser.`,
          `Genauso ${atPlace(two[0].name)}, ${two[0].km} km entfernt.`,
        ], s.id + 'nb'));
      } else {
        const bits: string[] = [];
        if (warmer) bits.push(`Etwas wärmer ist es in ${warmer.name} (${warmer.km} km) mit ${deg(warmer.w)}.`);
        if (colder) bits.push(`${warmer ? 'Dagegen hat ' : ''}${colder.name}, ${colder.km} km entfernt, ${warmer ? '' : 'hat '}nur ${deg(colder.w)}.`);
        out.push(bits.join(' '));
      }
    }
    return out;
  },

  spotVerdict(s) {
    const w = waterNow(s);
    if (w == null) return 'Keine aktuellen Daten für diesen Ort.';
    const label = t.comfort(w).label;
    const an = anomaly(s), tr = trend7(s);
    let v = an == null || Math.abs(an) < 0.5
      ? `${label} und normal für die Jahreszeit.`
      : `${label}, ${Math.abs(an) >= 1.5 ? 'deutlich' : 'etwas'} ${an > 0 ? 'wärmer' : 'kälter'} als sonst.`;
    if (tr != null && Math.abs(tr) >= 0.5) v += tr > 0 ? ` In einer Woche ${abs(tr)} wärmer geworden.` : ` In einer Woche ${abs(tr)} kälter geworden.`;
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
        q: `Wie warm ist das Wasser ${at} heute?`,
        a: `${cap(asOf(obs, deg(w)))}. ${feel(w, s.id + 'faq')}`,
      });
      faq.push({
        q: `Braucht man ${at} einen Neoprenanzug?`,
        a: w >= 22
          ? `Nein, nicht bei ${deg(w)}. Ein Lycra-Shirt schützt vor der Sonne, mehr braucht es nicht.`
          : w >= 19
            ? `Eigentlich nicht. Bei ${deg(w)} kommen die meisten ohne aus; ein Shorty oder ein Neopren-Top hilft, wenn man lange im Wasser bleibt, zum Beispiel beim Schnorcheln.`
            : w >= 13
              ? `Ja, wenn Sie länger als ein paar Minuten bleiben wollen: Bei ${deg(w)} sollten Sie ${gear(w)} mitnehmen. Wer kaltes Wasser gewohnt ist, kommt für ein kurzes Bad ohne aus.`
              : `Ja. Bei ${deg(w)} braucht man ${gear(w)}, außer für ein ganz kurzes Eintauchen.`,
      });
    }
    if (cl) {
      const m = cl.months;
      const order = m.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
      const [first, second] = order;
      faq.push({
        q: `Wann ist das Wasser ${at} am wärmsten?`,
        a: `Im ${MONTHS[first[1]]}, mit ${deg(first[0])} im Mittel der Jahre ${cl.period}. `
          + (first[0] - second[0] <= 1 ? `Der ${MONTHS[second[1]]} folgt knapp dahinter (${deg(second[0])}).` : `Danach kommt der ${MONTHS[second[1]]} mit ${deg(second[0])}.`),
      });
      const ok = monthsAbove(m, 18), warm = monthsAbove(m, 20);
      faq.push({
        q: `Wann kann man ${at} baden?`,
        a: ok.length === 12
          ? `Das ganze Jahr, wenn Ihnen 18° reichen: Darunter sinkt das Mittel nicht. ${warm.length ? `Für mehr als 20° kommen Sie ${span(warm)}.` : ''}`.trim()
          : ok.length
            ? `Im Mittel liegt das Wasser ${span(ok)} über 18°.${warm.length ? ` Wirklich angenehm, über 20°, ist es ${span(warm)}.` : ` 20° erreicht es im Mittel nicht, auch nicht im ${MONTHS[first[1]]}.`}`
            : `Das Wasser bleibt im Mittel das ganze Jahr unter 18°. Am besten ist der ${MONTHS[first[1]]} (${deg(first[0])}), und selbst dann schadet ein Neoprenanzug nicht.`,
      });
    }
    return faq;
  },

  spotDescription(s) {
    // Meta description: the figure and the keyword first, no date (the page shows the current value as "now").
    const obs = latestSst(s), an = anomaly(s), at = atPlace(s.name);
    const region = s.region !== s.name ? ` (${s.region})` : '';
    if (!obs) return D155(`Wassertemperatur ${at}${region}: 7-Tage-Vorhersage und Normalwerte Monat für Monat.`);
    const vs = an != null && Math.abs(an) >= 0.5 ? `${abs(an)} ${an > 0 ? 'über' : 'unter'} dem Normalwert` : 'normal für die Jahreszeit';
    const head = (r: string) => `Wassertemperatur ${at}${r} heute: ${deg(obs.value)}, ${vs}.`;
    return D155(`${head(region)} 7-Tage-Vorhersage, letzte 60 Tage und Normalwerte Monat für Monat.`, `${head('')} 7-Tage-Vorhersage, letzte 60 Tage und Normalwerte Monat für Monat.`, `${head('')} 7-Tage-Vorhersage und Normalwerte Monat für Monat.`, head(''));
  },


  hubIntro(spots, where, seed, months, period) {
    const out: string[] = [];
    const ranked = byWaterTemp(spots).filter((s) => s.water != null) as (Spot & { water: number })[];
    const avg = average(spots), n = averageNormal(spots);
    const date = ranked.length ? latestSst(ranked[0])?.date : undefined;
    if (avg != null && ranked.length) {
      let p = `Das Wasser hat ${where} heute im Mittel ${deg(avg)}, gemessen an ${t.int(ranked.length)} ${ranked.length === 1 ? 'Messpunkt' : 'Messpunkten'}.`;
      if (n != null && date) {
        const an = avg - n;
        p += Math.abs(an) < 0.5
          ? ` Das ist der Normalwert für ${periodOf(date)}.`
          : ` Das sind ${abs(an)} ${an > 0 ? 'mehr' : 'weniger'} als der Normalwert für ${periodOf(date)} (${deg(n)}).`;
      }
      out.push(p);
      if (ranked.length > 2) {
        const hot = ranked[0], cold = ranked.at(-1)!;
        const gap = hot.water - cold.water;
        const warmer = ranked.filter((s) => (anomaly(s) ?? 0) >= 0.5).length;
        const colder = ranked.filter((s) => (anomaly(s) ?? 0) <= -0.5).length;
        const bits = [gap >= 3
          ? `Von einem Ende zum anderen ist der Unterschied groß: ${deg(hot.water)} ${atPlace(hot.name)}, nur ${deg(cold.water)} ${atPlace(cold.name)}.`
          : `Von Ort zu Ort sind die Unterschiede klein, von ${deg(cold.water)} ${atPlace(cold.name)} bis ${deg(hot.water)} ${atPlace(hot.name)}.`];
        if (warmer > ranked.length * 0.7) bits.push('Fast überall ist das Meer wärmer als sonst.');
        else if (colder > ranked.length * 0.7) bits.push('Fast überall ist das Meer kälter als sonst.');
        else if (warmer && colder) bits.push(`${warmer} ${warmer === 1 ? 'Ort liegt' : 'Orte liegen'} über dem Normalwert, ${colder} darunter.`);
        out.push(bits.join(' '));
      }
    }
    if (months && period) {
      const hi = months.indexOf(Math.max(...months));
      const peak = spots.map((s) => ({ s, v: climateOf(s)?.months[hi] })).filter((x): x is { s: Spot; v: number } => x.v != null).sort((x, y) => x.v - y.v);
      const lo = peak[0], top = peak.at(-1);
      if (lo && top && top.v - lo.v > 4) {
        out.push(`Zum wärmsten Zeitpunkt des Jahres, im ${MONTHS[hi]}, reicht das Mittel ${period} von ${deg(lo.v)} ${atPlace(lo.s.name)} bis ${deg(top.v)} ${atPlace(top.s.name)}. `
          + 'Die beste Badezeit hängt also stark vom Ort ab, und jede Ortsseite nennt ihre eigene.');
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
        `Im Umkreis von 8 km um ${s.name} gibt es ${beaches.length} Strände und Buchten mit Namen, darunter ${list(named)}.`,
        `An Stränden fehlt es ${t.around(s.name)} nicht: ${list(named)}${beaches.length > 4 ? `, dazu ${beaches.length - 4} weitere im Umkreis von 8 km` : ''}.`,
      ], s.id + 'beach'));
    } else if (beaches.length === 1) {
      out.push(`Der nächste Strand mit Namen ist ${name(beaches[0].n)}, ${beaches[0].km} km entfernt.`);
    }

    const sea: string[] = [];
    const port = near.find((p) => p.t === 'marina' || p.t === 'port');
    if (port) sea.push(`${name(port.n)}${port.km > 1 ? ` (${port.km} km)` : ''}`);
    const light = near.find((p) => p.t === 'lighthouse');
    if (light) sea.push(`${name(light.n)}${light.km > 1 ? ` (${light.km} km)` : ''}`);
    const cape = near.find((p) => p.t === 'cape');
    if (cape) sea.push(name(cape.n));
    const isle = near.find((p) => p.t === 'island');
    if (isle) sea.push(`${name(isle.n)} vor der Küste`);
    if (sea.length) out.push(`Am Wasser gibt es ${beaches.length ? 'außerdem ' : ''}${list(sea)}.`);

    const practical: string[] = [];
    const city = s.pop < 100_000 ? nearestCity(s) : null;
    if (city) practical.push(`Die nächste größere Stadt ist ${city.name}, ${city.km} km entfernt.`);
    if (TIDAL_SEAS.includes(s.sea)) {
      practical.push('Hier spielen die Gezeiten eine Rolle: Schauen Sie vor dem Baden oder einer Wattwanderung auf die Gezeitentabelle.');
    } else if (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee' || s.sea === 'mer-noire') {
      practical.push('Ebbe und Flut gibt es hier praktisch nicht: Der Wasserstand ändert sich im Laufe des Tages nur um wenige Zentimeter.');
    }
    const cl = climateOf(s);
    if (cl) {
      const warm = cl.months.map((v, i) => [v, i] as const).filter(([v]) => v >= 21).map(([, i]) => MONTHS[i]);
      const clear = s.sea !== 'mer-noire' && (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee');
      if (warm.length) {
        practical.push(clear
          ? `Von ${warm[0]} bis ${warm.at(-1)} hat das Wasser im Mittel über 21°: die Zeit für Maske und Schnorchel ohne Neoprenanzug.`
          : `Von ${warm[0]} bis ${warm.at(-1)} hat das Wasser im Mittel über 21°, genug für SUP oder Kajak ohne Neoprenanzug.`);
      } else if (TIDAL_SEAS.includes(s.sea)) {
        practical.push('Das Wasser bleibt auch im Sommer frisch: Wer lange drin bleiben will, nimmt besser einen Neoprenanzug.');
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
      `Im ${m} hat das Wasser ${where} im Mittel ${deg(g.avg)} (Mittel ${CLIMATE_PERIOD} über ${t.int(g.n)} ${g.n === 1 ? 'Messpunkt' : 'Messpunkte'}).`,
      `${cap(where)} liegt das Meer im ${m} bei etwa ${deg(g.avg)}: das Mittel ${CLIMATE_PERIOD} unserer ${t.int(g.n)} ${g.n === 1 ? 'Messpunkts' : 'Messpunkte'}.`,
    ], seed + i);
    const dPrev = g.avg - all[prev], dNext = all[next] - g.avg;
    if (i === hi) p += ` Es ist der wärmste Monat des Jahres${dNext <= -0.5 ? `, und schon im ${MONTHS[next]} geht es wieder abwärts` : ''}.`;
    else if (i === lo) p += ' Es ist der kälteste Monat des Jahres.';
    else if (Math.abs(dPrev) >= 0.5) {
      p += dPrev > 0 ? ` Seit dem ${MONTHS[prev]} hat das Wasser ${abs(dPrev)} zugelegt` : ` Seit dem ${MONTHS[prev]} hat es ${abs(dPrev)} verloren`;
      p += Math.abs(dNext) >= 0.5 ? (dNext > 0 ? ` und gewinnt im ${MONTHS[next]} noch ${abs(dNext)} dazu.` : ` und verliert im ${MONTHS[next]} noch ${abs(dNext)}.`) : '.';
      if (hi === next || hi === (i + 2) % 12) p += ` Der Höhepunkt kommt im ${MONTHS[hi]} (${deg(all[hi])}).`;
    } else p += ` Ungefähr wie im ${MONTHS[prev]}.`;
    out.push(p);

    const warm = spots.filter((s) => (monthNormal(s, i) ?? 0) >= 20).length;
    const share = Math.round((warm / g.n) * 100);
    let q = g.max - g.min >= 3
      ? `Von Ort zu Ort ist der Unterschied groß: ${deg(g.min)} ${atPlace(g.coldest.name)}, ${deg(g.max)} ${atPlace(g.warmest.name)}.`
      : `Von Ort zu Ort ändert sich wenig: von ${deg(g.min)} ${atPlace(g.coldest.name)} bis ${deg(g.max)} ${atPlace(g.warmest.name)}.`;
    if (warm === 0) q += ' Nirgends erreicht das Wasser in diesem Monat im Mittel 20°.';
    else if (warm === g.n) q += ' Überall liegt es über 20°.';
    else if (g.n >= 5) q += ` An ${share >= 1 ? share : '<1'} % der Orte hat das Wasser 20° oder mehr.`;
    out.push(q);

    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 3) {
      const [a, b, c] = ranked, z = ranked.at(-1)!;
      out.push(kind === 'country'
        ? `Am wärmsten ist das Wasser ${inPlace(a.name)} (${deg(a.avg)}), dann ${inPlace(b.name)} (${deg(b.avg)}) und ${inPlace(c.name)} (${deg(c.avg)}). `
          + `Am anderen Ende, ${inPlace(z.name)}, bleibt das Mittel bei ${deg(z.avg)}.`
        : `Die wärmsten Regionen sind ${a.name} (${deg(a.avg)}), ${b.name} (${deg(b.avg)}) und ${c.name} (${deg(c.avg)}). Am kühlsten ist ${z.name} mit ${deg(z.avg)}.`);
    }

    const bits = g.max - g.min <= 8 ? [feel(g.avg, seed + m)] : [];
    const cold = gear(g.min);
    if (g.max - g.min >= 3 && cold) bits.push(`${cap(atPlace(g.coldest.name))}, dem kältesten Ort, braucht man ${cold}, um eine Weile im Wasser zu bleiben.`);
    const last = lastObserved(spots, i);
    if (last) {
      const d = last.avg - g.avg, y = last.month.slice(0, 4);
      bits.push(Math.abs(d) < 0.5
        ? `Im ${m} ${y} ergaben unsere Messungen im Mittel ${deg(last.avg)}, im normalen Bereich.`
        : `Im ${m} ${y} ergaben unsere Messungen im Mittel ${deg(last.avg)}, ${abs(d)} ${d > 0 ? 'mehr' : 'weniger'} als normal.`);
    }
    out.push(bits.join(' '));
    return out;
  },

  monthFaq(spots, i, where, _subject, groups: MonthGroup[] = [], kind: GroupKind = 'country') {
    const g = groupMonth(spots, i);
    if (!g) return [];
    const m = MONTHS[i];
    const all = Array.from({ length: 12 }, (_, k) => groupMonth(spots, k)!.avg);
    const hi = all.indexOf(Math.max(...all)), lo = all.indexOf(Math.min(...all));
    const out = [{
      q: `Wie warm ist das Wasser ${where} im ${m}?`,
      a: `${deg(g.avg)} im Mittel der Jahre ${CLIMATE_PERIOD}, von ${deg(g.min)} ${atPlace(g.coldest.name)} bis ${deg(g.max)} ${atPlace(g.warmest.name)}.`,
    }];
    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 2) out.push({
      q: `Wo ist das Wasser ${where} im ${m} am wärmsten?`,
      a: `${kind === 'country' ? cap(inPlace(ranked[0].name)) : ranked[0].name}, mit ${deg(ranked[0].avg)} im Mittel, dann ${kind === 'country' ? inPlace(ranked[1].name) : ranked[1].name} (${deg(ranked[1].avg)}). Der wärmste Ort in unseren Messungen ist ${g.warmest.name} (${deg(g.max)}).`,
    });
    const suit = gear(g.avg);
    out.push({
      q: `Braucht man ${where} im ${m} einen Neoprenanzug?`,
      a: !suit
        ? `Meist nicht: Bei ${deg(g.avg)} im Mittel badet man ohne.${g.min < 19 ? ` Außer ${atPlace(g.coldest.name)}, wo das Wasser auf ${deg(g.min)} sinkt.` : ''}`
        : `Für längeres Schwimmen ja. Bei ${deg(g.avg)} im Mittel sollten Sie ${suit} mitnehmen.${g.max >= 22 ? ` Wer leicht friert, fährt nach ${g.warmest.name} mit ${deg(g.max)}.` : ''}`,
    });
    out.push({
      q: `In welchem Monat ist das Wasser ${where} am wärmsten?`,
      a: `Im ${MONTHS[hi]}, mit ${deg(all[hi])} im Mittel. Am kältesten ist es im ${MONTHS[lo]} (${deg(all[lo])}).`,
    });
    return out;
  },
};
