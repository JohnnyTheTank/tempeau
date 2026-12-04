// Finds one freely licensed photo per spot on Wikimedia Commons and writes data/images.json.
// 1. Commons files geotagged within 5 km, scored on their title (beach / harbour / sea words first).
// 2. Fallback: the lead image of the nearest French Wikipedia article (usually the town).
// Images are hotlinked from upload.wikimedia.org thumbnails and credited on the page (author, licence, source).
// Usage: npx tsx scripts/build-images.ts [--force]   (keeps existing entries unless --force)
import fs from 'node:fs';

type Spot = { id: string; name: string; country: string; lat: number; lon: number; pop: number };
export type Img = { src: string; w: number; h: number; artist: string; license: string; page: string; title: string };

const OUT = 'data/images.json';
const UA = { 'User-Agent': 'seatemp/1.0 (https://seatemp.eu)' };
const spots: Spot[] = JSON.parse(fs.readFileSync('data/spots.json', 'utf8'));
const force = process.argv.includes('--force');
const out: Record<string, Img | null> = fs.existsSync(OUT) && !force ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

const GOOD = /\b(plages?|beach(es)?|playas?|platja|spiaggia|praia|pla[zž]a|strand|παραλία|plaj[ıi]|baie|bay|bah[ií]a|golfe|golfo|gulf|calas?|calanques?|criques?|cove|harbou?r|marina|puerto|vieux[- ]port|port de|seafront|bord de mer|lungomare|paseo mar[ií]timo|front de mer|coastline|falaises?|cliffs?|phare|lighthouse|faro)\b/i;
const BAD = /map|check-in|registration|cath[eé]dral|kyrka|kerk\b|igreja|supermarket|gift shop|chip shop|caf[eé]\b|admiralty|chart\b|gare\b|scrapping|hotel|h[oô]tel|ca\. \d{4}|\b1[89]\d\d\b|neve\b|polarnight|tabern|zarzuela|teatro|theat|th[eé][aâ]tre|mairie|town hall|rathaus|municipio|grues|cranes|granul|plasti|pollution|d[eé]chets|litter|garbage|eglisa|carte|plan\b|logo|blason|coat of arms|wappen|flag|drapeau|church|[eé]glise|chiesa|iglesia|kirche|interior|int[eé]rieur|altar|autel|museum|mus[eé]e|statue|plaque|grave|tomb|cemetery|cimeti|monument aux|street sign|panneau|bus|train|station|car\b|truck|insect|flower|fleur|bird|oiseau|portrait|\.svg|\.tif|\.pdf|\.gif|aerial|a[eé]rienne|satellite|diagram|schema|scan|document/i;
const FREE = /^(CC BY(-SA)? [0-9.]+|CC0|Public domain|PD)/i;

async function api(host: string, params: Record<string, string | number>) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), format: 'json', formatversion: '2' });
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.status === 429 || r.status >= 500) throw new Error(String(r.status));
      return await r.json();
    } catch {
      await new Promise((res) => setTimeout(res, 2000 * (i + 1)));
    }
  }
  return {};
}

const strip = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** imageinfo for up to 50 file titles; returns usable landscape photos. */
async function info(titles: string[]): Promise<(Img & { score: number })[]> {
  if (!titles.length) return [];
  const d = await api('commons.wikimedia.org', { action: 'query', titles: titles.join('|'), prop: 'imageinfo', iiprop: 'url|size|extmetadata|mime', iiurlwidth: 960 });
  const res: (Img & { score: number })[] = [];
  for (const p of d.query?.pages ?? []) {
    const ii = p.imageinfo?.[0];
    if (!ii || ii.mime !== 'image/jpeg') continue;
    const m = ii.extmetadata ?? {};
    const license = strip(m.LicenseShortName?.value);
    if (!FREE.test(license)) continue;
    if (ii.width < 1000 || ii.width < ii.height * 1.2 || ii.width > ii.height * 2.4) continue; // landscape, not panoramas
    const title = p.title.replace(/^File:/, '');
    res.push({
      src: String(ii.thumburl).split('?')[0], w: ii.thumbwidth, h: ii.thumbheight, artist: strip(m.Artist?.value).slice(0, 80) || 'Auteur inconnu',
      license, page: ii.descriptionurl, title,
      score: (GOOD.test(title) ? 3 : 0) + (ii.width >= 2000 ? 1 : 0),
    });
  }
  return res;
}

async function find(s: Spot): Promise<Img | null> {
  // 1. Geotagged Commons photos near the spot.
  const geo = await api('commons.wikimedia.org', { action: 'query', list: 'geosearch', gscoord: `${s.lat}|${s.lon}`, gsradius: 6000, gsnamespace: 6, gslimit: 120 });
  const near: { title: string; dist: number }[] = geo.query?.geosearch ?? [];
  const ranked = near
    .filter((g) => !BAD.test(g.title))
    .map((g) => ({ ...g, pre: (GOOD.test(g.title) ? 3 : 0) - g.dist / 5000 }))
    .sort((a, b) => b.pre - a.pre)
    .slice(0, 40);
  const cands = (await info(ranked.filter((r) => r.pre > 0).map((r) => r.title).slice(0, 40))).sort((a, b) => b.score - a.score);
  if (cands[0] && cands[0].score >= 3) return cands[0];

  // 2. Lead image of the town's own French Wikipedia article, looked up by name and checked against the coordinates.
  const wp = await api('fr.wikipedia.org', {
    action: 'query', titles: [s.name, `${s.name} (${s.country})`].join('|'), redirects: 1,
    prop: 'pageimages|coordinates|pageprops', piprop: 'name', pilicense: 'free', ppprop: 'disambiguation',
  });
  const town = (wp.query?.pages ?? []).find((p: any) => {
    const c = p.coordinates?.[0];
    return p.pageimage && !p.pageprops && c && Math.hypot(c.lat - s.lat, (c.lon - s.lon) * Math.cos((s.lat * Math.PI) / 180)) < 0.15;
  });
  if (town && !BAD.test(town.pageimage)) {
    const lead = await info([`File:${town.pageimage}`]);
    if (lead[0]) return lead[0];
  }
  // 3. Commons full-text search: the town name plus a sea word, both in the file title.
  const q = await api('commons.wikimedia.org', {
    action: 'query', list: 'search', srnamespace: 6, srlimit: 20,
    srsearch: `intitle:"${s.name}" plage OR beach OR playa OR spiaggia OR praia OR harbour OR port OR mer OR sea filetype:bitmap`,
  });
  const norm2 = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const hits = (q.query?.search ?? []).map((h: any) => h.title).filter((t: string) => GOOD.test(t) && !BAD.test(t) && norm2(t).includes(norm2(s.name)));
  const found = (await info(hits.slice(0, 15))).sort((a, b) => b.score - a.score);
  if (found[0]) return found[0];
  return null; // better no photo than a random one
}

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const todo = spots.filter((s) => (only ? only.includes(s.name) : force || !(s.id in out))).sort((a, b) => b.pop - a.pop);
console.log(`${todo.length} spots to look up (${Object.keys(out).length} already done)`);
let done = 0;
const save = () => fs.writeFileSync(OUT, JSON.stringify(out));
async function worker() {
  for (let s = todo.shift(); s; s = todo.shift()) {
    const img = await find(s);
    out[s.id] = img ? (({ score, ...rest }: any) => rest)(img) : null;
    if (++done % 50 === 0) { save(); console.log(`${done} done, ${Object.values(out).filter(Boolean).length} with a photo`); }
  }
}
await Promise.all(Array.from({ length: 10 }, worker));
save();
console.log(`Done: ${Object.values(out).filter(Boolean).length} / ${spots.length} spots have a photo`);
