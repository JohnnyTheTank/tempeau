// Names and URL words that change with the language: countries, seas, months, section paths.
// Keys are the French slugs used in data/spots.json (countries) and src/lib/geo.ts (seas): they never change.
import type { Lang } from './langs';
import type { Sea } from '../lib/geo';

/** Name of each country, by French slug. French names come from data/spots.json. */
export const COUNTRY_NAMES: Record<Exclude<Lang, 'fr'>, Record<string, string>> = {
  en: {
    france: 'France', espagne: 'Spain', portugal: 'Portugal', italie: 'Italy', grece: 'Greece', croatie: 'Croatia', montenegro: 'Montenegro',
    albanie: 'Albania', slovenie: 'Slovenia', malte: 'Malta', chypre: 'Cyprus', monaco: 'Monaco', 'royaume-uni': 'United Kingdom',
    irlande: 'Ireland', belgique: 'Belgium', 'pays-bas': 'Netherlands', allemagne: 'Germany', danemark: 'Denmark', norvege: 'Norway',
    suede: 'Sweden', finlande: 'Finland', estonie: 'Estonia', lettonie: 'Latvia', lituanie: 'Lithuania', pologne: 'Poland',
    islande: 'Iceland', 'iles-feroe': 'Faroe Islands', bulgarie: 'Bulgaria', roumanie: 'Romania',
  },
  de: {
    france: 'Frankreich', espagne: 'Spanien', portugal: 'Portugal', italie: 'Italien', grece: 'Griechenland', croatie: 'Kroatien',
    montenegro: 'Montenegro', albanie: 'Albanien', slovenie: 'Slowenien', malte: 'Malta', chypre: 'Zypern', monaco: 'Monaco',
    'royaume-uni': 'Vereinigtes Königreich', irlande: 'Irland', belgique: 'Belgien', 'pays-bas': 'Niederlande', allemagne: 'Deutschland',
    danemark: 'Dänemark', norvege: 'Norwegen', suede: 'Schweden', finlande: 'Finnland', estonie: 'Estland', lettonie: 'Lettland',
    lituanie: 'Litauen', pologne: 'Polen', islande: 'Island', 'iles-feroe': 'Färöer', bulgarie: 'Bulgarien', roumanie: 'Rumänien',
  },
  it: {
    france: 'Francia', espagne: 'Spagna', portugal: 'Portogallo', italie: 'Italia', grece: 'Grecia', croatie: 'Croazia', montenegro: 'Montenegro',
    albanie: 'Albania', slovenie: 'Slovenia', malte: 'Malta', chypre: 'Cipro', monaco: 'Monaco', 'royaume-uni': 'Regno Unito',
    irlande: 'Irlanda', belgique: 'Belgio', 'pays-bas': 'Paesi Bassi', allemagne: 'Germania', danemark: 'Danimarca', norvege: 'Norvegia',
    suede: 'Svezia', finlande: 'Finlandia', estonie: 'Estonia', lettonie: 'Lettonia', lituanie: 'Lituania', pologne: 'Polonia',
    islande: 'Islanda', 'iles-feroe': 'Isole Fær Øer', bulgarie: 'Bulgaria', roumanie: 'Romania',
  },
};

/** URL slug of each sea. */
export const SEA_SLUGS: Record<Lang, Record<Sea, string>> = {
  fr: {
    manche: 'manche', atlantique: 'atlantique', 'mer-du-nord': 'mer-du-nord', 'mer-baltique': 'mer-baltique', 'mer-de-norvege': 'mer-de-norvege',
    'mer-d-irlande': 'mer-d-irlande', mediterranee: 'mediterranee', adriatique: 'adriatique', 'mer-egee': 'mer-egee',
    'mer-ionienne': 'mer-ionienne', 'mer-tyrrhenienne': 'mer-tyrrhenienne', 'mer-noire': 'mer-noire',
  },
  en: {
    manche: 'english-channel', atlantique: 'atlantic-ocean', 'mer-du-nord': 'north-sea', 'mer-baltique': 'baltic-sea', 'mer-de-norvege': 'norwegian-sea',
    'mer-d-irlande': 'irish-sea', mediterranee: 'mediterranean-sea', adriatique: 'adriatic-sea', 'mer-egee': 'aegean-sea',
    'mer-ionienne': 'ionian-sea', 'mer-tyrrhenienne': 'tyrrhenian-sea', 'mer-noire': 'black-sea',
  },
  de: {
    manche: 'aermelkanal', atlantique: 'atlantik', 'mer-du-nord': 'nordsee', 'mer-baltique': 'ostsee', 'mer-de-norvege': 'europaeisches-nordmeer',
    'mer-d-irlande': 'irische-see', mediterranee: 'mittelmeer', adriatique: 'adria', 'mer-egee': 'aegaeis',
    'mer-ionienne': 'ionisches-meer', 'mer-tyrrhenienne': 'tyrrhenisches-meer', 'mer-noire': 'schwarzes-meer',
  },
  it: {
    manche: 'manica', atlantique: 'oceano-atlantico', 'mer-du-nord': 'mare-del-nord', 'mer-baltique': 'mar-baltico', 'mer-de-norvege': 'mare-di-norvegia',
    'mer-d-irlande': 'mare-d-irlanda', mediterranee: 'mar-mediterraneo', adriatique: 'mare-adriatico', 'mer-egee': 'mar-egeo',
    'mer-ionienne': 'mar-ionio', 'mer-tyrrhenienne': 'mar-tirreno', 'mer-noire': 'mar-nero',
  },
};

export const MONTH_NAMES: Record<Lang, string[]> = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
};
export const MONTH_SLUGS: Record<Lang, string[]> = {
  fr: ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'],
  en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  de: ['januar', 'februar', 'maerz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
};

/** Section words in URLs: /fr/mers/, /en/seas/, /de/meere/… */
export const SEGMENTS: Record<Lang, Record<'seas' | 'months' | 'countries' | 'guides' | 'legal' | 'privacy' | 'credits', string>> = {
  fr: { seas: 'mers', months: 'mois', countries: 'pays', guides: 'guides', legal: 'mentions-legales', privacy: 'confidentialite', credits: 'credits-photos' },
  en: { seas: 'seas', months: 'months', countries: 'countries', guides: 'guides', legal: 'legal-notice', privacy: 'privacy', credits: 'photo-credits' },
  de: { seas: 'meere', months: 'monate', countries: 'laender', guides: 'ratgeber', legal: 'impressum', privacy: 'datenschutz', credits: 'bildnachweis' },
  it: { seas: 'mari', months: 'mesi', countries: 'paesi', guides: 'guide', legal: 'note-legali', privacy: 'privacy', credits: 'crediti-foto' },
};

/**
 * How each sea is written: `name` (titles, tables), `short` (menus), and the forms a sentence needs.
 * fr: the "l'océan Atlantique", of "de l'océan Atlantique", in "dans l'Atlantique"
 * en: the "the Atlantic", of "the Atlantic Ocean" ("water temperature in …" uses `in`), in "in the Atlantic"
 * de: the "der Atlantik", of "des Atlantiks", in "im Atlantik"
 * it: the "l'Atlantico", of "dell'Atlantico", in "nell'Atlantico"
 */
export type SeaForms = { name: string; short: string; the: string; of: string; in: string };
export const SEA_FORMS: Record<Lang, Record<Sea, SeaForms>> = {
  fr: {
    manche: { name: 'Manche', short: 'Manche', the: 'la Manche', of: 'de la Manche', in: 'en Manche' },
    atlantique: { name: 'Océan Atlantique', short: 'Atlantique', the: "l'océan Atlantique", of: "de l'océan Atlantique", in: "dans l'Atlantique" },
    'mer-du-nord': { name: 'Mer du Nord', short: 'Mer du Nord', the: 'la mer du Nord', of: 'de la mer du Nord', in: 'en mer du Nord' },
    'mer-baltique': { name: 'Mer Baltique', short: 'Mer Baltique', the: 'la mer Baltique', of: 'de la mer Baltique', in: 'en mer Baltique' },
    'mer-de-norvege': { name: 'Mer de Norvège', short: 'Mer de Norvège', the: 'la mer de Norvège', of: 'de la mer de Norvège', in: 'en mer de Norvège' },
    'mer-d-irlande': { name: "Mer d'Irlande", short: "Mer d'Irlande", the: "la mer d'Irlande", of: "de la mer d'Irlande", in: "en mer d'Irlande" },
    mediterranee: { name: 'Mer Méditerranée', short: 'Méditerranée', the: 'la Méditerranée', of: 'de la Méditerranée', in: 'en Méditerranée' },
    adriatique: { name: 'Mer Adriatique', short: 'Mer Adriatique', the: 'la mer Adriatique', of: 'de la mer Adriatique', in: 'en mer Adriatique' },
    'mer-egee': { name: 'Mer Égée', short: 'Mer Égée', the: 'la mer Égée', of: 'de la mer Égée', in: 'en mer Égée' },
    'mer-ionienne': { name: 'Mer Ionienne', short: 'Mer Ionienne', the: 'la mer Ionienne', of: 'de la mer Ionienne', in: 'en mer Ionienne' },
    'mer-tyrrhenienne': { name: 'Mer Tyrrhénienne', short: 'Mer Tyrrhénienne', the: 'la mer Tyrrhénienne', of: 'de la mer Tyrrhénienne', in: 'en mer Tyrrhénienne' },
    'mer-noire': { name: 'Mer Noire', short: 'Mer Noire', the: 'la mer Noire', of: 'de la mer Noire', in: 'en mer Noire' },
  },
  en: {
    manche: { name: 'English Channel', short: 'English Channel', the: 'the Channel', of: 'the English Channel', in: 'in the Channel' },
    atlantique: { name: 'Atlantic Ocean', short: 'Atlantic', the: 'the Atlantic', of: 'the Atlantic Ocean', in: 'in the Atlantic' },
    'mer-du-nord': { name: 'North Sea', short: 'North Sea', the: 'the North Sea', of: 'the North Sea', in: 'in the North Sea' },
    'mer-baltique': { name: 'Baltic Sea', short: 'Baltic Sea', the: 'the Baltic', of: 'the Baltic Sea', in: 'in the Baltic' },
    'mer-de-norvege': { name: 'Norwegian Sea', short: 'Norwegian Sea', the: 'the Norwegian Sea', of: 'the Norwegian Sea', in: 'in the Norwegian Sea' },
    'mer-d-irlande': { name: 'Irish Sea', short: 'Irish Sea', the: 'the Irish Sea', of: 'the Irish Sea', in: 'in the Irish Sea' },
    mediterranee: { name: 'Mediterranean Sea', short: 'Mediterranean', the: 'the Mediterranean', of: 'the Mediterranean', in: 'in the Mediterranean' },
    adriatique: { name: 'Adriatic Sea', short: 'Adriatic', the: 'the Adriatic', of: 'the Adriatic Sea', in: 'in the Adriatic' },
    'mer-egee': { name: 'Aegean Sea', short: 'Aegean', the: 'the Aegean', of: 'the Aegean Sea', in: 'in the Aegean' },
    'mer-ionienne': { name: 'Ionian Sea', short: 'Ionian Sea', the: 'the Ionian Sea', of: 'the Ionian Sea', in: 'in the Ionian Sea' },
    'mer-tyrrhenienne': { name: 'Tyrrhenian Sea', short: 'Tyrrhenian Sea', the: 'the Tyrrhenian Sea', of: 'the Tyrrhenian Sea', in: 'in the Tyrrhenian Sea' },
    'mer-noire': { name: 'Black Sea', short: 'Black Sea', the: 'the Black Sea', of: 'the Black Sea', in: 'in the Black Sea' },
  },
  de: {
    manche: { name: 'Ärmelkanal', short: 'Ärmelkanal', the: 'der Ärmelkanal', of: 'des Ärmelkanals', in: 'im Ärmelkanal' },
    atlantique: { name: 'Atlantik', short: 'Atlantik', the: 'der Atlantik', of: 'des Atlantiks', in: 'im Atlantik' },
    'mer-du-nord': { name: 'Nordsee', short: 'Nordsee', the: 'die Nordsee', of: 'der Nordsee', in: 'in der Nordsee' },
    'mer-baltique': { name: 'Ostsee', short: 'Ostsee', the: 'die Ostsee', of: 'der Ostsee', in: 'in der Ostsee' },
    'mer-de-norvege': { name: 'Europäisches Nordmeer', short: 'Europäisches Nordmeer', the: 'das Europäische Nordmeer', of: 'des Europäischen Nordmeers', in: 'im Europäischen Nordmeer' },
    'mer-d-irlande': { name: 'Irische See', short: 'Irische See', the: 'die Irische See', of: 'der Irischen See', in: 'in der Irischen See' },
    mediterranee: { name: 'Mittelmeer', short: 'Mittelmeer', the: 'das Mittelmeer', of: 'des Mittelmeers', in: 'im Mittelmeer' },
    adriatique: { name: 'Adria', short: 'Adria', the: 'die Adria', of: 'der Adria', in: 'in der Adria' },
    'mer-egee': { name: 'Ägäis', short: 'Ägäis', the: 'die Ägäis', of: 'der Ägäis', in: 'in der Ägäis' },
    'mer-ionienne': { name: 'Ionisches Meer', short: 'Ionisches Meer', the: 'das Ionische Meer', of: 'des Ionischen Meers', in: 'im Ionischen Meer' },
    'mer-tyrrhenienne': { name: 'Tyrrhenisches Meer', short: 'Tyrrhenisches Meer', the: 'das Tyrrhenische Meer', of: 'des Tyrrhenischen Meers', in: 'im Tyrrhenischen Meer' },
    'mer-noire': { name: 'Schwarzes Meer', short: 'Schwarzes Meer', the: 'das Schwarze Meer', of: 'des Schwarzen Meers', in: 'im Schwarzen Meer' },
  },
  it: {
    manche: { name: 'Manica', short: 'Manica', the: 'la Manica', of: 'della Manica', in: 'nella Manica' },
    atlantique: { name: 'Oceano Atlantico', short: 'Atlantico', the: "l'Atlantico", of: "dell'Atlantico", in: "nell'Atlantico" },
    'mer-du-nord': { name: 'Mare del Nord', short: 'Mare del Nord', the: 'il Mare del Nord', of: 'del Mare del Nord', in: 'nel Mare del Nord' },
    'mer-baltique': { name: 'Mar Baltico', short: 'Mar Baltico', the: 'il Baltico', of: 'del Baltico', in: 'nel Baltico' },
    'mer-de-norvege': { name: 'Mare di Norvegia', short: 'Mare di Norvegia', the: 'il Mare di Norvegia', of: 'del Mare di Norvegia', in: 'nel Mare di Norvegia' },
    'mer-d-irlande': { name: "Mare d'Irlanda", short: "Mare d'Irlanda", the: "il Mare d'Irlanda", of: "del Mare d'Irlanda", in: "nel Mare d'Irlanda" },
    mediterranee: { name: 'Mar Mediterraneo', short: 'Mediterraneo', the: 'il Mediterraneo', of: 'del Mediterraneo', in: 'nel Mediterraneo' },
    adriatique: { name: 'Mare Adriatico', short: 'Adriatico', the: "l'Adriatico", of: "dell'Adriatico", in: "nell'Adriatico" },
    'mer-egee': { name: 'Mar Egeo', short: 'Egeo', the: "l'Egeo", of: "dell'Egeo", in: "nell'Egeo" },
    'mer-ionienne': { name: 'Mar Ionio', short: 'Ionio', the: 'lo Ionio', of: 'dello Ionio', in: 'nello Ionio' },
    'mer-tyrrhenienne': { name: 'Mar Tirreno', short: 'Tirreno', the: 'il Tirreno', of: 'del Tirreno', in: 'nel Tirreno' },
    'mer-noire': { name: 'Mar Nero', short: 'Mar Nero', the: 'il Mar Nero', of: 'del Mar Nero', in: 'nel Mar Nero' },
  },
};

/** URL slug in a given language: German writes ä as ae (Ärmelkanal → aermelkanal), the others drop accents. */
export function slugFor(lang: Lang, s: string): string {
  if (lang === 'de') s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
  return s
    .replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/[ðÐ]/g, 'd').replace(/[þÞ]/g, 'th').replace(/[łŁ]/g, 'l').replace(/[ħĦ]/g, 'h')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
