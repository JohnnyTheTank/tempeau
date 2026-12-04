// Points of interest around the coast from Wikidata (CC0, no attribution needed): named beaches, marinas and ports,
// lighthouses, islands, capes and coves. Written to data/places.json, then matched to spots at build time.
// Usage: npx tsx scripts/build-places.ts
import fs from 'node:fs';

const UA = { 'User-Agent': 'seatemp/1.0 (https://seatemp.eu)', Accept: 'application/sparql-results+json' };
const TYPES: Record<string, string> = {
  beach: 'Q40080',
  marina: 'Q721207',
  port: 'Q44782',
  lighthouse: 'Q39715',
  island: 'Q23442',
  cape: 'Q185113',
  cove: 'Q31615',
  calanque: 'Q1056431',
};
// Europe split in tiles so each query stays well under the 60 s limit. [west, south, east, north]
const TILES: [number, number, number, number][] = [];
for (let lon = -32; lon < 45; lon += 5.5) for (let lat = 27; lat < 72; lat += 4.5) TILES.push([lon, lat, Math.min(lon + 5.5, 45), Math.min(lat + 4.5, 72)]);

async function sparql(q: string) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql?' + new URLSearchParams({ query: q }), { headers: UA });
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()).results.bindings as any[];
    } catch (e) {
      console.warn('  retry', String(e));
      await new Promise((res) => setTimeout(res, 5000 * (i + 1)));
    }
  }
  return [];
}

type Place = { t: string; n: string; a: number; o: number };
const places = new Map<string, Place>();
// One job per (type, tile); 5 queries at a time, which the Wikidata Query Service tolerates.
const jobs = Object.entries(TYPES).flatMap(([type, q]) => TILES.map((tile) => ({ type, q, tile })));
let done = 0;
async function worker() {
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [w, s, e, n] = j.tile;
    const rows = await sparql(`
      SELECT ?item ?fr ?en ?coord WHERE {
        SERVICE wikibase:box { ?item wdt:P625 ?coord. bd:serviceParam wikibase:cornerSouthWest "Point(${w} ${s})"^^geo:wktLiteral; wikibase:cornerNorthEast "Point(${e} ${n})"^^geo:wktLiteral. }
        ?item wdt:P31/wdt:P279? wd:${j.q}.
        OPTIONAL { ?item rdfs:label ?fr FILTER(lang(?fr) = "fr") }
        OPTIONAL { ?item rdfs:label ?en FILTER(lang(?en) = "en") }
      }`);
    for (const r of rows) {
      const id = r.item.value.split('/').pop();
      if (places.has(id)) continue;
      const name = r.fr?.value ?? r.en?.value;
      const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.coord.value);
      if (!name || !m || /^Q\d+$/.test(name)) continue;
      places.set(id, { t: j.type, n: name, a: +(+m[2]).toFixed(4), o: +(+m[1]).toFixed(4) });
    }
    if (++done % 100 === 0) console.log(`${done} queries, ${places.size} places`);
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
const count: Record<string, number> = {};
for (const p of places.values()) count[p.t] = (count[p.t] ?? 0) + 1;
console.log(count);
fs.writeFileSync('data/places.json', JSON.stringify([...places.values()]));
console.log(`Wrote ${places.size} places`);
