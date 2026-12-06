// German interface text and grammar. Same shape as fr.ts.
import type { Dict } from './fr';
import type { SeaForms } from './places';

const num = (v: number | null | undefined, digits?: number) =>
  v == null || Number.isNaN(v) ? '—' : (digits == null ? String(v) : v.toFixed(digits)).replace('.', ',');
const int = (n: number) => n.toLocaleString('de-DE');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayFmt = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

// Places that need an article or "auf" ("in der Bretagne", "auf Kreta", "in den Niederlanden").
const IN_PLACE: Record<string, string> = {
  // countries
  'Vereinigtes Königreich': 'im Vereinigten Königreich', Niederlande: 'in den Niederlanden', Färöer: 'auf den Färöern',
  Malta: 'auf Malta', Zypern: 'auf Zypern',
  // regions
  Bretagne: 'in der Bretagne', Normandie: 'in der Normandie', Korsika: 'auf Korsika',
  'Nouvelle-Aquitaine': 'in der Region Nouvelle-Aquitaine', 'Hauts-de-France': 'in der Region Hauts-de-France',
  'Pays de la Loire': 'in der Region Pays de la Loire', "Provence-Alpes-Côte d'Azur": "in der Region Provence-Alpes-Côte d'Azur",
  Toskana: 'in der Toskana', 'Emilia-Romagna': 'in der Emilia-Romagna', Basilikata: 'in der Basilikata', Abruzzen: 'in den Abruzzen',
  Marken: 'in den Marken', Sizilien: 'auf Sizilien', Sardinien: 'auf Sardinien', Molise: 'im Molise', Latium: 'im Latium',
  'Kanarische Inseln': 'auf den Kanarischen Inseln', Balearen: 'auf den Balearen', Baskenland: 'im Baskenland',
  Azoren: 'auf den Azoren', Madeira: 'auf Madeira',
  Kreta: 'auf Kreta', 'Südliche Ägäis': 'in der Südlichen Ägäis', 'Nördliche Ägäis': 'in der Nördlichen Ägäis',
  'Ionische Inseln': 'auf den Ionischen Inseln', Peloponnes: 'auf dem Peloponnes',
  Hauptstadtregion: 'in der Hauptstadtregion', Seeland: 'auf Seeland', Gotland: 'auf Gotland',
  Osten: 'im Osten Islands', Westen: 'im Westen Islands', Süden: 'im Süden Islands', Nordosten: 'im Nordosten Islands',
  Nordwesten: 'im Nordwesten Islands', Westfjorde: 'in den Westfjorden', 'Südliche Halbinsel': 'auf der Südlichen Halbinsel',
  Eysturoy: 'auf Eysturoy', Nordoyar: 'auf den Nordinseln', Sandoy: 'auf Sandoy', Streymoy: 'auf Streymoy', Suduroy: 'auf Suðuroy', Vagar: 'auf Vágar',
};
const inPlace = (name: string) => IN_PLACE[name] ?? `in ${name}`;
const atPlace = (name: string) => `in ${name}`;

export const de: Dict = {
  lang: 'de',
  months: MONTHS,
  num, int, cap,
  places: (n: number) => `${int(n)} ${n === 1 ? 'Ort' : 'Orte'}`,
  formatDay: (iso: string) => dayFmt.format(new Date(`${iso}T12:00:00Z`)),
  monthDay: (iso: string) => `${Number(iso.slice(8, 10))}. ${MONTHS[Number(iso.slice(5, 7)) - 1]}`,
  updated: (d: Date) => {
    const day = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' }).format(d);
    const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(d);
    return `Aktualisiert am ${day} um ${time} Uhr`;
  },
  longDate: (d: Date) => d.toLocaleDateString('de-DE', { dateStyle: 'long' }),
  ccLang: 'de',

  atPlace,
  ofPlace: (name: string) => `von ${name}`,
  inPlace,
  inRegion: (name: string) => inPlace(name),
  inDept: (name: string) => `im Département ${name}`,
  around: (name: string) => `rund um ${name}`,
  monthSpan: (list: string[]) => (list.length === 1 ? `im ${list[0]}` : `von ${list[0]} bis ${list.at(-1)}`),
  inMonth: (m: string) => `im ${m}`,
  fromTo: (lo: number, loName: string, hi: number, hiName: string, d = 1) => `Von ${num(lo, d)}° in ${loName} bis ${num(hi, d)}° in ${hiName}.`,
  range: (a: string, b: string) => `${a} bis ${b}`,

  comfort(t: number | null) {
    if (t == null) return { label: 'Keine Daten', detail: 'Keine aktuelle Messung für diesen Ort.' };
    if (t < 14) return { label: 'Sehr kalt', detail: 'Ohne Neoprenanzug sind die meisten nach zwei, drei Minuten wieder draußen.' };
    if (t < 17) return { label: 'Kalt', detail: 'Man geht mit zusammengebissenen Zähnen rein. Ohne Neoprenanzug dauert ein Bad selten länger als zehn Minuten.' };
    if (t < 20) return { label: 'Frisch', detail: 'Beim Reingehen zieht es, beim Schwimmen geht es dann.' };
    if (t < 23) return { label: 'Angenehm', detail: 'Man geht ohne langes Zögern rein und kann eine ganze Weile bleiben.' };
    if (t < 26) return { label: 'Warm', detail: 'Man kann lange im Wasser bleiben, auch mit Kindern.' };
    return { label: 'Sehr warm', detail: 'Fast lauwarm: Abkühlung bringt das Wasser kaum noch.' };
  },
  wetsuit(t: number | null) {
    if (t == null) return '—';
    if (t < 10) return '5/4 mm, Schuhe und Haube';
    if (t < 13) return '4/3 bis 5/4 mm';
    if (t < 16) return '4/3 mm';
    if (t < 19) return '3/2 mm';
    if (t < 22) return 'Shorty oder Neopren-Top';
    return 'Nicht nötig';
  },

  ui: {
    home: 'Startseite',
    homeAria: 'SeaTemp, Startseite',
    mainNav: 'Hauptnavigation',
    crumbs: 'Brotkrumen-Navigation',
    countries: 'Länder',
    months: 'Monat für Monat',
    seas: 'Meere',
    guides: 'Ratgeber',
    allCountries: 'Alle Länder, Monat für Monat →',
    allMonths: 'Der Kalender für ganz Europa →',
    allSeas: 'Alle Meere →',
    searchCity: 'Ort suchen',
    searchDialog: 'Einen Ort suchen',
    searchPlaceholder: 'Ein Ort, ein Strand…',
    close: 'Schließen',
    menu: 'Menü',
    nearMe: 'In meiner Nähe',
    further: 'Mehr',
    guidesLink: 'Ratgeber Baden',
    language: 'Sprache',
    search: {
      popular: 'Oft gesucht:',
      none: (q: string) => `Kein Küstenort gefunden für „${q}“.`,
      noGeo: 'Ihr Browser gibt keinen Zugriff auf den Standort.',
      locating: 'Standort wird gesucht…',
      far: (km: number) => `Die nächste Küste ist ${km} km entfernt.`,
      near: 'In Ihrer Nähe:',
      denied: 'Standort abgelehnt oder nicht verfügbar. Geben Sie stattdessen einen Ortsnamen ein.',
    },
    footer: {
      disclaimer: 'SeaTemp zeigt die Wassertemperatur an mehr als 3.500 Stränden und Küstenorten in Europa, in Echtzeit aktualisiert, sobald neue Satellitenmessungen vorliegen.',
      nav: 'Alle Meere und Länder',
      seas: 'Meere',
      countries: 'Länder',
      months: 'Monat für Monat',
      swimIn: (m: string) => `Baden im ${m}`,
      site: 'Über die Seite',
      legal: 'Impressum',
      privacy: 'Datenschutz',
      cookies: 'Cookie-Einstellungen',
      credits: 'Bildnachweis',
      data: 'Wassertemperatur und Wellen: E.U. Copernicus Marine Service Information; Satellitenmessung: NOAA Coral Reef Watch (CoralTemp); Normalwerte: NOAA OISST v2.1. Orte:',
      maps: 'Karten:',
      osm: 'OpenStreetMap-Mitwirkende',
    },
    map: {
      label: (title: string) => `Karte: ${title}`,
      ctrl: 'Strg + Mausrad zum Zoomen der Karte',
      mac: '⌘ + Mausrad zum Zoomen der Karte',
      touch: 'Mit zwei Fingern die Karte bewegen',
      more: 'Details und Verlauf →',
    },
    gauge: (v: string, min: number, max: number, normal: string | null) => `${v} °C auf einer Skala von ${min} bis ${max} °C${normal ? `, Normalwert ${normal} °C` : ''}`,
    gaugeNormal: (n: string) => `Normalwert: ${n} °C`,
    noReading: 'Keine Messung',
    ad: 'Anzeige',
    photo: {
      takenAt: (from: string, km: number) => `Foto aufgenommen in ${from} (${km} km entfernt). `,
      photo: 'Foto',
      cropped: 'zugeschnitten',
      credits: 'Bildnachweis',
      source: 'Quelle',
      footer: 'Fotos von Wikimedia Commons, zugeschnitten.',
      viewOf: (name: string) => `Blick auf ${name}`,
      viewNear: (name: string) => `Blick bei ${name}`,
    },
    affiliate: {
      label: 'Partnerlink',
      title: (at: string) => `Übernachten ${at}`,
      text: 'Hotels, Ferienwohnungen und Campingplätze in Strandnähe, mit aktueller Verfügbarkeit.',
      link: 'Unterkünfte bei Booking ansehen',
    },
    table: {
      place: 'Ort', region: 'Region', water: 'Wasser', normal: 'Normal', zone: 'Gebiet', average: 'Mittel', range: 'Von … bis …',
      swim: 'Baden', today: 'Heute', sea: 'Meer', seas: 'Meere', country: 'Land', dept: 'Département', depts: 'Départements',
    },
    heat: {
      normal: 'Normal',
      normalTitle: (m: string, v: string, period?: string) => `${m}: ${v} °C im Mittel${period ? ` (${period})` : ''}`,
      periodTitle: (period: string) => `Mittel ${period}`,
      cellTitle: (m: string, y: string, avg: string, min: string, max: string, d: string | null) => `${m} ${y}: ${avg} °C (${min} bis ${max} °C)${d ? `, ${d} °C gegenüber dem Normalwert` : ''}`,
      matrixTitle: (name: string, m: string, v: string) => `${name} im ${m}: ${v} °C im Mittel`,
    },
    chart: {
      normalWord: 'normal',
      shortMonth: (m: string) => `${m.slice(0, 3)}.`,
      title: (at: string) => `Wassertemperatur ${at} in den letzten 60 Tagen`,
      measured: 'Gemessene Temperatur',
      normal: (period: string) => `Normalwert ${period}`,
    },
    hub: {
      avgToday: 'Mittel heute',
      warmest: 'Wärmstes Wasser',
    },
    faq: 'Häufige Fragen',
    lastYears: 'Die letzten Jahre',
    otherMonths: 'Die anderen Monate',
    readMore: 'Alle Ratgeber →',
    updatedOn: (date: string) => `Aktualisiert am ${date}`,
  },

  seaTitle: (f: SeaForms) => `Wassertemperatur ${f.of}`,
  waterIn: (where: string) => `Wassertemperatur ${where}`,
  home: {
    title: 'Wassertemperatur heute: Meer und Strände in Europa | SeaTemp',
    description: (n: number) => `Die Wassertemperatur heute in ${int(n)} Küstenorten in ganz Europa, von der Ostsee bis Zypern. Karte, Rangliste des Tages und Vergleich mit dem Normalwert der Jahreszeit.`,
    h1: "Die Wassertemperatur an jedem Strand",
    sub: (n: number) => `${int(n)} Strände in Europa`,
    europe: 'Mittel Europa',
    vsNormal: (deg: string | null, below: boolean) => deg ? `${deg}° ${below ? 'unter' : 'über'} dem Normalwert der Jahreszeit` : 'Nahe am Normalwert der Jahreszeit',
    mapLabel: 'Karte der Wassertemperatur in Europa heute',
    warmestEurope: 'Am wärmsten in Europa',
    warmestHome: (country: string) => `Am wärmsten ${inPlace(country)}`,
    whereToGo: 'Wohin',
    bySea: 'Meer für Meer',
    byCountry: 'Land für Land',
    guides: 'Ratgeber',
    howTo: 'So liest man diese Temperaturen',
  },
  spot: {
    title: (at: string, w: string | null) => `Wassertemperatur ${at} heute${w ? `: ${w}°C` : ''} | SeaTemp`,
    h1: (at: string) => `Wassertemperatur ${at}`,
    degrees: (v: string) => `${v} Grad`,
    measured: (day: string) => `Satellitenmessung vom ${day}`,
    noReading: 'Keine aktuelle Messung',
    normal: 'Normalwert',
    yearAgo: 'Vor einem Jahr',
    week: 'In 7 Tagen',
    wetsuit: 'Neoprenanzug',
    mapTitle: (name: string) => `Karte rund um ${name}`,
    mapLabel: (name: string) => `Karte der Wassertemperaturen rund um ${name}`,
    nearby: 'In der Nähe',
    last60: 'Die letzten 60 Tage',
    seasons: 'Jahreszeit für Jahreszeit',
    around: 'Strände, Häfen und Leuchttürme',
    seeAlso: 'Siehe auch',
    seaMonth: (short: string, m: string) => `${short}: das Wasser im ${m}`,
    now: 'Aktuell',
    afternoon: (tomorrow: boolean) => (tomorrow ? 'Morgen Nachmittag' : 'Heute Nachmittag'),
    waves: (m: string, from: string) => `Wellen ${m} m (${from})`,
    calm: 'ruhige See',
    next7: 'Die nächsten 7 Tage',
    day: 'Tag', water: 'Wasser', wavesCol: 'Wellen',
    today: 'Heute',
    satellite: 'Satellitenmessung',
    forecastNote: 'Vorhersage des Ozeanmodells Copernicus Marine (Mercator). Wellen: höchster Wert des Tages und Richtung, aus der sie kommen.',
    compass: ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'],
    shortDay: (iso: string) => new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)),
  },
  country: {
    title: (where: string) => `Wassertemperatur ${where} heute und Monat für Monat: Karte der Strände`,
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      `Wassertemperatur ${where} heute${avg ? `: ${avg}°C im Mittel` : ''}${warm ? `, bis ${warm.v}°C in ${warm.name}` : ''}. Karte mit ${int(n)} Küstenorten und Rangliste des Tages.`,
    avgOver: (n: number) => `Mittel über ${n} ${n === 1 ? 'Ort' : 'Orte'}`,
    topByRegion: 'Am wärmsten, Region für Region',
    regions: (where: string) => `Die Regionen ${where}`,
    byDept: 'Département für Département',
    warmest: (where: string) => `Das wärmste Wasser ${where}`,
    now: (where: string) => `Das Meer ${where} gerade`,
    byMonth: (where: string) => `Wassertemperatur ${where} Monat für Monat`,
    all: (where: string) => `Alle Ziele ${where}`,
  },
  region: {
    title: (where: string, country: string) => `Wassertemperatur ${where} (${country}) heute und Monat für Monat`,
    description: (where: string, country: string, avg: string | null, n: number) =>
      `Wassertemperatur ${where} (${country})${avg ? `: ${avg}°C im Mittel heute` : ''}, Ort für Ort. Karte mit ${int(n)} ${n === 1 ? 'Ort' : 'Orten'}, Messwerte und Monatsmittel.`,
    towns: 'Orte und Strände',
    byDept: 'Nach Département',
    deptChip: (name: string, n: number) => `${name} · ${n} Orte`,
    byTown: (where: string) => `Wassertemperatur ${where}, Ort für Ort`,
  },
  dept: {
    title: (where: string, code: string) => `Wassertemperatur ${where} (${code}) heute und Monat für Monat`,
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      `Wassertemperatur ${where}${avg ? `: ${avg}°C im Mittel heute` : ''}${warm ? `, am wärmsten ${warm.v}°C in ${warm.name}` : ''}. ${n} Strände und Häfen, Karte und Monatsmittel.`,
    beaches: (where: string) => `Die Strände ${where}`,
    byMonth: 'Monat für Monat',
    elsewhere: (inRegion: string) => `Anderswo ${inRegion}`,
    wholeRegion: 'Die ganze Region',
    wholeCountry: 'Ganz Frankreich',
  },
  sea: {
    title: (f: SeaForms) => `Wassertemperatur ${f.of} heute und Monat für Monat`,
    description: (f: SeaForms, avg: string | null, range: [string, string] | null, n: number) =>
      `Wassertemperatur ${f.of} heute${avg ? `: ${avg}°C im Mittel` : ''}${range ? `, von ${range[0]}°C bis ${range[1]}°C` : ''}. Karte mit ${int(n)} Orten, Rangliste nach Ländern und Mittelwerte von Januar bis Dezember.`,
    avgOver: (n: number) => `Mittel heute über ${int(n)} Orte`,
    topByCountry: 'Am wärmsten, Land für Land',
    today: (short: string) => `${short}: die Lage heute`,
    normalOfMonth: (m: string, avg: string, min: string, max: string) => `Normalwert im ${m}: ${avg}°, je nach Ort ${min}° bis ${max}°.`,
    monthLink: (f: SeaForms, m: string) => `Wassertemperatur ${f.of} im ${m} →`,
    whereToday: (f: SeaForms) => `Wo man heute ${f.in} baden kann`,
    frenchCoast: 'An der französischen Küste',
    warmest: 'Das wärmste Wasser',
    coldest: 'Das kälteste Wasser',
    byMonth: (f: SeaForms) => `Wassertemperatur ${f.of} Monat für Monat`,
    allTowns: (f: SeaForms) => `Alle Orte ${f.the.replace(/^die /, 'an der ').replace(/^(der|das) /, 'am ').replace(/^am Europäische /, 'am Europäischen ').replace(/^am Ionische /, 'am Ionischen ').replace(/^am Tyrrhenische /, 'am Tyrrhenischen ').replace(/^am Schwarze /, 'am Schwarzen ').replace(/^an der Irische /, 'an der Irischen ')}`,
    others: 'Die anderen Meere',
  },
  seas: {
    title: 'Wassertemperatur der Meere Europas heute und Monat für Monat',
    description: (n: number, period: string) => `Die Wassertemperatur heute in ${n} Meeren Europas, vom Mittelmeer bis zur Ostsee, und das Mittel für jeden Monat des Jahres (Messungen ${period}).`,
    h1: 'Wassertemperatur der Meere',
    avgIn: (n: number) => `Mittel heute in ${n} Meeren`,
    top: 'Das wärmste Meer heute',
    all: 'Alle Meere',
    ranking: 'Die Rangliste des Tages',
    subSeas: 'Adria, Ägäis, Ionisches und Tyrrhenisches Meer gehören zum Mittelmeer: Ihre Strände zählen in beiden Zeilen.',
    byMonth: 'Meer für Meer, Monat für Monat',
  },
  countries: {
    title: 'Wassertemperatur Land für Land: Europa heute und Monat für Monat',
    description: (n: number, spots: number, period: string) => `Die Wassertemperatur heute an den Küsten von ${n} Ländern Europas, ${int(spots)} Orte und Strände, und das Mittel jedes Monats (Messungen ${period}).`,
    h1: 'Wassertemperatur, Land für Land',
    avgIn: (n: number) => `Mittel heute in ${n} Ländern`,
    top: 'Das wärmste Land heute',
    all: 'Alle Länder',
    ranking: 'Die Rangliste des Tages',
    byMonth: 'Land für Land, Monat für Monat',
    franceByDept: 'Frankreich, Département für Département',
  },
  month: {
    title: (m: string) => `Wo baden im ${m}? Wassertemperatur in Europa im ${m}`,
    description: (m: string, n: number, range: [string, string] | null, period: string) =>
      `Wassertemperatur im ${m} in ${int(n)} Küstenorten Europas${range ? `, von ${range[0]}°C bis ${range[1]}°C` : ''}. Die Länder, Meere und Strände mit dem wärmsten Wasser im ${m} (Messungen ${period}).`,
    h1: (m: string) => `Wo baden im ${m}?`,
    europe: 'in Europa',
    subjectEurope: 'des Meeres in Europa',
    byCountry: (m: string) => `Das Wasser im ${m}, Land für Land`,
    bySea: (m: string) => `Das Wasser im ${m}, Meer für Meer`,
    todayEurope: 'Die Wassertemperatur heute',
    indexTitle: 'Wo baden Monat für Monat? Wassertemperatur in Europa von Januar bis Dezember',
    indexDescription: (n: number, period: string) => `Für jeden Monat des Jahres die mittlere Wassertemperatur in ${int(n)} Küstenorten Europas (Messungen ${period}): wo das Wasser am wärmsten ist, Land für Land und Meer für Meer.`,
    indexH1: 'Wo baden, Monat für Monat',
    pick: 'Monat wählen',
    countriesTitle: 'Land für Land',
    seasTitle: 'Meer für Meer',
    countryTitle: (where: string, m: string) => `Wassertemperatur ${where} im ${m}: wo baden`,
    countryDescription: (where: string, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      `Wassertemperatur ${where} im ${m}${g ? `: ${g.avg}°C im Mittel, je nach Küste ${g.min}°C bis ${g.max}°C` : ''}. Region für Region und Ort für Ort, nach Satellitenmessungen ${period}.`,
    countryH1: (where: string, m: string) => `Wassertemperatur ${where} im ${m}`,
    subject: (where: string) => `des Wassers ${where}`,
    byRegion: (country: string, m: string) => `${country} im ${m}, Region für Region`,
    byDept: (M: string) => `${M}, Département für Département`,
    todayIn: (where: string) => `Wassertemperatur ${where} heute`,
    seaTitle: (f: SeaForms, m: string) => `Wassertemperatur ${f.of} im ${m}: wo baden`,
    seaDescription: (f: SeaForms, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      `Wassertemperatur ${f.of} im ${m}${g ? `: ${g.avg}°C im Mittel, je nach Ort ${g.min}°C bis ${g.max}°C` : ''}. Land für Land und Ort für Ort, nach Satellitenmessungen ${period}.`,
    seaH1: (f: SeaForms, m: string) => `Wassertemperatur ${f.of} im ${m}`,
    seaSubject: (f: SeaForms) => f.of,
    seaByCountry: (f: SeaForms, m: string) => `${f.short} im ${m}, Land für Land`,
    frenchCoast: (m: string) => `An der französischen Küste im ${m}`,
    frenchCoastIntro: 'Département für Département.',
    seaToday: (f: SeaForms) => `Wassertemperatur ${f.of} heute`,
    avgLabel: (m: string, period: string) => `Mittel im ${m} (${period})`,
    warmestIn: (m: string) => `Am wärmsten im ${m}`,
    swim: (where: string, m: string) => `Baden ${where} im ${m}`,
    todayDefault: 'Die Wassertemperatur heute',
    inMonthCol: (m: string) => `Im ${m}`,
    warmestWaters: (m: string) => `Das wärmste Wasser im ${m}`,
  },
  guides: {
    title: 'Ratgeber Baden: wann und wo das Wasser gut ist | SeaTemp',
    description: 'Ab welcher Temperatur das Wasser angenehm ist, welcher Neoprenanzug passt, wo man im Herbst noch baden kann: kurze Antworten, mit Zahlen.',
    h1: 'Ratgeber Baden',
  },
};
