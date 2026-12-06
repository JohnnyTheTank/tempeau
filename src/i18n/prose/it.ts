// Data-driven Italian copy. Same logic as prose/fr.ts, written for Italian readers: concreto, niente linguaggio da dépliant.
import {
  anomaly, climateOf, latestSst, monthlyHistory, nearby, normalNow, normalOn, trend7, waterNow, average, averageNormal,
  byWaterTemp, placesNear, nearestCity, CURRENT_MONTH, CLIMATE_PERIOD, groupMonth, monthNormal, type Spot,
} from '../../lib/data';
import { PARENT_SEA, TIDAL_SEAS } from '../../lib/geo';
import { it as t } from '../it';
import { desc as D155 } from '../fit';
import { pick, monthsAbove, addDays, lastObserved, gearBand, feelBand, readableHere, type Prose, type MonthGroup, type GroupKind } from './common';

const MONTHS = t.months;
const { atPlace, inPlace, cap, inMonth } = t;
const deg = (v: number, d = 1) => `${t.num(v, d)}°`;
// Where the figure comes from: the model hour ("in questo momento") or a dated satellite measurement.
const asOf = (o: { model: boolean; date: string }) => (o.model ? 'in questo momento' : `secondo la misura del ${t.monthDay(o.date)}`);
const abs = (v: number) => deg(Math.abs(v));
const span = (idx: number[]) => t.monthSpan(idx.map((i) => MONTHS[i]));
/** "di luglio", "d'agosto" */
const ofMonth = (m: string) => (/^[ao]/.test(m) ? `d'${m}` : `di ${m}`);

/** "inizio ottobre", "metà ottobre", "fine ottobre" (after "per"/"di") */
const periodOf = (iso: string) => {
  const d = Number(iso.slice(8, 10)), m = MONTHS[Number(iso.slice(5, 7)) - 1];
  return d <= 10 ? `inizio ${m}` : d <= 20 ? `metà ${m}` : `fine ${m}`;
};

const FEEL = [
  [
    'Senza muta, quasi tutti escono dopo due o tre minuti.',
    "È un'acqua per chi è abituato al freddo. Gli altri ci mettono i piedi.",
    'Entrando manca il fiato: senza muta non si resta a lungo.',
  ],
  [
    'Si entra stringendo i denti. Senza muta, un bagno dura di rado più di dieci minuti.',
    'Ci vuole un po\' di coraggio per entrare, e nessuno ci resta a lungo.',
    'Si può fare il bagno, ma breve: dopo dieci minuti quasi tutti hanno freddo.',
  ],
  [
    "All'inizio toglie il fiato, poi passa se si nuota.",
    "L'ingresso è un po' duro; una volta dentro, ci si abitua.",
    'Fresca ma balneabile, soprattutto in una giornata di sole.',
  ],
  [
    'Si entra senza esitare troppo e si può restare a lungo.',
    "Un'acqua in cui si fa il bagno senza pensarci.",
    'Buona per nuotare, e abbastanza mite per restarci mezz\'ora.',
  ],
  [
    'Si può restare in acqua a lungo, anche con i bambini.',
    'Ci si resta quanto si vuole.',
    'Anche i più freddolosi entrano senza esitare.',
  ],
  [
    'Quasi tiepida: non rinfresca più granché.',
    "È calda, al punto che il bagno non rinfresca davvero.",
  ],
];
const feel = (w: number, seed: string) => pick(FEEL[feelBand(w)], seed + 'feel');

const GEAR = ['una muta da 5/4 mm con calzari e cappuccio', 'una muta da 4/3 a 5/4 mm', 'una muta da 4/3 mm', 'una muta da 3/2 mm', 'uno shorty o un top in neoprene', null];
const gear = (w: number) => GEAR[gearBand(w)];

function seasonSentence(months: number[], where: string, period: string, seed: string): string {
  const hi = months.indexOf(Math.max(...months)), lo = months.indexOf(Math.min(...months));
  const swing = months[hi] - months[lo];
  const warm = monthsAbove(months, 20);
  const parts: string[] = [];
  parts.push(pick([
    `Nel periodo ${period}, l'acqua ${where} è stata più calda ${inMonth(MONTHS[hi])} (${deg(months[hi])} in media) e più fredda ${inMonth(MONTHS[lo])} (${deg(months[lo])}).`,
    `${cap(MONTHS[hi])} è il mese più caldo ${where}, con ${deg(months[hi])} in media nel periodo ${period}. Nel mese più freddo, ${MONTHS[lo]}, si scende a ${deg(months[lo])}.`,
  ], seed));
  if (hi === 8) parts.push("Il picco arriva tardi, a settembre: il mare continua a scaldarsi dopo il cuore dell'estate.");
  if (swing < 5) parts.push(`La differenza tra inverno ed estate qui è piccola, appena ${deg(swing)}.`);
  else if (swing > 13) parts.push(pick([
    `Tra i due ci sono ${deg(swing)} di differenza: è un mare che cambia molto con le stagioni.`,
    `Cioè ${deg(swing)} di differenza tra inverno ed estate.`,
    `${deg(swing)} da una stagione all'altra sono tanti.`,
  ], seed + 'swing'));
  if (warm.length === 12) parts.push("L'acqua resta sopra i 20° tutto l'anno in media, cosa rara in Europa.");
  else if (warm.length) parts.push(`Per un'acqua sopra i 20° bisogna venire ${span(warm)}.`);
  else parts.push(`Anche ${inMonth(MONTHS[hi])} la media resta sotto i 20°: qui si fa il bagno in acqua fresca, o con la muta.`);
  return parts.join(' ');
}

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`);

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
        p = `L'acqua ${at} è a ${w} ${asOf(obs)}.`;
      } else if (Math.abs(an) < 0.5) {
        p = pick([
          `L'acqua ${at} è a ${w}, esattamente nella media di ${per} (${deg(n)}).`,
          `${cap(at)} il mare è a ${w} ${asOf(obs)}. Niente di strano: la media di ${per} è ${deg(n)}.`,
          `${w} ${at} ${asOf(obs)}, più o meno quello che si misura di solito in questo periodo (${deg(n)}).`,
        ], s.id);
      } else {
        const warm = an > 0;
        const how = Math.abs(an) >= 3 ? (warm ? 'molto più calda' : 'molto più fredda') : Math.abs(an) >= 1.5 ? (warm ? 'decisamente più calda' : 'decisamente più fredda') : (warm ? 'un po\' più calda' : 'un po\' più fresca');
        p = pick([
          `L'acqua ${at} è a ${w}, ${how} del solito: la media di ${per} è ${deg(n)}.`,
          `${cap(at)} il mare è a ${w}. Sono ${abs(an)} ${warm ? 'in più' : 'in meno'} rispetto alla media di ${per} (${deg(n)}).`,
          `${w} ${at} ${asOf(obs)}, quando di solito in questo periodo si è intorno ai ${deg(n)}.`,
        ], s.id);
        if (Math.abs(an) >= 3) p += warm ? ' Uno scarto così è piuttosto raro.' : ' Un calo così arriva di solito dopo diversi giorni di vento forte.';
      }
      out.push(`${p} ${feel(obs.value, s.id)}`);
    }

    const extra: string[] = [];
    const tr = trend7(s);
    if (obs && tr != null) {
      const n0 = normalOn(s, addDays(obs.date, -7)), n1 = normalOn(s, obs.date);
      const expected = n0 != null && n1 != null ? n1 - n0 : 0;
      if (Math.abs(tr) < 0.3) extra.push('La temperatura non si è quasi mossa in una settimana.');
      else {
        extra.push(tr > 0
          ? pick([`In sette giorni ha preso ${abs(tr)}.`, `In una settimana è salita di ${abs(tr)}.`, `Sta salendo: +${abs(tr)} rispetto alla settimana scorsa.`], s.id + 'tr')
          : pick([`In sette giorni ha perso ${abs(tr)}.`, `In una settimana è scesa di ${abs(tr)}.`, `Sta scendendo: ${abs(tr)} in meno rispetto alla settimana scorsa.`], s.id + 'tr'));
        if (Math.sign(tr) !== Math.sign(expected) && Math.abs(expected) >= 0.2) {
          extra.push(tr > 0 ? `È controcorrente rispetto alla stagione: ${inMonth(MONTHS[CURRENT_MONTH])} il mare di solito perde gradi.` : `È insolito ${inMonth(MONTHS[CURRENT_MONTH])}, quando l'acqua di solito si scalda.`);
        } else if (tr <= -1.5) {
          extra.push("Un calo così rapido segue spesso una mareggiata che ha rimescolato l'acqua di superficie.");
        }
      }
    }
    const lastYear = monthlyHistory(s, 13).find((h) => Number(h.month.slice(5)) - 1 === CURRENT_MONTH);
    if (lastYear && obs) {
      const d = obs.value - lastYear.avg;
      const y = lastYear.month.slice(0, 4), m = MONTHS[CURRENT_MONTH];
      extra.push(Math.abs(d) < 0.5
        ? pick([`${cap(inMonth(m))} ${y} l'acqua era a ${deg(lastYear.avg)} in media, più o meno come quest'anno.`, `L'anno scorso nello stesso periodo eravamo allo stesso livello (${deg(lastYear.avg)} in media ${ofMonth(m)}).`], s.id + 'ly')
        : pick([
          `${cap(inMonth(m))} ${y} l'acqua era a ${deg(lastYear.avg)} di media nel mese (tra ${deg(lastYear.min)} e ${deg(lastYear.max)}).`,
          `L'anno scorso ${m} si era chiuso con una media di ${deg(lastYear.avg)}, ${d > 0 ? 'meno' : 'più'} di oggi.`,
          `Per confronto: ${deg(lastYear.avg)} in media ${inMonth(m)} ${y}.`,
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
        const names = two.map((x) => x.name).join(' e ');
        const withKm = two.map((x) => `${x.name} (${x.km} km)`).join(' e ');
        const are = two.length > 1 ? 'sono' : 'è';
        out.push(pick([
          `${names} ${are} allo stesso livello, a parte qualche decimo.`,
          `Inutile cambiare spiaggia per trovare acqua più calda: ${withKm} ${are} alla stessa temperatura.`,
          `Nei dintorni, ${withKm} ${two.length > 1 ? 'segnano' : 'segna'} lo stesso valore. A pochi chilometri di distanza, è la stessa acqua.`,
          `Lo stesso ${atPlace(two[0].name)}, a ${two[0].km} km.`,
        ], s.id + 'nb'));
      } else {
        const bits: string[] = [];
        if (warmer) bits.push(`Per un'acqua un po' più calda, ${warmer.name} (${warmer.km} km) è a ${deg(warmer.w)}.`);
        if (colder) bits.push(`${warmer ? 'Al contrario, ' : ''}${colder.name}, a ${colder.km} km, è solo a ${deg(colder.w)}.`);
        out.push(bits.join(' '));
      }
    }
    return out;
  },

  spotVerdict(s) {
    const w = waterNow(s);
    if (w == null) return 'Nessun dato recente per questo punto.';
    const label = t.comfort(w).label;
    const an = anomaly(s), tr = trend7(s);
    let v = an == null || Math.abs(an) < 0.5
      ? `${label}, e nella media della stagione.`
      : `${label}, ${Math.abs(an) >= 1.5 ? 'decisamente' : 'un po\''} ${an > 0 ? 'più calda' : 'più fredda'} del solito.`;
    if (tr != null && Math.abs(tr) >= 0.5) v += tr > 0 ? ` Ha preso ${abs(tr)} in una settimana.` : ` Ha perso ${abs(tr)} in una settimana.`;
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
        q: `Qual è la temperatura del mare ${at} oggi?`,
        a: `${deg(w)} ${asOf(obs)}. ${feel(w, s.id + 'faq')}`,
      });
      faq.push({
        q: `Serve la muta per fare il bagno ${at}?`,
        a: w >= 22
          ? `No, non a ${deg(w)}. Una maglia in lycra può servire contro il sole, niente di più.`
          : w >= 19
            ? `Non proprio. A ${deg(w)} quasi tutti ne fanno a meno; uno shorty o un top in neoprene aiuta se si resta a lungo in acqua, per esempio facendo snorkeling.`
            : w >= 13
              ? `Sì, se volete restare più di qualche minuto: a ${deg(w)} serve ${gear(w)}. Chi è abituato all'acqua fredda ne fa a meno per un bagno breve.`
              : `Sì. A ${deg(w)} serve ${gear(w)}, salvo per un tuffo di pochi istanti.`,
      });
    }
    if (cl) {
      const m = cl.months;
      const order = m.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]);
      const [first, second] = order;
      faq.push({
        q: `Quando è più calda l'acqua ${at}?`,
        a: `${cap(inMonth(MONTHS[first[1]]))}, con ${deg(first[0])} in media nel periodo ${cl.period}. `
          + (first[0] - second[0] <= 1 ? `${cap(MONTHS[second[1]])} segue da vicino (${deg(second[0])}).` : `Poi viene ${MONTHS[second[1]]}, a ${deg(second[0])}.`),
      });
      const ok = monthsAbove(m, 18), warm = monthsAbove(m, 20);
      faq.push({
        q: `Quando fare il bagno ${at}?`,
        a: ok.length === 12
          ? `Tutto l'anno, se 18° vi bastano: la media non scende sotto. ${warm.length ? `Per più di 20°, venite ${span(warm)}.` : ''}`.trim()
          : ok.length
            ? `L'acqua supera i 18° in media ${span(ok)}.${warm.length ? ` Per un'acqua davvero gradevole, sopra i 20°, il periodo è ${span(warm)}.` : ` Non arriva a 20° in media, nemmeno ${inMonth(MONTHS[first[1]])}.`}`
            : `L'acqua resta sotto i 18° in media tutto l'anno. Il momento migliore è ${MONTHS[first[1]]} (${deg(first[0])}), e anche allora la muta non è di troppo.`,
      });
    }
    return faq;
  },

  spotDescription(s) {
    // Meta description: the figure and the keyword first, no date (the page shows the current value as "now").
    const obs = latestSst(s), an = anomaly(s), at = atPlace(s.name);
    const region = s.region !== s.name ? ` (${s.region})` : '';
    if (!obs) return D155(`Temperatura del mare ${at}${region}: Previsioni a 7 giorni e medie mese per mese.`);
    const vs = an != null && Math.abs(an) >= 0.5 ? `${abs(an)} ${an > 0 ? 'sopra' : 'sotto'} la media` : 'nella media stagionale';
    const head = (r: string) => `Temperatura del mare ${at}${r} oggi: ${deg(obs.value)}, ${vs}.`;
    return D155(`${head(region)} Previsioni a 7 giorni, ultimi 60 giorni e medie mese per mese.`, `${head('')} Previsioni a 7 giorni, ultimi 60 giorni e medie mese per mese.`, `${head('')} Previsioni a 7 giorni e medie mese per mese.`, head(''));
  },


  hubIntro(spots, where, seed, months, period) {
    const out: string[] = [];
    const ranked = byWaterTemp(spots).filter((s) => s.water != null) as (Spot & { water: number })[];
    const avg = average(spots), n = averageNormal(spots);
    const date = ranked.length ? latestSst(ranked[0])?.date : undefined;
    if (avg != null && ranked.length) {
      let p = `Oggi l'acqua ${where} è a ${deg(avg)} in media, su ${t.int(ranked.length)} ${ranked.length === 1 ? 'punto di misura' : 'punti di misura'}.`;
      if (n != null && date) {
        const an = avg - n;
        p += Math.abs(an) < 0.5
          ? ` È la media di ${periodOf(date)}.`
          : ` Sono ${abs(an)} ${an > 0 ? 'in più' : 'in meno'} rispetto alla media di ${periodOf(date)} (${deg(n)}).`;
      }
      out.push(p);
      if (ranked.length > 2) {
        const hot = ranked[0], cold = ranked.at(-1)!;
        const gap = hot.water - cold.water;
        const warmer = ranked.filter((s) => (anomaly(s) ?? 0) >= 0.5).length;
        const colder = ranked.filter((s) => (anomaly(s) ?? 0) <= -0.5).length;
        const bits = [gap >= 3
          ? `Da un capo all'altro la differenza è grande: ${deg(hot.water)} ${atPlace(hot.name)}, solo ${deg(cold.water)} ${atPlace(cold.name)}.`
          : `Le differenze da un posto all'altro sono piccole, da ${deg(cold.water)} ${atPlace(cold.name)} a ${deg(hot.water)} ${atPlace(hot.name)}.`];
        if (warmer > ranked.length * 0.7) bits.push('Quasi ovunque il mare è più caldo del solito.');
        else if (colder > ranked.length * 0.7) bits.push('Quasi ovunque il mare è più freddo del solito.');
        else if (warmer && colder) bits.push(`${warmer} ${warmer === 1 ? 'località è' : 'località sono'} sopra la media, ${colder} sotto.`);
        out.push(bits.join(' '));
      }
    }
    if (months && period) {
      const hi = months.indexOf(Math.max(...months));
      const peak = spots.map((s) => ({ s, v: climateOf(s)?.months[hi] })).filter((x): x is { s: Spot; v: number } => x.v != null).sort((x, y) => x.v - y.v);
      const lo = peak[0], top = peak.at(-1);
      if (lo && top && top.v - lo.v > 4) {
        out.push(`Nel periodo più caldo dell'anno, ${inMonth(MONTHS[hi])}, la media ${period} va da ${deg(lo.v)} ${atPlace(lo.s.name)} a ${deg(top.v)} ${atPlace(top.s.name)}. `
          + 'Il periodo migliore per il bagno dipende quindi molto dal posto, e ogni pagina di località indica il suo.');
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
        `Entro 8 km da ${s.name} ci sono ${beaches.length} spiagge e calette con un nome, tra cui ${list(named)}.`,
        `Le spiagge non mancano ${t.around(s.name)}: ${list(named)}${beaches.length > 4 ? `, e altre ${beaches.length - 4} entro 8 km` : ''}.`,
      ], s.id + 'beach'));
    } else if (beaches.length === 1) {
      out.push(`La spiaggia con un nome più vicina è ${name(beaches[0].n)}, a ${beaches[0].km} km.`);
    }

    const sea: string[] = [];
    const port = near.find((p) => p.t === 'marina' || p.t === 'port');
    if (port) sea.push(`${name(port.n)}${port.km > 1 ? ` (${port.km} km)` : ''}`);
    const light = near.find((p) => p.t === 'lighthouse');
    if (light) sea.push(`${name(light.n)}${light.km > 1 ? ` (${light.km} km)` : ''}`);
    const cape = near.find((p) => p.t === 'cape');
    if (cape) sea.push(name(cape.n));
    const isle = near.find((p) => p.t === 'island');
    if (isle) sea.push(`${name(isle.n)}, al largo`);
    if (sea.length) out.push(`${beaches.length ? 'Sul mare, inoltre' : 'Sul mare'}: ${list(sea)}.`);

    const practical: string[] = [];
    const city = s.pop < 100_000 ? nearestCity(s) : null;
    if (city) practical.push(`La città grande più vicina è ${city.name}, a ${city.km} km.`);
    if (TIDAL_SEAS.includes(s.sea)) {
      practical.push("Qui la marea conta: controllate gli orari prima di fare il bagno o di camminare sulla sabbia scoperta dall'acqua.");
    } else if (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee' || s.sea === 'mer-noire') {
      practical.push("La marea è quasi nulla: il livello dell'acqua si sposta di pochi centimetri nel corso della giornata.");
    }
    const cl = climateOf(s);
    if (cl) {
      const warm = cl.months.map((v, i) => [v, i] as const).filter(([v]) => v >= 21).map(([, i]) => MONTHS[i]);
      const clear = s.sea !== 'mer-noire' && (s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee');
      if (warm.length) {
        practical.push(clear
          ? `Da ${warm[0]} a ${warm.at(-1)} l'acqua supera i 21° in media: è il periodo per maschera e boccaglio senza muta.`
          : `Da ${warm[0]} a ${warm.at(-1)} l'acqua supera i 21° in media, abbastanza per il SUP o il kayak senza muta.`);
      } else if (TIDAL_SEAS.includes(s.sea)) {
        practical.push("L'acqua resta fresca anche d'estate: per restarci a lungo, meglio la muta.");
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
      `${cap(inMonth(m))} l'acqua ${where} è a ${deg(g.avg)} in media (media ${CLIMATE_PERIOD} su ${t.int(g.n)} ${g.n === 1 ? 'punto' : 'punti'} di misura).`,
      `${cap(where)} il mare ${inMonth(m)} è intorno ai ${deg(g.avg)}: è la media ${CLIMATE_PERIOD} dei nostri ${t.int(g.n)} punti di misura.`,
    ], seed + i);
    const dPrev = g.avg - all[prev], dNext = all[next] - g.avg;
    if (i === hi) p += ` È il mese più caldo dell'anno${dNext <= -0.5 ? `, e il calo comincia già ${inMonth(MONTHS[next])}` : ''}.`;
    else if (i === lo) p += " È il mese più freddo dell'anno.";
    else if (Math.abs(dPrev) >= 0.5) {
      p += dPrev > 0 ? ` L'acqua ha preso ${abs(dPrev)} rispetto a ${MONTHS[prev]}` : ` Ha perso ${abs(dPrev)} rispetto a ${MONTHS[prev]}`;
      p += Math.abs(dNext) >= 0.5 ? (dNext > 0 ? ` e prenderà altri ${abs(dNext)} ${inMonth(MONTHS[next])}.` : ` e ne perderà altri ${abs(dNext)} ${inMonth(MONTHS[next])}.`) : '.';
      if (hi === next || hi === (i + 2) % 12) p += ` Il picco arriva ${inMonth(MONTHS[hi])} (${deg(all[hi])}).`;
    } else p += ` Più o meno come ${inMonth(MONTHS[prev])}.`;
    out.push(p);

    const warm = spots.filter((s) => (monthNormal(s, i) ?? 0) >= 20).length;
    const share = Math.round((warm / g.n) * 100);
    let q = g.max - g.min >= 3
      ? `Da un posto all'altro la differenza è grande: ${deg(g.min)} ${atPlace(g.coldest.name)}, ${deg(g.max)} ${atPlace(g.warmest.name)}.`
      : `Da un posto all'altro cambia poco: da ${deg(g.min)} ${atPlace(g.coldest.name)} a ${deg(g.max)} ${atPlace(g.warmest.name)}.`;
    if (warm === 0) q += " In nessun posto l'acqua arriva a 20° in media in quel mese.";
    else if (warm === g.n) q += ' Ovunque supera i 20°.';
    else if (g.n >= 5) q += ` Il ${share >= 1 ? share : '<1'} % delle località ha l'acqua a 20° o più.`;
    out.push(q);

    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 3) {
      const [a, b, c] = ranked, z = ranked.at(-1)!;
      out.push(kind === 'country'
        ? `L'acqua più calda è ${inPlace(a.name)} (${deg(a.avg)}), poi ${inPlace(b.name)} (${deg(b.avg)}) e ${inPlace(c.name)} (${deg(c.avg)}). `
          + `All'opposto, ${inPlace(z.name)}, la media resta a ${deg(z.avg)}.`
        : `Le regioni più calde sono ${a.name} (${deg(a.avg)}), ${b.name} (${deg(b.avg)}) e ${c.name} (${deg(c.avg)}). La più fresca è ${z.name}, a ${deg(z.avg)}.`);
    }

    const bits = g.max - g.min <= 8 ? [feel(g.avg, seed + m)] : [];
    const cold = gear(g.min);
    if (g.max - g.min >= 3 && cold) bits.push(`${cap(atPlace(g.coldest.name))}, il punto più freddo, serve ${cold} per restare un po' in acqua.`);
    const last = lastObserved(spots, i);
    if (last) {
      const d = last.avg - g.avg, y = last.month.slice(0, 4);
      bits.push(Math.abs(d) < 0.5
        ? `${cap(inMonth(m))} ${y} le nostre misure hanno dato ${deg(last.avg)} in media, nella norma.`
        : `${cap(inMonth(m))} ${y} le nostre misure hanno dato ${deg(last.avg)} in media, ${abs(d)} ${d > 0 ? 'sopra' : 'sotto'} la media.`);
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
      q: `Qual è la temperatura ${subject} ${inMonth(m)}?`,
      a: `${deg(g.avg)} in media nel periodo ${CLIMATE_PERIOD}, da ${deg(g.min)} ${atPlace(g.coldest.name)} a ${deg(g.max)} ${atPlace(g.warmest.name)}.`,
    }];
    const ranked = groups.filter((x): x is { name: string; avg: number } => x.avg != null).sort((a, b) => b.avg - a.avg);
    if (ranked.length >= 2) out.push({
      q: `Dov'è più calda l'acqua ${where} ${inMonth(m)}?`,
      a: `${kind === 'country' ? cap(inPlace(ranked[0].name)) : ranked[0].name}, con ${deg(ranked[0].avg)} in media, poi ${kind === 'country' ? inPlace(ranked[1].name) : ranked[1].name} (${deg(ranked[1].avg)}). La località più calda delle nostre misure è ${g.warmest.name} (${deg(g.max)}).`,
    });
    const suit = gear(g.avg);
    out.push({
      q: `Serve la muta ${where} ${inMonth(m)}?`,
      a: !suit
        ? `Di solito no: con ${deg(g.avg)} in media si fa il bagno senza.${g.min < 19 ? ` Tranne ${atPlace(g.coldest.name)}, dove l'acqua scende a ${deg(g.min)}.` : ''}`
        : `Per nuotare a lungo, sì. Con ${deg(g.avg)} in media, serve ${suit}.${g.max >= 22 ? ` I più freddolosi possono puntare su ${g.warmest.name}, a ${deg(g.max)}.` : ''}`,
    });
    out.push({
      q: `In che mese l'acqua è più calda ${where}?`,
      a: `${cap(inMonth(MONTHS[hi]))}, con ${deg(all[hi])} in media. Il più freddo è ${MONTHS[lo]} (${deg(all[lo])}).`,
    });
    return out;
  },
};
