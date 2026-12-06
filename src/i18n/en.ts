// English interface text and grammar (British spelling). Same shape as fr.ts.
import type { Dict } from './fr';
import type { SeaForms } from './places';

const num = (v: number | null | undefined, digits?: number) =>
  v == null || Number.isNaN(v) ? '—' : digits == null ? String(v) : v.toFixed(digits);
const int = (n: number) => n.toLocaleString('en-GB');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Places that take "the": "in the Netherlands", "in the Canary Islands".
const THE = new Set(['United Kingdom', 'Netherlands', 'Peloponnese', 'Westfjords', 'Marche', 'Azores', 'Capital Region of Denmark', 'South Aegean', 'North Aegean']);
const withThe = (name: string) => (THE.has(name) || /(Islands|Region|Community|Country)$/.test(name) ? `the ${name}` : name);
const inPlace = (name: string) => `in ${withThe(name)}`;
const atPlace = (name: string) => `in ${name}`;

export const en: Dict = {
  lang: 'en',
  months: MONTHS,
  num, int, cap,
  places: (n: number) => `${int(n)} ${n === 1 ? 'place' : 'places'}`,
  formatDay: (iso: string) => dayFmt.format(new Date(`${iso}T12:00:00Z`)),
  monthDay: (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`,
  updated: (d: Date) => {
    const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(d);
    const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris', hour12: false, timeZoneName: 'short' }).formatToParts(d);
    const get = (k: string) => parts.find((x) => x.type === k)?.value ?? '';
    return `Updated ${day} at ${get('hour')}:${get('minute')} ${get('timeZoneName').replace('GMT+1', 'CET').replace('GMT+2', 'CEST')}`;
  },
  longDate: (d: Date) => d.toLocaleDateString('en-GB', { dateStyle: 'long' }),
  ccLang: 'en',

  atPlace,
  ofPlace: (name: string) => `of ${name}`,
  inPlace,
  inRegion: (name: string) => inPlace(name),
  inDept: (name: string) => `in ${name}`,
  around: (name: string) => `around ${name}`,
  monthSpan: (list: string[]) => (list.length === 1 ? `in ${list[0]}` : `from ${list[0]} to ${list.at(-1)}`),
  inMonth: (m: string) => `in ${m}`,
  fromTo: (lo: number, loName: string, hi: number, hiName: string, d = 1) => `From ${num(lo, d)}° in ${loName} to ${num(hi, d)}° in ${hiName}.`,
  range: (a: string, b: string) => `${a} to ${b}`,

  comfort(t: number | null) {
    if (t == null) return { label: 'No data', detail: 'No recent reading for this spot.' };
    if (t < 14) return { label: 'Very cold', detail: 'Without a wetsuit, most people get out after two or three minutes.' };
    if (t < 17) return { label: 'Cold', detail: 'You go in gritting your teeth. Without a wetsuit, a swim rarely lasts more than ten minutes.' };
    if (t < 20) return { label: 'Cool', detail: 'It takes your breath away at first, then it passes once you start swimming.' };
    if (t < 23) return { label: 'Pleasant', detail: 'You get in without much hesitation and can stay a good while.' };
    if (t < 26) return { label: 'Warm', detail: 'You can stay in for a long time, children included.' };
    return { label: 'Very warm', detail: "Almost tepid: it doesn't cool you down much any more." };
  },
  wetsuit(t: number | null) {
    if (t == null) return '—';
    if (t < 10) return '5/4 mm, boots and hood';
    if (t < 13) return '4/3 to 5/4 mm';
    if (t < 16) return '4/3 mm';
    if (t < 19) return '3/2 mm';
    if (t < 22) return 'Shorty or neoprene top';
    return 'Not needed';
  },

  ui: {
    home: 'Home',
    homeAria: 'SeaTemp, home',
    mainNav: 'Main navigation',
    crumbs: 'Breadcrumb',
    countries: 'Countries',
    months: 'Month by month',
    seas: 'Seas and oceans',
    guides: 'Guides',
    allCountries: 'All countries, month by month →',
    allMonths: 'The calendar for all of Europe →',
    allSeas: 'All seas →',
    searchCity: 'Find a town',
    searchDialog: 'Search for a town',
    searchPlaceholder: 'A town, a beach…',
    close: 'Close',
    menu: 'Menu',
    nearMe: 'Near me',
    further: 'More',
    guidesLink: 'Swimming guides',
    language: 'Language',
    search: {
      popular: 'Often looked up:',
      none: (q: string) => `No coastal town found for “${q}”.`,
      noGeo: "Your browser doesn't give access to your location.",
      locating: 'Finding your location…',
      far: (km: number) => `The nearest coast is ${km} km away.`,
      near: 'Closest to you:',
      denied: 'Location refused or unavailable. Type the name of a town instead.',
    },
    footer: {
      disclaimer: 'SeaTemp gives the water temperature at more than 3,500 beaches and coastal towns in Europe, updated in real time as soon as satellite readings are available.',
      nav: 'All seas and countries',
      seas: 'Seas',
      countries: 'Countries',
      months: 'Month by month',
      swimIn: (m: string) => `Swimming in ${m}`,
      site: 'About',
      legal: 'Legal notice',
      privacy: 'Privacy',
      cookies: 'Cookie settings',
      credits: 'Photo credits',
      data: 'Water temperature and waves: E.U. Copernicus Marine Service Information; satellite readings: NOAA Coral Reef Watch (CoralTemp); normals: NOAA OISST v2.1. Places:',
      maps: 'Maps:',
      osm: 'OpenStreetMap contributors',
    },
    map: {
      label: (title: string) => `Map: ${title}`,
      ctrl: 'Ctrl + scroll to zoom the map',
      mac: '⌘ + scroll to zoom the map',
      touch: 'Use two fingers to move the map',
      more: 'Details and history →',
    },
    gauge: (v: string, min: number, max: number, normal: string | null) => `${v} °C on a scale from ${min} to ${max} °C${normal ? `, normal ${normal} °C` : ''}`,
    gaugeNormal: (n: string) => `Normal: ${n} °C`,
    noReading: 'No reading',
    ad: 'Advertisement',
    photo: {
      takenAt: (from: string, km: number) => `Photo taken in ${from} (${km} km away). `,
      photo: 'Photo',
      cropped: 'cropped',
      credits: 'Photo credits',
      source: 'source',
      footer: 'Photos from Wikimedia Commons, cropped.',
      viewOf: (name: string) => `View of ${name}`,
      viewNear: (name: string) => `View near ${name}`,
    },
    affiliate: {
      label: 'Partner link',
      title: (at: string) => `Where to stay ${at}`,
      text: 'Hotels, apartments and campsites near the beach, with current availability.',
      link: 'See places to stay on Booking',
    },
    table: {
      place: 'Place', region: 'Region', water: 'Water', normal: 'Normal', zone: 'Area', average: 'Average', range: 'Range',
      swim: 'Swimming', today: 'Today', sea: 'Sea', seas: 'Seas', country: 'Country', dept: 'Département', depts: 'Départements',
    },
    heat: {
      normal: 'Normal',
      normalTitle: (m: string, v: string, period?: string) => `${m}: ${v} °C on average${period ? ` (${period})` : ''}`,
      periodTitle: (period: string) => `Average ${period}`,
      cellTitle: (m: string, y: string, avg: string, min: string, max: string, d: string | null) => `${m} ${y}: ${avg} °C (${min} to ${max} °C)${d ? `, ${d} °C against the normal` : ''}`,
      matrixTitle: (name: string, m: string, v: string) => `${name} in ${m}: ${v} °C on average`,
    },
    chart: {
      normalWord: 'normal',
      shortMonth: (m: string) => m.slice(0, 3),
      title: (at: string) => `Sea temperature ${at} over the last 60 days`,
      measured: 'Measured temperature',
      normal: (period: string) => `Normal ${period}`,
    },
    hub: {
      avgToday: 'Average today',
      warmest: 'Warmest water',
    },
    faq: 'Frequently asked questions',
    lastYears: 'The last few years',
    otherMonths: 'Other months',
    readMore: 'All guides →',
    updatedOn: (date: string) => `Updated ${date}`,
  },

  seaTitle: (f: SeaForms) => `Sea temperature in ${f.of}`,
  waterIn: (where: string) => `Sea temperature ${where}`,
  home: {
    title: 'Sea temperature today in Europe, beach by beach | SeaTemp',
    description: (n: number) => `Today's sea temperature in ${int(n)} coastal towns across Europe, from Norway to Cyprus. Map, today's ranking and how it compares with the seasonal normal.`,
    h1: "The water temperature at every beach",
    sub: (n: number) => `${int(n)} beaches in Europe`,
    europe: 'Europe average',
    vsNormal: (deg: string | null, below: boolean) => deg ? `${deg}° ${below ? 'below' : 'above'} the seasonal normal` : 'Close to the seasonal normal',
    mapLabel: 'Map of sea temperatures in Europe today',
    warmestEurope: 'Warmest in Europe',
    warmestHome: (country: string) => `Warmest ${inPlace(country)}`,
    whereToGo: 'Where to go',
    bySea: 'Sea by sea',
    byCountry: 'Country by country',
    guides: 'Guides',
    howTo: 'How to read these temperatures',
  },
  spot: {
    title: (at: string, w: string | null) => `Sea temperature ${at} today${w ? `: ${w}°C` : ''} | SeaTemp`,
    h1: (at: string) => `Sea temperature ${at}`,
    degrees: (v: string) => `${v} degrees`,
    measured: (day: string) => `Satellite reading, ${day}`,
    noReading: 'No recent reading',
    normal: 'Seasonal normal',
    yearAgo: 'A year ago',
    week: 'Last 7 days',
    wetsuit: 'Wetsuit',
    mapTitle: (name: string) => `Map around ${name}`,
    mapLabel: (name: string) => `Map of sea temperatures around ${name}`,
    nearby: 'Nearby',
    last60: 'The last 60 days',
    seasons: 'Season by season',
    around: 'Beaches, harbours and lighthouses',
    seeAlso: 'See also',
    seaMonth: (short: string, m: string) => `${short}: the water in ${m}`,
    now: 'Right now',
    afternoon: (tomorrow: boolean) => (tomorrow ? 'Tomorrow afternoon' : 'This afternoon'),
    waves: (m: string, from: string) => `${m} m waves (${from})`,
    calm: 'calm sea',
    next7: 'The next 7 days',
    day: 'Day', water: 'Water', wavesCol: 'Waves',
    today: 'Today',
    satellite: 'Satellite reading',
    forecastNote: "Forecast from the Copernicus Marine ocean model (Mercator). Waves: the day's highest, and the direction they come from.",
    compass: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    shortDay: (iso: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)),
  },
  country: {
    title: (where: string) => `Sea temperature ${where} today and month by month: beach map`,
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      `Sea temperature ${where} today${avg ? `: ${avg}°C on average` : ''}${warm ? `, up to ${warm.v}°C in ${warm.name}` : ''}. Map of ${int(n)} coastal towns and today's ranking.`,
    avgOver: (n: number) => `Average over ${n} ${n === 1 ? 'place' : 'places'}`,
    topByRegion: 'Warmest, region by region',
    regions: (where: string) => `Regions ${where.replace(/^in /, 'of ')}`,
    byDept: 'Département by département',
    warmest: (where: string) => `Warmest water ${where}`,
    now: (where: string) => `The sea ${where} right now`,
    byMonth: (where: string) => `Sea temperature ${where} month by month`,
    all: (where: string) => `All destinations ${where}`,
  },
  region: {
    title: (where: string, country: string) => `Sea temperature ${where} (${country}) today and month by month`,
    description: (where: string, country: string, avg: string | null, n: number) =>
      `Sea temperature ${where} (${country})${avg ? `: ${avg}°C on average today` : ''}, town by town. Map of ${int(n)} ${n === 1 ? 'place' : 'places'}, readings and monthly averages.`,
    towns: 'Towns and beaches',
    byDept: 'By département',
    deptChip: (name: string, n: number) => `${name} · ${n} places`,
    byTown: (where: string) => `Sea temperature ${where}, town by town`,
  },
  dept: {
    title: (where: string, code: string) => `Sea temperature ${where} (${code}) today and month by month`,
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      `Sea temperature ${where}${avg ? `: ${avg}°C on average today` : ''}${warm ? `, ${warm.v}°C at the warmest in ${warm.name}` : ''}. ${n} beaches and harbours, map and monthly averages.`,
    beaches: (where: string) => `Beaches ${where}`,
    byMonth: 'Month by month',
    elsewhere: (inRegion: string) => `Elsewhere ${inRegion}`,
    wholeRegion: 'The whole region',
    wholeCountry: 'All of France',
  },
  sea: {
    title: (f: SeaForms) => `Sea temperature in ${f.of} today and month by month`,
    description: (f: SeaForms, avg: string | null, range: [string, string] | null, n: number) =>
      `Sea temperature in ${f.of} today${avg ? `: ${avg}°C on average` : ''}${range ? `, from ${range[0]}°C to ${range[1]}°C` : ''}. Map of ${int(n)} places, country ranking and averages from January to December.`,
    avgOver: (n: number) => `Average today over ${int(n)} places`,
    topByCountry: 'Warmest, country by country',
    today: (short: string) => `${short}: today's picture`,
    normalOfMonth: (m: string, avg: string, min: string, max: string) => `${m} normal: ${avg}°, from ${min}° to ${max}° depending on the spot.`,
    monthLink: (f: SeaForms, m: string) => `Sea temperature in ${f.of} in ${m} →`,
    whereToday: (f: SeaForms) => `Where to swim ${f.in} today`,
    frenchCoast: 'On the French coast',
    warmest: 'Warmest water',
    coldest: 'Coldest water',
    byMonth: (f: SeaForms) => `Sea temperature in ${f.of} month by month`,
    allTowns: (f: SeaForms) => `All towns on ${f.the}`,
    others: 'Other seas',
  },
  seas: {
    title: "Sea temperatures of Europe's seas and oceans, today and month by month",
    description: (n: number, period: string) => `Today's water temperature in ${n} European seas, from the Mediterranean to the Baltic, and the average for every month of the year (readings ${period}).`,
    h1: 'Temperature of the seas and oceans',
    avgIn: (n: number) => `Average today across ${n} seas`,
    top: 'Warmest sea today',
    all: 'All seas',
    ranking: "Today's ranking",
    subSeas: 'The Adriatic, the Aegean, the Ionian and the Tyrrhenian are part of the Mediterranean: their beaches count in both rows.',
    byMonth: 'Sea by sea, month by month',
  },
  countries: {
    title: 'Sea temperature country by country: Europe today and month by month',
    description: (n: number, spots: number, period: string) => `Today's water temperature along the coasts of ${n} European countries, ${int(spots)} towns and beaches, and the average for each month (readings ${period}).`,
    h1: 'Sea temperature, country by country',
    avgIn: (n: number) => `Average today across ${n} countries`,
    top: 'Warmest country today',
    all: 'All countries',
    ranking: "Today's ranking",
    byMonth: 'Country by country, month by month',
    franceByDept: 'France, département by département',
  },
  month: {
    title: (m: string) => `Where to swim in ${m}? Sea temperature in Europe in ${m}`,
    description: (m: string, n: number, range: [string, string] | null, period: string) =>
      `Sea temperature in ${m} in ${int(n)} European coastal towns${range ? `, from ${range[0]}°C to ${range[1]}°C` : ''}. The countries, seas and beaches with the warmest water in ${m} (readings ${period}).`,
    h1: (m: string) => `Where to swim in ${m}?`,
    europe: 'in Europe',
    subjectEurope: 'of the sea in Europe',
    byCountry: (m: string) => `The water in ${m}, country by country`,
    bySea: (m: string) => `The water in ${m}, sea by sea`,
    todayEurope: "Today's sea temperature",
    indexTitle: 'Where to swim month by month? Sea temperature in Europe from January to December',
    indexDescription: (n: number, period: string) => `For every month of the year, the average sea temperature in ${int(n)} European coastal towns (readings ${period}): where the water is warmest, country by country and sea by sea.`,
    indexH1: 'Where to swim, month by month',
    pick: 'Pick a month',
    countriesTitle: 'Country by country',
    seasTitle: 'Sea by sea',
    countryTitle: (where: string, m: string) => `Sea temperature ${where} in ${m}: where to swim`,
    countryDescription: (where: string, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      `Sea temperature ${where} in ${m}${g ? `: ${g.avg}°C on average, from ${g.min}°C to ${g.max}°C depending on the coast` : ''}. Region by region and town by town, from satellite readings ${period}.`,
    countryH1: (where: string, m: string) => `Sea temperature ${where} in ${m}`,
    subject: (where: string) => `of the water ${where}`,
    byRegion: (country: string, m: string) => `${country} in ${m}, region by region`,
    byDept: (M: string) => `${M}, département by département`,
    todayIn: (where: string) => `Sea temperature ${where} today`,
    seaTitle: (f: SeaForms, m: string) => `Sea temperature in ${f.of} in ${m}: where to swim`,
    seaDescription: (f: SeaForms, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      `Sea temperature in ${f.of} in ${m}${g ? `: ${g.avg}°C on average, from ${g.min}°C to ${g.max}°C depending on the spot` : ''}. Country by country and town by town, from satellite readings ${period}.`,
    seaH1: (f: SeaForms, m: string) => `Sea temperature in ${f.of} in ${m}`,
    seaSubject: (f: SeaForms) => `of ${f.the}`,
    seaByCountry: (f: SeaForms, m: string) => `${f.short} in ${m}, country by country`,
    frenchCoast: (m: string) => `On the French coast in ${m}`,
    frenchCoastIntro: 'Département by département.',
    seaToday: (f: SeaForms) => `Sea temperature in ${f.of} today`,
    avgLabel: (m: string, period: string) => `Average in ${m} (${period})`,
    warmestIn: (m: string) => `Warmest in ${m}`,
    swim: (where: string, m: string) => `Swimming ${where} in ${m}`,
    todayDefault: "Today's sea temperature",
    inMonthCol: (m: string) => `In ${m}`,
    warmestWaters: (m: string) => `Warmest water in ${m}`,
  },
  guides: {
    title: 'Swimming guides: when and where the water is good | SeaTemp',
    description: 'What water temperature is good for swimming, which wetsuit to wear, where to swim in autumn: short answers, with the figures.',
    h1: 'Swimming guides',
  },
};
