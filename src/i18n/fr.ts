// French interface text and grammar. Writing rules: .claude/skills/ecriture-humaine/SKILL.md.
// The other languages (en.ts, de.ts, it.ts) have the same shape (type Dict).
import type { SeaForms } from './places';
import type { Lang } from './langs';
import { title as T60, desc as D155 } from './fit';

const num = (v: number | null | undefined, digits?: number) =>
  v == null || Number.isNaN(v) ? '—' : (digits == null ? String(v) : v.toFixed(digits)).replace('.', ',');
const int = (n: number) => n.toLocaleString('fr-FR');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const intl = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o });
const dayFmt = intl({ weekday: 'long', day: 'numeric', month: 'long' });
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** "à Brest", "au Touquet", "aux Sables-d'Olonne", "à la Grande-Motte" */
function atPlace(name: string): string {
  if (name.startsWith('Le ')) return `au ${name.slice(3)}`;
  if (name.startsWith('Les ')) return `aux ${name.slice(4)}`;
  if (name.startsWith('La ')) return `à la ${name.slice(3)}`;
  if (name.startsWith("L'")) return `à l'${name.slice(2)}`;
  if (/^(Île|Ile) /.test(name)) return `sur l'${name.slice(0, 1).toLowerCase()}${name.slice(1)}`;
  return `à ${name}`;
}
/** "de Nice", "du Touquet", "des Sables-d'Olonne" */
function ofPlace(name: string): string {
  if (name.startsWith('Le ')) return `du ${name.slice(3)}`;
  if (name.startsWith('Les ')) return `des ${name.slice(4)}`;
  return /^[AEIOUYÉÈÎ]/i.test(name) ? `d'${name}` : `de ${name}`;
}

// French locative prepositions: "en Bretagne", "aux Canaries", "au Portugal"...
const IN_PLACE: Record<string, string> = {
  Portugal: 'au Portugal', Monténégro: 'au Monténégro', Malte: 'à Malte', Chypre: 'à Chypre',
  Canaries: 'aux Canaries', Baléares: 'aux Baléares', Cyclades: 'dans les Cyclades',
  'Îles Ioniennes': 'dans les îles Ioniennes', Dodécanèse: 'dans le Dodécanèse',
  'Pays basque': 'au Pays basque', Centre: 'dans le centre du Portugal',
  Lisbonne: 'dans la région de Lisbonne', Madère: 'à Madère', Açores: 'aux Açores', Latium: 'dans le Latium',
  'Côte monténégrine': 'sur la côte monténégrine', 'Pays de la Loire': 'en Pays de la Loire',
  'Pays Basque': 'au Pays basque', 'Principauté des Asturies': 'dans les Asturies', 'Îles Baléares': 'aux îles Baléares',
  'Porto': 'dans la région de Porto', 'Faro': 'dans la région de Faro', 'Frioul-Vénétie julienne': 'dans le Frioul-Vénétie julienne',
  'Molise': 'dans le Molise', 'Péloponnèse': 'dans le Péloponnèse', 'Royaume-Uni': 'au Royaume-Uni', 'Danemark': 'au Danemark',
  'Pays-Bas': 'aux Pays-Bas', 'Îles Féroé': 'aux îles Féroé', 'Monaco': 'à Monaco', 'Ceuta': 'à Ceuta', 'Melilla': 'à Melilla',
  // French départements
  Var: 'dans le Var', Gard: 'dans le Gard', Nord: 'dans le Nord', Calvados: 'dans le Calvados', Morbihan: 'dans le Morbihan',
  'Finistère': 'dans le Finistère', 'Pas-de-Calais': 'dans le Pas-de-Calais', Manche: 'dans la Manche', Somme: 'dans la Somme',
  Landes: 'dans les Landes', 'Hérault': "dans l'Hérault", Aude: "dans l'Aude", "Côtes-d'Armor": "dans les Côtes-d'Armor",
  'Pyrénées-Atlantiques': 'dans les Pyrénées-Atlantiques', 'Pyrénées-Orientales': 'dans les Pyrénées-Orientales',
  'Bouches-du-Rhône': 'dans les Bouches-du-Rhône', 'Alpes-Maritimes': 'dans les Alpes-Maritimes',
};
const inPlace = (name: string) => IN_PLACE[name] ?? `en ${name}`;

// Regions outside the big French-speaking names: "en Munster" or "en Agder" is wrong. Explicit forms first,
// then the kind of division each country uses (county, district, town), "en …" only where it reads right.
const IN_REGION: Record<string, string> = {
  Ecosse: 'en Écosse', 'Pays de Galles': 'au pays de Galles', Abruzzes: 'dans les Abruzzes', Marches: 'dans les Marches',
  Pouilles: 'dans les Pouilles', Murcie: 'dans la région de Murcie', 'Communauté Valencienne': 'dans la Communauté valencienne',
  'Hauts-de-France': 'dans les Hauts-de-France', 'Schleswig-Holstein': 'dans le Schleswig-Holstein',
  'Mecklembourg-Poméranie': 'dans le Mecklembourg-Poméranie', 'Ville libre hanséatique de Brême': 'à Brême',
  'Brabant-Septentrional': 'dans le Brabant-Septentrional', 'Province de Groningue': 'dans la province de Groningue',
  'Voïvodie de Poméranie': 'dans la voïvodie de Poméranie', 'Égée-Méridionale': 'en mer Égée méridionale',
  'Égée-Septentrionale': 'en mer Égée septentrionale', 'Jutland-Central': 'dans le Jutland-Central',
  'Jutland-du-Nord': 'dans le Jutland-du-Nord', 'Danemark-du-Sud': 'dans le sud du Danemark', Sjælland: 'en Zélande (Danemark)',
  Hovedstaden: 'dans la région de Copenhague', Istrie: 'en Istrie', Laponie: 'en Laponie', Ostrobotnie: 'en Ostrobotnie',
  'Ostrobotnie du Nord': 'en Ostrobotnie du Nord', 'Ostrobotnie-Centrale': 'en Ostrobotnie-Centrale',
  'Finlande du Sud-Ouest': 'dans le sud-ouest de la Finlande', 'Vallée de la Kymi': 'dans la vallée de la Kymi',
  'Viru-Est': "dans le comté de Viru-Est", 'Viru-Ouest': 'dans le comté de Viru-Ouest',
  Sud: "dans le sud de l'Islande", Est: "dans l'est de l'Islande", Ouest: "dans l'ouest de l'Islande",
  'Nord-est': "dans le nord-est de l'Islande", 'Nord-ouest': "dans le nord-ouest de l'Islande",
  "Fjords de l'ouest": "dans les fjords de l'Ouest", 'Péninsule méridionale': 'dans la péninsule de Reykjanes',
  'la capitale': 'dans la région de Reykjavik', 'Municipalité de Saulkrasti': 'à Saulkrasti', 'Talsu novads': 'dans la région de Talsi',
  'commune de Courlande du Sud': 'en Courlande du Sud', 'Ankaran Municipality': 'à Ankaran', 'Koper-Capodistria': 'à Koper',
  'Izola-Isola': 'à Izola', 'Piran-Pirano': 'à Piran', NIcosie: 'à Nicosie', 'district de Viana do Castelo': 'dans le district de Viana do Castelo',
  'Split-Dalmatie': 'dans le comitat de Split-Dalmatie', 'Dubrovnik-Neretva': 'dans le comitat de Dubrovnik-Neretva',
  'Primorje-Gorski Kotar': 'dans le comitat de Primorje-Gorski Kotar', 'Lika-Senj': 'dans le comitat de Lika-Senj',
  'Sibenik-Knin': 'dans le comitat de Šibenik-Knin', Zadar: 'dans le comitat de Zadar', Tirana: 'dans la région de Tirana',
};
const dePart = (name: string) => (/^[AEIOUYÉÈÎÖØÅÄ]/i.test(name) ? `d'${name}` : `de ${name}`);
const BY_COUNTRY: Record<string, (name: string) => string> = {
  irlande: (n) => `dans le ${n}`,
  norvege: (n) => `dans le comté ${dePart(n)}`,
  suede: (n) => `dans le comté ${dePart(n)}`,
  estonie: (n) => `dans le comté ${dePart(n)}`,
  finlande: (n) => `dans la région ${dePart(n)}`,
  danemark: (n) => `dans la région ${dePart(n)}`,
  portugal: (n) => `dans le district ${dePart(n)}`,
  'iles-feroe': (n) => `à ${n}`,
  malte: (n) => `à ${n}`, montenegro: (n) => `à ${n}`, chypre: (n) => `à ${n}`, albanie: (n) => `à ${n}`,
  bulgarie: (n) => `à ${n}`, roumanie: (n) => `à ${n}`, lituanie: (n) => `à ${n}`, lettonie: (n) => `à ${n}`,
};
const inRegion = (name: string, countryKey?: string) =>
  IN_PLACE[name] ?? IN_REGION[name] ?? (countryKey && BY_COUNTRY[countryKey]?.(name)) ?? `en ${name}`;

export const fr = {
  lang: 'fr' as Lang,
  months: MONTHS,
  num, int, cap,
  /** "1 lieu", "3 508 lieux" */
  places: (n: number) => `${int(n)} ${n > 1 ? 'lieux' : 'lieu'}`,
  formatDay: (iso: string) => dayFmt.format(new Date(`${iso}T12:00:00Z`)),
  /** "14 octobre", "1er mai" */
  monthDay: (iso: string) => {
    const d = Number(iso.slice(8, 10));
    return `${d === 1 ? '1er' : d} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
  },
  /** "Mis à jour le 14 octobre à 22h02" (Paris time) */
  updated: (d: Date) => {
    const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(d);
    const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(d).replace(':', 'h');
    return `Mis à jour le ${day} à ${time}`;
  },
  longDate: (d: Date) => d.toLocaleDateString('fr-FR', { dateStyle: 'long' }),
  /** Creative Commons deed language. */
  ccLang: 'fr',

  // ---- grammar ----
  atPlace, ofPlace, inPlace,
  /** Region, with its country's French key (Italian needs it: "nel distretto di Faro"). */
  inRegion,
  /** Département: "dans le Var", "en Vendée" */
  inDept: inPlace,
  /** "autour de Nice", "autour du Touquet" */
  around: (name: string) => `autour ${ofPlace(name)}`,
  /** "de juillet à septembre", "en août" (month names) */
  monthSpan: (list: string[]) => (list.length === 1 ? `en ${list[0]}` : `${/^[ao]/.test(list[0]) ? "d'" : 'de '}${list[0]} à ${list.at(-1)}`),
  /** "en août" */
  inMonth: (m: string) => `en ${m}`,
  /** "De 12,4° à Brest à 19,1° à Nice." */
  fromTo: (lo: number, loName: string, hi: number, hiName: string, d = 1) => `De ${num(lo, d)}° ${atPlace(loName)} à ${num(hi, d)}° ${atPlace(hiName)}.`,
  range: (a: string, b: string) => `${a} à ${b}`,

  // ---- swimming ----
  comfort(t: number | null): { label: string; detail: string } {
    if (t == null) return { label: 'Indisponible', detail: 'Pas de mesure récente pour ce point.' };
    if (t < 14) return { label: 'Très froide', detail: 'Sans combinaison, la plupart des gens ressortent au bout de deux ou trois minutes.' };
    if (t < 17) return { label: 'Froide', detail: "On rentre en serrant les dents. Sans combinaison, une baignade dure rarement plus de dix minutes." };
    if (t < 20) return { label: 'Fraîche', detail: "Ça saisit à l'entrée, puis ça passe si on nage." };
    if (t < 23) return { label: 'Agréable', detail: 'On entre sans trop hésiter et on peut rester un bon moment.' };
    if (t < 26) return { label: 'Bonne', detail: "On peut rester dans l'eau longtemps, enfants compris." };
    return { label: 'Chaude', detail: 'Presque tiède : elle ne rafraîchit plus beaucoup.' };
  },
  /** Short wetsuit advice for the facts box. */
  wetsuit(t: number | null): string {
    if (t == null) return '—';
    if (t < 10) return '5/4 mm, chaussons et cagoule';
    if (t < 13) return '4/3 mm à 5/4 mm';
    if (t < 16) return '4/3 mm';
    if (t < 19) return '3/2 mm';
    if (t < 22) return 'Shorty ou top néoprène';
    return 'Inutile';
  },

  // ---- site chrome ----
  ui: {
    home: 'Accueil',
    homeAria: 'SeaTemp, accueil',
    mainNav: 'Navigation principale',
    crumbs: "Fil d'Ariane",
    countries: 'Pays',
    months: 'Mois par mois',
    seas: 'Mers et océans',
    guides: 'Guides',
    allCountries: 'Tous les pays, mois par mois →',
    allMonths: "Le calendrier de toute l'Europe →",
    allSeas: 'Toutes les mers →',
    searchCity: 'Chercher une ville',
    searchDialog: 'Rechercher une ville',
    searchPlaceholder: 'Une ville, un pays, une mer…',
    close: 'Fermer',
    menu: 'Menu',
    nearMe: 'Autour de moi',
    further: 'Pour aller plus loin',
    guidesLink: 'Guides baignade',
    language: 'Langue',
    search: {
      popular: 'Souvent consultées :',
      none: (q: string) => `Rien trouvé pour « ${q} ».`,
      kinds: { country: 'Pays', region: 'Région', dept: 'Département', sea: 'Mer', month: 'Mois', guide: 'Guide' },
      noGeo: 'Votre navigateur ne donne pas accès à la position.',
      locating: 'Recherche de votre position…',
      far: (km: number) => `La côte la plus proche est à ${km} km.`,
      near: 'Les plus proches de vous :',
      denied: "Position refusée ou indisponible. Tapez plutôt le nom d'une ville.",
    },
    footer: {
      disclaimer: "SeaTemp donne la température de l'eau de plus de 3\u00a0500 plages et villes côtières d'Europe, mise à jour en temps réel dès que les relevés satellites sont disponibles.",
      nav: 'Toutes les mers et tous les pays',
      seas: 'Les mers',
      countries: 'Les pays',
      months: 'Mois par mois',
      swimIn: (m: string) => `Se baigner en ${m}`,
      site: 'Le site',
      legal: 'Mentions légales',
      privacy: 'Confidentialité',
      cookies: 'Gérer les cookies',
      credits: 'Crédits photos',
      data: 'Température de l\'eau et vagues : E.U. Copernicus Marine Service Information ; mesure satellite : NOAA Coral Reef Watch (CoralTemp) ; normales : NOAA OISST v2.1. Lieux :',
      maps: 'Cartes :',
      osm: 'contributeurs OpenStreetMap',
    },
    map: {
      label: (title: string) => `Carte : ${title}`,
      ctrl: 'Ctrl + molette pour zoomer sur la carte',
      mac: '⌘ + molette pour zoomer sur la carte',
      touch: 'Deux doigts pour déplacer la carte',
      more: "Voir le détail et l'historique →",
    },
    gauge: (v: string, min: number, max: number, normal: string | null) => `${v} °C sur une échelle de ${min} à ${max} °C${normal ? `, normale ${normal} °C` : ''}`,
    gaugeNormal: (n: string) => `Normale : ${n} °C`,
    noReading: 'Pas de mesure',
    ad: 'Publicité',
    photo: {
      takenAt: (from: string, km: number) => `Photo prise ${atPlace(from)} (${km} km). `,
      photo: 'Photo',
      cropped: 'recadrée',
      credits: 'Crédits photos',
      source: 'source',
      footer: 'Photos Wikimedia Commons, recadrées.',
      viewOf: (name: string) => `Vue ${ofPlace(name)}`,
      viewNear: (name: string) => `Vue près ${ofPlace(name)}`,
    },
    affiliate: {
      label: 'Lien partenaire',
      title: (at: string) => `Dormir ${at}`,
      text: 'Hôtels, appartements et campings près de la plage, avec les disponibilités du moment.',
      link: 'Voir les hébergements sur Booking',
    },
    table: {
      place: 'Lieu', region: 'Région', water: 'Eau', normal: 'Normale', zone: 'Zone', average: 'Moyenne', range: 'De … à …',
      swim: 'Baignade', today: "Aujourd'hui", sea: 'Mer', seas: 'Mers', country: 'Pays', dept: 'Département', depts: 'Départements',
    },
    heat: {
      normal: 'Normale',
      normalTitle: (m: string, v: string, period?: string) => `${m} : ${v} °C en moyenne${period ? ` (${period})` : ''}`,
      periodTitle: (period: string) => `Moyenne ${period}`,
      cellTitle: (m: string, y: string, avg: string, min: string, max: string, d: string | null) => `${m} ${y} : ${avg} °C (de ${min} à ${max} °C)${d ? `, ${d} °C par rapport à la normale` : ''}`,
      matrixTitle: (name: string, m: string, v: string) => `${name} en ${m} : ${v} °C en moyenne`,
    },
    chart: {
      normalWord: 'normale',
      shortMonth: (m: string) => `${m.slice(0, 4)}.`,
      title: (at: string) => `Température de l'eau ${at} sur les 60 derniers jours`,
      measured: 'Température mesurée',
      normal: (period: string) => `Normale ${period}`,
    },
    hub: {
      avgToday: "Moyenne aujourd'hui",
      warmest: 'Eau la plus chaude',
    },
    faq: 'Questions fréquentes',
    lastYears: 'Les dernières années',
    otherMonths: 'Les autres mois',
    readMore: 'Tous les guides →',
    updatedOn: (date: string) => `Mis à jour le ${date}`,
  },

  // ---- pages ----
  seaTitle: (f: SeaForms) => `Température de l'eau ${f.of}`,
  waterIn: (where: string) => `Température de l'eau ${where}`,
  home: {
    title: "Température de l'eau de mer aujourd'hui, France et Europe",
    description: (n: number) => `Température de la mer aujourd'hui dans ${int(n)} plages d'Europe, de la Bretagne à la Grèce : carte, classement du jour et écart à la normale.`,
    h1: "La température de l'eau de chaque plage",
    sub: (n: number) => `${int(n)} plages en Europe`,
    europe: 'Moyenne Europe',
    vsNormal: (deg: string | null, below: boolean) => deg ? `${deg}° ${below ? 'sous' : 'au-dessus de'} la normale de saison` : 'Proche de la normale de saison',
    mapLabel: "Carte de la température de l'eau de mer en Europe aujourd'hui",
    warmestEurope: "Les plus chaudes d'Europe",
    warmestHome: (country: string) => `Les plus chaudes ${inPlace(country).replace(/^en /, 'de ').replace(/^au /, 'du ').replace(/^aux /, 'des ')}`,
    whereToGo: 'Où aller',
    bySea: 'Mer par mer',
    byCountry: 'Pays par pays',
    guides: 'Guides',
    howTo: 'Comment lire ces températures',
  },
  spot: {
    title: (at: string, w: string | null) => T60(
      `Température de l'eau de mer ${at} aujourd'hui${w ? ` : ${w}°C` : ''}`,
      `Température de la mer ${at} aujourd'hui${w ? ` : ${w}°C` : ''}`,
      `Température de l'eau de mer ${at}${w ? ` : ${w}°C` : ''}`,
      `Température de la mer ${at}${w ? ` : ${w}°C` : ''}`,
    ),
    h1: (at: string) => `Température de l'eau ${at}`,
    degrees: (v: string) => `${v} degrés`,
    measured: (day: string) => `Mesure satellite du ${day}`,
    noReading: 'Pas de mesure récente',
    normal: 'Normale de saison',
    yearAgo: 'Il y a un an',
    week: 'Sur 7 jours',
    wetsuit: 'Combinaison',
    mapTitle: (name: string) => `La carte autour ${ofPlace(name)}`,
    mapLabel: (name: string) => `Carte des températures de l'eau autour ${ofPlace(name)}`,
    nearby: 'À proximité',
    last60: 'Les 60 derniers jours',
    seasons: 'Saison par saison',
    around: 'Plages, ports et phares',
    seeAlso: 'Voir aussi',
    seaMonth: (short: string, m: string) => `${short} : l'eau en ${m}`,
    now: 'Actuellement',
    afternoon: (tomorrow: boolean) => (tomorrow ? 'Demain après-midi' : 'Cet après-midi'),
    waves: (m: string, from: string) => `vagues de ${m} m (${from})`,
    calm: 'mer calme',
    next7: 'Les 7 prochains jours',
    day: 'Jour', water: 'Eau', wavesCol: 'Vagues',
    today: "Aujourd'hui",
    satellite: 'Mesure satellite',
    forecastNote: "Prévision du modèle océanique Copernicus Marine (Mercator). Vagues : hauteur la plus forte de la journée et direction d'où elles arrivent.",
    compass: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    shortDay: (iso: string) => new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)),
  },
  country: {
    title: (where: string) => T60(`Température de l'eau de mer ${where} aujourd'hui et par mois`, `Température de l'eau de mer ${where} aujourd'hui`, `Température de la mer ${where} aujourd'hui`, `Température de la mer ${where}`),
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      D155(
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}${warm ? `, jusqu'à ${warm.v}°C ${atPlace(warm.name)}` : ''}. Carte de ${int(n)} plages, classement du jour et normales mois par mois.`,
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}${warm ? `, jusqu'à ${warm.v}°C ${atPlace(warm.name)}` : ''}. Carte de ${int(n)} plages et classement du jour.`,
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}. Carte de ${int(n)} plages et classement du jour.`,
      ),
    avgOver: (n: number) => `Moyenne sur ${n} ${n > 1 ? 'lieux' : 'lieu'}`,
    topByRegion: 'Le plus chaud, région par région',
    regions: (where: string) => `Les régions ${where.replace(/^(en|au|aux|à) /, (m) => ({ 'en ': 'de ', 'au ': 'du ', 'aux ': 'des ', 'à ': 'de ' })[m]!)}`,
    byDept: 'Département par département',
    warmest: (where: string) => `Les eaux les plus chaudes ${where}`,
    now: (where: string) => `La mer ${where} en ce moment`,
    byMonth: (where: string) => `Température de l'eau ${where} mois par mois`,
    all: (where: string) => `Toutes les destinations ${where}`,
  },
  region: {
    title: (where: string, country: string) => T60(`Température de l'eau de mer ${where} (${country}) aujourd'hui`, `Température de l'eau de mer ${where} aujourd'hui`, `Température de la mer ${where} (${country}) aujourd'hui`, `Température de la mer ${where} aujourd'hui`, `Température de la mer ${where}`),
    description: (where: string, country: string, avg: string | null, n: number) =>
      D155(
        `Température de la mer ${where} (${country}) aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}. Carte de ${int(n)} ${n > 1 ? 'plages' : 'plage'}, classement du jour et normales mois par mois.`,
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}. Carte de ${int(n)} ${n > 1 ? 'plages' : 'plage'}, classement du jour et normales mois par mois.`,
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}. Carte de ${int(n)} ${n > 1 ? 'plages' : 'plage'} et classement du jour.`,
      ),
    towns: 'Les villes et les plages',
    byDept: 'Par département',
    deptChip: (name: string, n: number) => `${name} · ${n} lieux`,
    byTown: (where: string) => `Température de l'eau ${where}, ville par ville`,
  },
  dept: {
    title: (where: string, code: string) => T60(`Température de l'eau de mer ${where} (${code}) aujourd'hui`, `Température de la mer ${where} (${code}) aujourd'hui`, `Température de la mer ${where} aujourd'hui`, `Température de la mer ${where} (${code})`, `Température de la mer ${where}`),
    description: (where: string, avg: string | null, warm: { v: string; name: string } | null, n: number) =>
      D155(
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}${warm ? `, ${warm.v}°C au plus chaud ${atPlace(warm.name)}` : ''}. Carte de ${n} plages et ports, normales mois par mois.`,
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}${warm ? `, ${warm.v}°C au plus chaud ${atPlace(warm.name)}` : ''}. Carte de ${n} plages et ports.`,
        `Température de la mer ${where} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}. Carte de ${n} plages et ports.`,
      ),
    beaches: (where: string) => `Les plages ${where.replace(/^(dans|en) /, 'de ').replace(/^de le /, 'du ').replace(/^de les /, 'des ')}`,
    byMonth: 'Mois par mois',
    elsewhere: (inRegion: string) => `Ailleurs ${inRegion}`,
    wholeRegion: 'Toute la région',
    wholeCountry: 'Toute la France',
  },
  sea: {
    title: (f: SeaForms) => T60(`Température de l'eau ${f.of} aujourd'hui et par mois`, `Température de l'eau ${f.of} aujourd'hui`, `Température de l'eau ${f.of}`),
    description: (f: SeaForms, avg: string | null, range: [string, string] | null, n: number) =>
      D155(
        `Température de l'eau ${f.of} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}${range ? `, de ${range[0]}°C à ${range[1]}°C` : ''}. Carte de ${int(n)} plages, classement par pays et normales par mois.`,
        `Température de l'eau ${f.of} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}${range ? `, de ${range[0]}°C à ${range[1]}°C` : ''}. Carte de ${int(n)} plages et classement par pays.`,
        `Température de l'eau ${f.of} aujourd'hui${avg ? ` : ${avg}°C en moyenne` : ''}. Carte de ${int(n)} plages et classement par pays.`,
      ),
    avgOver: (n: number) => `Moyenne aujourd'hui sur ${int(n)} lieux`,
    topByCountry: 'Le plus chaud, pays par pays',
    today: (short: string) => `${short} : la situation du jour`,
    normalOfMonth: (m: string, avg: string, min: string, max: string) => `Normale de ${m} : ${avg}°, de ${min}° à ${max}° selon l'endroit.`,
    monthLink: (f: SeaForms, m: string) => `La température de l'eau ${f.of} en ${m} →`,
    whereToday: (f: SeaForms) => `Où se baigner ${f.in} aujourd'hui`,
    frenchCoast: 'Sur la côte française',
    warmest: 'Les eaux les plus chaudes',
    coldest: 'Les eaux les plus froides',
    byMonth: (f: SeaForms) => `Température de l'eau ${f.of} mois par mois`,
    allTowns: (f: SeaForms) => `Toutes les villes ${f.of}`,
    others: 'Les autres mers',
  },
  seas: {
    title: "Température des mers d'Europe aujourd'hui et par mois",
    description: (n: number, period: string) => `Température de l'eau aujourd'hui dans ${n} mers d'Europe, de la Méditerranée à la Baltique, et normale de chaque mois (relevés ${period}).`,
    h1: 'Température des mers et océans',
    avgIn: (n: number) => `Moyenne aujourd'hui dans ${n} mers`,
    top: "La mer la plus chaude aujourd'hui",
    all: 'Toutes les mers',
    ranking: 'Le classement du jour',
    subSeas: "L'Adriatique, l'Égée, la mer Ionienne et la Tyrrhénienne font partie de la Méditerranée : leurs plages comptent dans les deux lignes.",
    byMonth: 'Mer par mer, mois par mois',
  },
  countries: {
    title: "Température de la mer en Europe, pays par pays",
    description: (n: number, spots: number, period: string) => `Température de l'eau aujourd'hui dans ${n} pays d'Europe et ${int(spots)} plages, et normale de chaque mois (relevés ${period}).`,
    h1: 'Température de la mer, pays par pays',
    avgIn: (n: number) => `Moyenne aujourd'hui dans ${n} pays`,
    top: "Le pays le plus chaud aujourd'hui",
    all: 'Tous les pays',
    ranking: 'Le classement du jour',
    byMonth: 'Pays par pays, mois par mois',
    franceByDept: 'La France, département par département',
  },
  month: {
    // Europe
    title: (m: string) => T60(`Température de la mer en ${m} : où se baigner en Europe`, `Température de la mer en ${m} en Europe`),
    description: (m: string, n: number, range: [string, string] | null, period: string) =>
      D155(
        `Température de la mer en ${m} dans ${int(n)} plages d'Europe${range ? `, de ${range[0]}°C à ${range[1]}°C` : ''}. Où l'eau est la plus chaude en ${m} (relevés ${period}).`,
        `Température de la mer en ${m} dans ${int(n)} plages d'Europe : où l'eau est la plus chaude (relevés ${period}).`,
      ),
    h1: (m: string) => `Où se baigner en ${m} ?`,
    europe: 'en Europe',
    subjectEurope: 'de la mer en Europe',
    byCountry: (m: string) => `L'eau en ${m}, pays par pays`,
    bySea: (m: string) => `L'eau en ${m}, mer par mer`,
    todayEurope: "La température de la mer aujourd'hui",
    // index
    indexTitle: 'Où se baigner ? La température de la mer mois par mois',
    indexDescription: (n: number, period: string) => `Température moyenne de la mer chaque mois dans ${int(n)} plages d'Europe (relevés ${period}) : où se baigner, pays par pays et mer par mer.`,
    indexH1: 'Où se baigner, mois par mois',
    pick: 'Choisissez un mois',
    countriesTitle: 'Pays par pays',
    seasTitle: 'Mer par mer',
    // country and sea months
    countryTitle: (where: string, m: string) => T60(`Température de la mer ${where} en ${m} : où se baigner`, `Température de la mer ${where} en ${m}`),
    countryDescription: (where: string, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      D155(
        `Température de l'eau de mer ${where} en ${m}${g ? ` : ${g.avg}°C en moyenne, de ${g.min}°C à ${g.max}°C selon la côte` : ''}. Région par région et ville par ville (relevés ${period}).`,
        `Température de l'eau de mer ${where} en ${m}${g ? ` : ${g.avg}°C en moyenne, de ${g.min}°C à ${g.max}°C` : ''}. Ville par ville (relevés ${period}).`,
      ),
    countryH1: (where: string, m: string) => `Température de l'eau ${where} en ${m}`,
    subject: (where: string) => `de l'eau ${where}`,
    byRegion: (country: string, m: string) => `${country} en ${m}, région par région`,
    byDept: (M: string) => `${M}, département par département`,
    todayIn: (where: string) => `La température de l'eau ${where} aujourd'hui`,
    seaTitle: (f: SeaForms, m: string) => T60(`Température de l'eau ${f.of} en ${m} : où se baigner`, `Température de l'eau ${f.of} en ${m}`),
    seaDescription: (f: SeaForms, m: string, g: { avg: string; min: string; max: string } | null, period: string) =>
      D155(
        `Température de l'eau ${f.of} en ${m}${g ? ` : ${g.avg}°C en moyenne, de ${g.min}°C à ${g.max}°C selon l'endroit` : ''}. Pays par pays et ville par ville (relevés ${period}).`,
        `Température de l'eau ${f.of} en ${m}${g ? ` : ${g.avg}°C en moyenne, de ${g.min}°C à ${g.max}°C` : ''}. Ville par ville (relevés ${period}).`,
      ),
    seaH1: (f: SeaForms, m: string) => `Température de l'eau ${f.of} en ${m}`,
    seaSubject: (f: SeaForms) => `de l'eau ${f.of}`,
    seaByCountry: (f: SeaForms, m: string) => `${f.short} en ${m}, pays par pays`,
    frenchCoast: (m: string) => `Sur la côte française en ${m}`,
    frenchCoastIntro: 'Département par département.',
    seaToday: (f: SeaForms) => `La température de l'eau ${f.of} aujourd'hui`,
    // shared blocks (hero and body)
    avgLabel: (m: string, period: string) => `Moyenne en ${m} (${period})`,
    warmestIn: (m: string) => `Le plus chaud en ${m}`,
    swim: (where: string, m: string) => `Se baigner ${where} en ${m}`,
    todayDefault: "La température de l'eau aujourd'hui",
    inMonthCol: (m: string) => `En ${m}`,
    warmestWaters: (m: string) => `Les eaux les plus chaudes en ${m}`,
  },
  guides: {
    title: "Guides baignade : quand et où l'eau est bonne | SeaTemp",
    description: "À partir de quelle température l'eau est bonne, quelle combinaison mettre, où se baigner à l'automne : des réponses courtes, avec les chiffres.",
    h1: 'Guides baignade',
  },
};

export type Dict = typeof fr;
