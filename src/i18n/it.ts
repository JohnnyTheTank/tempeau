// Italian interface text and grammar. Same shape as fr.ts.
import type { Dict } from './fr';
import type { SeaForms } from './places';
import { title as T60, desc as D155 } from './fit';

const num = (v: number | null | undefined, digits?: number) =>
  v == null || Number.isNaN(v) ? '—' : (digits == null ? String(v) : v.toFixed(digits)).replace('.', ',');
const int = (n: number) => n.toLocaleString('it-IT');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayFmt = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/** "a Nizza", "ad Alghero" */
const atPlace = (name: string) => (/^[Aa]/.test(name) ? `ad ${name}` : `a ${name}`);
/** "a luglio", "ad agosto" */
const inMonth = (m: string) => (/^a/.test(m) ? `ad ${m}` : `a ${m}`);

// Countries and regions that need an article or "a" ("nei Paesi Bassi", "alle Canarie", "a Creta").
const IN_PLACE: Record<string, string> = {
  'Regno Unito': 'nel Regno Unito', 'Paesi Bassi': 'nei Paesi Bassi', 'Isole Fær Øer': 'nelle Isole Fær Øer',
  Malta: 'a Malta', Cipro: 'a Cipro', Monaco: 'a Monaco',
  Canarie: 'alle Canarie', Baleari: 'alle Baleari', Azzorre: 'alle Azzorre', Madera: 'a Madera', Creta: 'a Creta',
  'Isole Ionie': 'nelle Isole Ionie', 'Paesi Baschi': 'nei Paesi Baschi', Asturie: 'nelle Asturie', Marche: 'nelle Marche',
  Lazio: 'nel Lazio', Peloponneso: 'nel Peloponneso', 'Egeo Meridionale': "nell'Egeo Meridionale", 'Egeo Settentrionale': "nell'Egeo Settentrionale",
  'Paesi della Loira': 'nei Paesi della Loira', 'Alta Francia': "nell'Alta Francia", 'Nuova Aquitania': 'in Nuova Aquitania',
  'Provenza-Alpi-Costa Azzurra': 'in Provenza-Alpi-Costa Azzurra', Gotland: 'a Gotland', 'Fiordi occidentali': 'nei Fiordi occidentali',
  'Regione della Capitale': 'nella Regione della Capitale', Est: "nell'est dell'Islanda", Ovest: "nell'ovest dell'Islanda",
  Sud: "nel sud dell'Islanda", Nordest: "nel nord-est dell'Islanda", Nordovest: "nel nord-ovest dell'Islanda",
  'Penisola meridionale': 'nella Penisola meridionale', 'Comunità Valenciana': 'nella Comunità Valenciana',
  'Grecia Centrale': 'nella Grecia Centrale', 'Grecia Occidentale': 'nella Grecia Occidentale',
  'Macedonia Centrale': 'nella Macedonia Centrale', 'Macedonia Orientale e Tracia': 'nella Macedonia Orientale e Tracia',
  'Bassa Sassonia': 'in Bassa Sassonia', 'Città libera anseatica di Brema': 'a Brema', Brema: 'a Brema',
};
const inPlace = (name: string) => IN_PLACE[name] ?? `in ${name}`;
// Regions named after their main town: a district or a province reads better ("nel distretto di Faro").
const REGION_KIND: Record<string, string> = {
  portugal: 'nel distretto di', chypre: 'nel distretto di', bulgarie: 'nella provincia di', roumanie: 'nella provincia di',
  albanie: 'nella prefettura di', croatie: 'nella regione di', estonie: 'nella contea di', suede: 'nella contea di', norvege: 'nella contea di',
};
const TOWN_REGIONS = new Set(['malte', 'montenegro', 'slovenie', 'monaco', 'lettonie', 'lituanie', 'iles-feroe']);

export const it: Dict = {
  lang: 'it',
  months: MONTHS,
  num, int, cap,
  places: (n: number) => `${int(n)} ${n === 1 ? 'località' : 'località'}`,
  formatDay: (iso: string) => dayFmt.format(new Date(`${iso}T12:00:00Z`)),
  monthDay: (iso: string) => {
    const d = Number(iso.slice(8, 10));
    return `${d === 1 ? '1º' : d} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
  },
  updated: (d: Date) => {
    const day = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' }).format(d);
    const time = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }).format(d);
    return `Aggiornato il ${day} alle ${time}`;
  },
  longDate: (d: Date) => d.toLocaleDateString('it-IT', { dateStyle: 'long' }),
  ccLang: 'it',

  atPlace,
  ofPlace: (name: string) => `di ${name}`,
  inPlace,
  inRegion: (name: string, countryKey?: string) => {
    if (IN_PLACE[name]) return IN_PLACE[name];
    if (countryKey && REGION_KIND[countryKey]) return `${REGION_KIND[countryKey]} ${name}`;
    if (countryKey && TOWN_REGIONS.has(countryKey)) return atPlace(name);
    return `in ${name}`;
  },
  inDept: (name: string) => `nel dipartimento ${/^[AEIOUYÉÈH]/i.test(name) ? `dell'${name}` : /s$/.test(name) ? `delle ${name}` : `del ${name}`}`,
  around: (name: string) => `intorno ${atPlace(name)}`,
  monthSpan: (list: string[]) => (list.length === 1 ? inMonth(list[0]) : `da ${list[0]} a ${list.at(-1)}`),
  inMonth,
  fromTo: (lo: number, loName: string, hi: number, hiName: string, d = 1) => `Da ${num(lo, d)}° ${atPlace(loName)} a ${num(hi, d)}° ${atPlace(hiName)}.`,
  range: (a: string, b: string) => `da ${a} a ${b}`,

  comfort(t: number | null) {
    if (t == null) return { label: 'Non disponibile', detail: 'Nessuna misura recente per questo punto.' };
    if (t < 14) return { label: 'Molto fredda', detail: 'Senza muta, quasi tutti escono dopo due o tre minuti.' };
    if (t < 17) return { label: 'Fredda', detail: 'Si entra stringendo i denti. Senza muta, un bagno dura di rado più di dieci minuti.' };
    if (t < 20) return { label: 'Fresca', detail: "All'inizio toglie il fiato, poi passa se si nuota." };
    if (t < 23) return { label: 'Gradevole', detail: 'Si entra senza esitare troppo e si può restare a lungo.' };
    if (t < 26) return { label: 'Calda', detail: "Si può restare in acqua a lungo, anche con i bambini." };
    return { label: 'Molto calda', detail: 'Quasi tiepida: non rinfresca più granché.' };
  },
  wetsuit(t: number | null) {
    if (t == null) return '—';
    if (t < 10) return '5/4 mm, calzari e cappuccio';
    if (t < 13) return 'da 4/3 a 5/4 mm';
    if (t < 16) return '4/3 mm';
    if (t < 19) return '3/2 mm';
    if (t < 22) return 'Shorty o top in neoprene';
    return 'Non serve';
  },

  ui: {
    home: 'Home',
    homeAria: 'SeaTemp, home',
    mainNav: 'Navigazione principale',
    crumbs: 'Percorso',
    countries: 'Paesi',
    months: 'Mese per mese',
    seas: 'Mari e oceani',
    guides: 'Guide',
    allCountries: 'Tutti i paesi, mese per mese →',
    allMonths: "Il calendario di tutta l'Europa →",
    allSeas: 'Tutti i mari →',
    searchCity: 'Cerca una località',
    searchDialog: 'Cerca una località',
    searchPlaceholder: 'Una città, un paese, un mare…',
    close: 'Chiudi',
    menu: 'Menu',
    nearMe: 'Vicino a me',
    further: 'Altro',
    guidesLink: 'Guide al bagno',
    language: 'Lingua',
    search: {
      popular: 'Le più cercate:',
      none: (q: string) => `Nessun risultato per «${q}».`,
      kinds: { country: 'Paese', region: 'Regione', dept: 'Dipartimento', sea: 'Mare', month: 'Mese', guide: 'Guida' },
      noGeo: 'Il browser non dà accesso alla posizione.',
      locating: 'Ricerca della posizione…',
      far: (km: number) => `La costa più vicina è a ${km} km.`,
      near: 'Le più vicine a te:',
      denied: 'Posizione negata o non disponibile. Scrivi il nome di una località.',
    },
    footer: {
      disclaimer: "SeaTemp indica la temperatura dell'acqua di oltre 3.500 spiagge e località costiere in Europa, aggiornata in tempo reale appena sono disponibili le misure satellitari.",
      nav: 'Tutti i mari e i paesi',
      seas: 'I mari',
      countries: 'I paesi',
      months: 'Mese per mese',
      swimIn: (m: string) => `Fare il bagno ${inMonth(m)}`,
      site: 'Il sito',
      legal: 'Note legali',
      privacy: 'Privacy',
      cookies: 'Gestisci i cookie',
      credits: 'Crediti fotografici',
      data: "Temperatura dell'acqua e onde: E.U. Copernicus Marine Service Information; misura satellitare: NOAA Coral Reef Watch (CoralTemp); medie: NOAA OISST v2.1. Località:",
      maps: 'Mappe:',
      osm: 'contributori di OpenStreetMap',
    },
    map: {
      label: (title: string) => `Mappa: ${title}`,
      ctrl: 'Ctrl + rotellina per ingrandire la mappa',
      mac: '⌘ + rotellina per ingrandire la mappa',
      touch: 'Usa due dita per spostare la mappa',
      more: 'Dettagli e storico →',
    },
    gauge: (v: string, min: number, max: number, normal: string | null) => `${v} °C su una scala da ${min} a ${max} °C${normal ? `, media stagionale ${normal} °C` : ''}`,
    gaugeNormal: (n: string) => `Media stagionale: ${n} °C`,
    noReading: 'Nessuna misura',
    ad: 'Pubblicità',
    photo: {
      takenAt: (from: string, km: number) => `Foto scattata ${atPlace(from)} (a ${km} km). `,
      photo: 'Foto',
      cropped: 'ritagliata',
      credits: 'Crediti fotografici',
      source: 'fonte',
      footer: 'Foto da Wikimedia Commons, ritagliate.',
      viewOf: (name: string) => `Veduta di ${name}`,
      viewNear: (name: string) => `Veduta vicino ${atPlace(name)}`,
    },
    affiliate: {
      label: 'Link di affiliazione',
      title: (at: string) => `Dove dormire ${at}`,
      text: 'Hotel, appartamenti e campeggi vicino alla spiaggia, con la disponibilità del momento.',
      link: 'Vedi gli alloggi su Booking',
    },
    table: {
      place: 'Località', region: 'Regione', water: 'Acqua', normal: 'Media', zone: 'Zona', average: 'Media', range: 'Da … a …',
      swim: 'Bagno', today: 'Oggi', sea: 'Mare', seas: 'Mari', country: 'Paese', dept: 'Dipartimento', depts: 'Dipartimenti',
    },
    heat: {
      normal: 'Media',
      normalTitle: (m: string, v: string, period?: string) => `${m}: ${v} °C in media${period ? ` (${period})` : ''}`,
      periodTitle: (period: string) => `Media ${period}`,
      cellTitle: (m: string, y: string, avg: string, min: string, max: string, d: string | null) => `${m} ${y}: ${avg} °C (da ${min} a ${max} °C)${d ? `, ${d} °C rispetto alla media` : ''}`,
      matrixTitle: (name: string, m: string, v: string) => `${name} ${inMonth(m)}: ${v} °C in media`,
    },
    chart: {
      normalWord: 'media',
      shortMonth: (m: string) => m.slice(0, 3),
      title: (at: string) => `Temperatura del mare ${at} negli ultimi 60 giorni`,
      measured: 'Temperatura misurata',
      normal: (period: string) => `Media ${period}`,
    },
    hub: {
      avgToday: 'Media di oggi',
      warmest: "L'acqua più calda",
    },
    faq: 'Domande frequenti',
    lastYears: 'Gli ultimi anni',
    otherMonths: 'Gli altri mesi',
    readMore: 'Tutte le guide →',
    updatedOn: (date: string) => `Aggiornato il ${date}`,
  },

  seaTitle: (f: SeaForms) => `Temperatura ${f.of}`,
  waterIn: (where: string) => `Temperatura del mare ${where}`,
  home: {
    title: 'Temperatura del mare oggi in Europa, spiaggia per spiaggia',
    description: (n: number) => `Temperatura del mare oggi in ${int(n)} località costiere d'Europa, dalla Norvegia a Cipro: mappa, classifica del giorno e confronto con la media.`,
    h1: "La temperatura dell'acqua di ogni spiaggia",
    sub: (n: number) => `${int(n)} spiagge in Europa`,
    europe: 'Media Europa',
    vsNormal: (deg: string | null, below: boolean) => deg ? `${deg}° ${below ? 'sotto' : 'sopra'} la media stagionale` : 'Vicina alla media stagionale',
    mapLabel: 'Mappa della temperatura del mare in Europa oggi',
    warmestEurope: "Le più calde d'Europa",
    warmestHome: (country: string) => `Le più calde ${inPlace(country)}`,
    whereToGo: 'Dove andare',
    bySea: 'Mare per mare',
    byCountry: 'Paese per paese',
    guides: 'Guide',
    howTo: 'Come leggere queste temperature',
  },
  spot: {
    title: (at: string, w: string | null) => T60(`Temperatura del mare ${at} oggi${w ? `: ${w}°C` : ''} | SeaTemp`, `Temperatura del mare ${at} oggi${w ? `: ${w}°C` : ''}`, `Temperatura del mare ${at}${w ? `: ${w}°C` : ''}`),
    h1: (at: string) => `Temperatura del mare ${at}`,
    degrees: (v: string) => `${v} gradi`,
    measured: (day: string) => `Misura satellitare di ${day}`,
    noReading: 'Nessuna misura recente',
    normal: 'Media stagionale',
    yearAgo: 'Un anno fa',
    week: 'In 7 giorni',
    wetsuit: 'Muta',
    mapTitle: (name: string) => `La mappa intorno ${atPlace(name)}`,
    mapLabel: (name: string) => `Mappa delle temperature del mare intorno ${atPlace(name)}`,
    nearby: 'Nei dintorni',
    last60: 'Gli ultimi 60 giorni',
    seasons: 'Stagione per stagione',
    around: 'Spiagge, porti e fari',
    seeAlso: 'Vedi anche',
    seaMonth: (short: string, m: string) => `${short}: l'acqua ${inMonth(m)}`,
    now: 'Adesso',
    afternoon: (tomorrow: boolean) => (tomorrow ? 'Domani pomeriggio' : 'Oggi pomeriggio'),
    waves: (m: string, from: string) => `onde di ${m} m (${from})`,
    calm: 'mare calmo',
    next7: 'I prossimi 7 giorni',
    day: 'Giorno', water: 'Acqua', wavesCol: 'Onde',
    today: 'Oggi',
    satellite: 'Misura satellitare',
    forecastNote: "Previsione del modello oceanico Copernicus Marine (Mercator). Onde: altezza massima della giornata e direzione da cui arrivano.",
    compass: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    shortDay: (iso: string) => new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)),
  },
  country: {
    title: (where: string) => T60(`Temperatura del mare ${where} oggi e mese per mese`, `Temperatura del mare ${where} oggi`),
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      D155(`Temperatura del mare ${where} oggi${avg ? `: ${avg}°C in media` : ''}${warm ? `, fino a ${warm.v}°C ${atPlace(warm.name)}` : ''}. Mappa di ${int(n)} spiagge, classifica del giorno e medie mensili.`, `Temperatura del mare ${where} oggi${avg ? `: ${avg}°C in media` : ''}${warm ? `, fino a ${warm.v}°C ${atPlace(warm.name)}` : ''}. Mappa di ${int(n)} spiagge e classifica del giorno.`),
    avgOver: (n: number) => `Media su ${n} località`,
    topByRegion: 'La più calda, regione per regione',
    regions: (where: string) => `Le regioni ${where.replace(/^in /, 'della ').replace(/^nel /, 'del ').replace(/^nei /, 'dei ').replace(/^nelle /, 'delle ').replace(/^a /, 'di ')}`,
    byDept: 'Dipartimento per dipartimento',
    warmest: (where: string) => `L'acqua più calda ${where}`,
    now: (where: string) => `Il mare ${where} in questo momento`,
    byMonth: (where: string) => `Temperatura del mare ${where} mese per mese`,
    all: (where: string) => `Tutte le destinazioni ${where}`,
  },
  region: {
    title: (where: string, country: string) => T60(`Temperatura del mare ${where} (${country}) oggi`, `Temperatura del mare ${where} oggi`, `Temperatura del mare ${where}`),
    description: (where: string, country: string, avg: string | null, n: number) =>
      D155(`Temperatura del mare ${where} (${country}) oggi${avg ? `: ${avg}°C in media` : ''}. Mappa di ${int(n)} ${n === 1 ? 'spiaggia' : 'spiagge'}, classifica del giorno e medie mensili.`, `Temperatura del mare ${where} oggi${avg ? `: ${avg}°C in media` : ''}. Mappa di ${int(n)} ${n === 1 ? 'spiaggia' : 'spiagge'}, classifica del giorno e medie mensili.`, `Temperatura del mare ${where} oggi${avg ? `: ${avg}°C in media` : ''}. Mappa di ${int(n)} ${n === 1 ? 'spiaggia' : 'spiagge'}.`),
    towns: 'Le località e le spiagge',
    byDept: 'Per dipartimento',
    deptChip: (name: string, n: number) => `${name} · ${n} località`,
    byTown: (where: string) => `Temperatura del mare ${where}, località per località`,
  },
  dept: {
    title: (where: string, code: string) => T60(`Temperatura del mare ${where} (${code}) oggi e mese per mese`, `Temperatura del mare ${where} (${code}) oggi`, `Temperatura del mare ${where} oggi`),
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      D155(`Temperatura del mare ${where} oggi${avg ? `: ${avg}°C in media` : ''}${warm ? `, ${warm.v}°C al massimo ${atPlace(warm.name)}` : ''}. Mappa di ${n} spiagge e porti, medie mensili.`, `Temperatura del mare ${where} oggi${avg ? `: ${avg}°C in media` : ''}. Mappa di ${n} spiagge e porti, medie mensili.`),
    beaches: (where: string) => `Le spiagge ${where.replace(/^nel /, 'del ')}`,
    byMonth: 'Mese per mese',
    elsewhere: (inRegion: string) => `Altrove ${inRegion}`,
    wholeRegion: 'Tutta la regione',
    wholeCountry: 'Tutta la Francia',
  },
  sea: {
    title: (f: SeaForms) => T60(`Temperatura ${f.of} oggi e mese per mese`, `Temperatura ${f.of} oggi`, `Temperatura ${f.of}`),
    description: (f: SeaForms, avg: string | null, range: [string, string] | null, n: number) =>
      D155(`Temperatura ${f.of} oggi${avg ? `: ${avg}°C in media` : ''}${range ? `, da ${range[0]}°C a ${range[1]}°C` : ''}. Mappa di ${int(n)} spiagge, classifica per paese e medie mensili.`, `Temperatura ${f.of} oggi${avg ? `: ${avg}°C in media` : ''}. Mappa di ${int(n)} spiagge e classifica per paese.`),
    avgOver: (n: number) => `Media di oggi su ${int(n)} località`,
    topByCountry: 'La più calda, paese per paese',
    today: (short: string) => `${short}: la situazione di oggi`,
    normalOfMonth: (m: string, avg: string, min: string, max: string) => `Media di ${m}: ${avg}°, da ${min}° a ${max}° a seconda del luogo.`,
    monthLink: (f: SeaForms, m: string) => `La temperatura ${f.of} ${inMonth(m)} →`,
    whereToday: (f: SeaForms) => `Dove fare il bagno ${f.in} oggi`,
    frenchCoast: 'Sulla costa francese',
    warmest: "L'acqua più calda",
    coldest: "L'acqua più fredda",
    byMonth: (f: SeaForms) => `Temperatura ${f.of} mese per mese`,
    allTowns: (f: SeaForms) => `Tutte le località ${f.of}`,
    others: 'Gli altri mari',
  },
  seas: {
    title: "Temperatura dei mari d'Europa oggi e mese per mese",
    description: (n: number, period: string) => `La temperatura dell'acqua oggi in ${n} mari d'Europa, dal Mediterraneo al Baltico, e la media di ogni mese (misure ${period}).`,
    h1: 'Temperatura dei mari e degli oceani',
    avgIn: (n: number) => `Media di oggi in ${n} mari`,
    top: 'Il mare più caldo oggi',
    all: 'Tutti i mari',
    ranking: 'La classifica del giorno',
    subSeas: "Adriatico, Egeo, Ionio e Tirreno fanno parte del Mediterraneo: le loro spiagge contano in entrambe le righe.",
    byMonth: 'Mare per mare, mese per mese',
  },
  countries: {
    title: "Temperatura del mare in Europa, paese per paese",
    description: (n: number, spots: number, period: string) => `La temperatura dell'acqua oggi in ${n} paesi europei e ${int(spots)} spiagge, e la media di ogni mese (misure ${period}).`,
    h1: 'Temperatura del mare, paese per paese',
    avgIn: (n: number) => `Media di oggi in ${n} paesi`,
    top: 'Il paese più caldo oggi',
    all: 'Tutti i paesi',
    ranking: 'La classifica del giorno',
    byMonth: 'Paese per paese, mese per mese',
    franceByDept: 'La Francia, dipartimento per dipartimento',
  },
  month: {
    title: (m: string) => T60(`Temperatura del mare ${inMonth(m)}: dove fare il bagno`, `Temperatura del mare in Europa ${inMonth(m)}`),
    description: (m: string, n: number, range: [string, string] | null, period: string) =>
      D155(`Temperatura del mare ${inMonth(m)} in ${int(n)} spiagge d'Europa${range ? `, da ${range[0]}°C a ${range[1]}°C` : ''}. Dove l'acqua è più calda ${inMonth(m)} (misure ${period}).`, `Temperatura del mare ${inMonth(m)} in ${int(n)} spiagge d'Europa: dove l'acqua è più calda (misure ${period}).`),
    h1: (m: string) => `Dove fare il bagno ${inMonth(m)}?`,
    europe: 'in Europa',
    subjectEurope: 'del mare in Europa',
    byCountry: (m: string) => `L'acqua ${inMonth(m)}, paese per paese`,
    bySea: (m: string) => `L'acqua ${inMonth(m)}, mare per mare`,
    todayEurope: 'La temperatura del mare oggi',
    indexTitle: 'Temperatura del mare in Europa mese per mese',
    indexDescription: (n: number, period: string) => `La temperatura media del mare ogni mese in ${int(n)} spiagge d'Europa (misure ${period}): dove fare il bagno, paese per paese e mare per mare.`,
    indexH1: 'Dove fare il bagno, mese per mese',
    pick: 'Scegli un mese',
    countriesTitle: 'Paese per paese',
    seasTitle: 'Mare per mare',
    countryTitle: (where: string, m: string) => T60(`Temperatura del mare ${where} ${inMonth(m)}: dove fare il bagno`, `Temperatura del mare ${where} ${inMonth(m)}`),
    countryDescription: (where: string, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      D155(`Temperatura del mare ${where} ${inMonth(m)}${g ? `: ${g.avg}°C in media, da ${g.min}°C a ${g.max}°C a seconda della costa` : ''}. Regione per regione e località per località (misure ${period}).`, `Temperatura del mare ${where} ${inMonth(m)}${g ? `: ${g.avg}°C in media, da ${g.min}°C a ${g.max}°C` : ''}. Località per località (misure ${period}).`),
    countryH1: (where: string, m: string) => `Temperatura del mare ${where} ${inMonth(m)}`,
    subject: (where: string) => `dell'acqua ${where}`,
    byRegion: (country: string, m: string) => `${country} ${inMonth(m)}, regione per regione`,
    byDept: (M: string) => `${M}, dipartimento per dipartimento`,
    todayIn: (where: string) => `La temperatura del mare ${where} oggi`,
    seaTitle: (f: SeaForms, m: string) => T60(`Temperatura ${f.of} ${inMonth(m)}: dove fare il bagno`, `Temperatura ${f.of} ${inMonth(m)}`),
    seaDescription: (f: SeaForms, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      D155(`Temperatura ${f.of} ${inMonth(m)}${g ? `: ${g.avg}°C in media, da ${g.min}°C a ${g.max}°C a seconda del luogo` : ''}. Paese per paese e località per località (misure ${period}).`, `Temperatura ${f.of} ${inMonth(m)}${g ? `: ${g.avg}°C in media, da ${g.min}°C a ${g.max}°C` : ''}. Località per località (misure ${period}).`),
    seaH1: (f: SeaForms, m: string) => `Temperatura ${f.of} ${inMonth(m)}`,
    seaSubject: (f: SeaForms) => f.of,
    seaByCountry: (f: SeaForms, m: string) => `${f.short} ${inMonth(m)}, paese per paese`,
    frenchCoast: (m: string) => `Sulla costa francese ${inMonth(m)}`,
    frenchCoastIntro: 'Dipartimento per dipartimento.',
    seaToday: (f: SeaForms) => `La temperatura ${f.of} oggi`,
    avgLabel: (m: string, period: string) => `Media ${inMonth(m)} (${period})`,
    warmestIn: (m: string) => `La più calda ${inMonth(m)}`,
    swim: (where: string, m: string) => `Fare il bagno ${where} ${inMonth(m)}`,
    todayDefault: 'La temperatura del mare oggi',
    inMonthCol: (m: string) => cap(inMonth(m)),
    warmestWaters: (m: string) => `L'acqua più calda ${inMonth(m)}`,
  },
  guides: {
    title: "Guide al bagno: quando e dove l'acqua è buona | SeaTemp",
    description: "Da quale temperatura l'acqua è gradevole, che muta mettere, dove fare il bagno in autunno: risposte brevi, con i numeri.",
    h1: 'Guide al bagno',
  },
};
