// Generates data/spots.json: every European locality within COAST_KM of the sea coast.
// Sources (downloaded to data/raw/, not committed):
//   GeoNames cities1000 + admin1 codes + French alternate names (CC-BY 4.0)
//   Natural Earth 10m coastline + marine polygons (public domain)
//   NOAA OISST land/sea mask (public domain) — each spot gets its nearest ocean grid cell.
// Run: npx tsx scripts/build-spots.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { slugify, type Sea } from '../src/lib/geo.ts';
import { cellKey, fetchBlock, idxLat, idxLon, latIdx, lonIdx, timeAxis } from './lib/oisst.ts';

// Max distance to the coast: big cities' centroids sit a few km inland but are searched for ("température eau Valence").
const coastKm = (pop: number) => (pop >= 100_000 ? 10 : pop >= 20_000 ? 5 : 2);
const MAX_CELL_KM = 45; // drop places whose nearest ocean cell is farther (lakes, deep fjords, lagoons)
const DEDUPE_KM = 1.5; // two localities closer than this: keep the most populated

const COUNTRIES: Record<string, string> = {
  FR: 'France', ES: 'Espagne', PT: 'Portugal', IT: 'Italie', GR: 'Grèce', HR: 'Croatie', ME: 'Monténégro',
  AL: 'Albanie', SI: 'Slovénie', MT: 'Malte', CY: 'Chypre', MC: 'Monaco', GB: 'Royaume-Uni', IE: 'Irlande',
  BE: 'Belgique', NL: 'Pays-Bas', DE: 'Allemagne', DK: 'Danemark', NO: 'Norvège', SE: 'Suède', FI: 'Finlande',
  EE: 'Estonie', LV: 'Lettonie', LT: 'Lituanie', PL: 'Pologne', IS: 'Islande', FO: 'Îles Féroé', BG: 'Bulgarie',
  RO: 'Roumanie',
};

// Natural Earth marine polygon name → site sea
const SEA_OF: Record<string, Sea> = {
  'North Atlantic Ocean': 'atlantique', 'Bay of Biscay': 'atlantique', 'Bristol Channel': 'atlantique',
  'Denmark Strait': 'atlantique', 'Greenland Sea': 'atlantique',
  'English Channel': 'manche',
  'North Sea': 'mer-du-nord', 'Skagerrak': 'mer-du-nord', 'Waddenzee': 'mer-du-nord', 'Boknafjorden': 'mer-du-nord',
  'Kattegat': 'mer-baltique', 'Baltic Sea': 'mer-baltique', 'Gulf of Finland': 'mer-baltique', 'Gulf of Bothnia': 'mer-baltique',
  'Gulf of Riga': 'mer-baltique', 'Stettiner Haff': 'mer-baltique', 'Kaliningrad': 'mer-baltique', 'Øresund': 'mer-baltique',
  'Mecklenburger Bucht': 'mer-baltique',
  'Norwegian Sea': 'mer-de-norvege', 'Vestfjorden': 'mer-de-norvege', 'Sognefjorden': 'mer-de-norvege',
  'Trondheimsfjorden': 'mer-de-norvege', 'Barents Sea': 'mer-de-norvege', 'Arctic Ocean': 'mer-de-norvege',
  'Irish Sea': 'mer-d-irlande', 'Inner Seas': 'mer-d-irlande',
  'Mediterranean Sea': 'mediterranee', 'Balearic Sea': 'mediterranee', 'Alboran Sea': 'mediterranee',
  'Ligurian Sea': 'mediterranee', 'Golfe du Lion': 'mediterranee', 'Strait of Gibraltar': 'mediterranee',
  'Tyrrhenian Sea': 'mer-tyrrhenienne', 'Adriatic Sea': 'adriatique', 'Ionian Sea': 'mer-ionienne',
  'Aegean Sea': 'mer-egee', 'Sea of Crete': 'mer-egee', 'Dardanelles': 'mer-egee', 'Sea of Marmara': 'mer-egee',
  'Black Sea': 'mer-noire',
};

// Seaside resorts people search for that the GeoNames rules miss: the commune centre sits inland (Lacanau, Biscarrosse),
// the resort isn't in cities1000 (Hossegor, Cap-Ferret), or a bigger neighbour swallows it in the dedupe (Deauville).
// The point is the main beach. pop: commune order of magnitude, used for sorting only.
// admin1 = GeoNames FR codes: 28 Normandie, 32 Hauts-de-France, 52 Pays de la Loire, 53 Bretagne,
// 75 Nouvelle-Aquitaine, 76 Occitanie, 93 Provence-Alpes-Côte d'Azur, 94 Corse.
const RESORTS: { name: string; cc: string; admin1: string; lat: number; lon: number; pop: number }[] = [
  // Gironde
  { name: 'Montalivet-les-Bains', cc: 'FR', admin1: '75', lat: 45.3786, lon: -1.1592, pop: 2500 },
  { name: 'Hourtin', cc: 'FR', admin1: '75', lat: 45.2228, lon: -1.1667, pop: 3500 },
  { name: 'Carcans', cc: 'FR', admin1: '75', lat: 45.0811, lon: -1.1953, pop: 2600 },
  { name: 'Lacanau', cc: 'FR', admin1: '75', lat: 45.0003, lon: -1.2003, pop: 5600 },
  { name: 'Le Porge', cc: 'FR', admin1: '75', lat: 44.8925, lon: -1.2153, pop: 3000 },
  { name: 'Cap-Ferret', cc: 'FR', admin1: '75', lat: 44.6436, lon: -1.2489, pop: 8500 },
  { name: 'Pyla-sur-Mer', cc: 'FR', admin1: '75', lat: 44.6300, lon: -1.2000, pop: 2000 },
  // Landes
  { name: 'Biscarrosse', cc: 'FR', admin1: '75', lat: 44.4500, lon: -1.2500, pop: 14000 },
  { name: 'Mimizan', cc: 'FR', admin1: '75', lat: 44.2131, lon: -1.2981, pop: 7000 },
  { name: 'Contis-Plage', cc: 'FR', admin1: '75', lat: 44.0911, lon: -1.3194, pop: 1500 },
  { name: 'Vielle-Saint-Girons', cc: 'FR', admin1: '75', lat: 43.9547, lon: -1.3594, pop: 1200 },
  { name: 'Moliets-et-Maa', cc: 'FR', admin1: '75', lat: 43.8519, lon: -1.3878, pop: 1300 },
  { name: 'Messanges', cc: 'FR', admin1: '75', lat: 43.8139, lon: -1.3967, pop: 1100 },
  { name: 'Seignosse', cc: 'FR', admin1: '75', lat: 43.7083, lon: -1.4361, pop: 4000 },
  { name: 'Hossegor', cc: 'FR', admin1: '75', lat: 43.6650, lon: -1.4436, pop: 4000 },
  { name: 'Labenne', cc: 'FR', admin1: '75', lat: 43.5953, lon: -1.4575, pop: 7000 },
  { name: 'Ondres', cc: 'FR', admin1: '75', lat: 43.5722, lon: -1.4844, pop: 5500 },
  { name: 'Tarnos', cc: 'FR', admin1: '75', lat: 43.5503, lon: -1.5003, pop: 12000 },
  // Pays basque
  { name: 'Guéthary', cc: 'FR', admin1: '75', lat: 43.4247, lon: -1.6094, pop: 1300 },
  { name: 'Ciboure', cc: 'FR', admin1: '75', lat: 43.3853, lon: -1.6731, pop: 6500 },
  { name: 'Hendaye', cc: 'FR', admin1: '75', lat: 43.3725, lon: -1.7744, pop: 17000 },
  // Pays de la Loire, Bretagne, Charente-Maritime
  { name: 'Noirmoutier-en-l\'Île', cc: 'FR', admin1: '52', lat: 47.0050, lon: -2.2550, pop: 4800 },
  { name: 'Trégastel', cc: 'FR', admin1: '53', lat: 48.8256, lon: -3.5122, pop: 2400 },
  { name: 'La Flotte', cc: 'FR', admin1: '75', lat: 46.1883, lon: -1.3283, pop: 2900 },
  // Normandie, Hauts-de-France
  { name: 'Deauville', cc: 'FR', admin1: '28', lat: 49.3594, lon: 0.0700, pop: 3600 },
  { name: 'Hardelot-Plage', cc: 'FR', admin1: '32', lat: 50.6331, lon: 1.5800, pop: 3700 },
  { name: 'Stella-Plage', cc: 'FR', admin1: '32', lat: 50.4750, lon: 1.5800, pop: 5000 },
  // Pyrénées-Orientales, Aude, Hérault
  { name: 'Argelès-sur-Mer', cc: 'FR', admin1: '76', lat: 42.5469, lon: 3.0436, pop: 10500 },
  { name: 'Torreilles', cc: 'FR', admin1: '76', lat: 42.7639, lon: 3.0367, pop: 4000 },
  { name: 'Leucate', cc: 'FR', admin1: '76', lat: 42.9100, lon: 3.0525, pop: 4500 },
  { name: 'Port-la-Nouvelle', cc: 'FR', admin1: '76', lat: 43.0120, lon: 3.0620, pop: 6000 },
  { name: 'Gruissan', cc: 'FR', admin1: '76', lat: 43.0950, lon: 3.1030, pop: 5000 },
  { name: 'Narbonne-Plage', cc: 'FR', admin1: '76', lat: 43.1647, lon: 3.1667, pop: 2000 },
  { name: 'Saint-Pierre-la-Mer', cc: 'FR', admin1: '76', lat: 43.1817, lon: 3.1919, pop: 1500 },
  { name: 'Vendres-Plage', cc: 'FR', admin1: '76', lat: 43.2342, lon: 3.2600, pop: 1500 },
  { name: 'Sérignan', cc: 'FR', admin1: '76', lat: 43.2611, lon: 3.3192, pop: 7000 },
  { name: 'Portiragnes', cc: 'FR', admin1: '76', lat: 43.2789, lon: 3.3628, pop: 3500 },
  { name: 'Vias', cc: 'FR', admin1: '76', lat: 43.2944, lon: 3.4106, pop: 5800 },
  { name: 'Marseillan', cc: 'FR', admin1: '76', lat: 43.3194, lon: 3.5475, pop: 8000 },
  { name: 'Carnon', cc: 'FR', admin1: '76', lat: 43.5469, lon: 3.9775, pop: 4000 },
  // Var, Corse
  { name: 'Giens', cc: 'FR', admin1: '93', lat: 43.0397, lon: 6.1347, pop: 2000 },
  { name: 'Bormes-les-Mimosas', cc: 'FR', admin1: '93', lat: 43.1197, lon: 6.3567, pop: 8000 },
  { name: 'La Croix-Valmer', cc: 'FR', admin1: '93', lat: 43.1950, lon: 6.5700, pop: 3500 },
  { name: 'Ramatuelle', cc: 'FR', admin1: '93', lat: 43.2378, lon: 6.6597, pop: 2100 },
  { name: 'Port-Grimaud', cc: 'FR', admin1: '93', lat: 43.2742, lon: 6.5797, pop: 4500 },
  { name: 'Saint-Aygulf', cc: 'FR', admin1: '93', lat: 43.3906, lon: 6.7231, pop: 5000 },
  { name: 'Agay', cc: 'FR', admin1: '93', lat: 43.4333, lon: 6.8667, pop: 2000 },
  { name: 'Algajola', cc: 'FR', admin1: '94', lat: 42.6100, lon: 8.8600, pop: 300 },
];

// GeoNames spellings that don't match how the place is written in French.
const RENAME: Record<string, string> = { Guethary: 'Guéthary', 'Port-La Nouvelle': 'Port-la-Nouvelle' };

const RAW = 'data/raw';
const SOURCES: [string, string][] = [
  ['cities1000.txt', 'https://download.geonames.org/export/dump/cities1000.zip'],
  ['admin1.txt', 'https://download.geonames.org/export/dump/admin1CodesASCII.txt'],
  ['coast.geojson', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_coastline.geojson'],
  ['marine.geojson', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_geography_marine_polys.geojson'],
];

function ensureSources() {
  for (const [file, url] of SOURCES) {
    if (existsSync(`${RAW}/${file}`)) continue;
    console.log(`Downloading ${url}`);
    if (url.endsWith('.zip')) execSync(`curl -sL -o ${RAW}/tmp.zip ${url} && unzip -o -q ${RAW}/tmp.zip -d ${RAW} && rm ${RAW}/tmp.zip`);
    else execSync(`curl -sL -o ${RAW}/${file} ${url}`);
  }
  if (!existsSync(`${RAW}/alt-fr.txt`)) {
    console.log('Downloading GeoNames alternate names (~200 MB, French names only are kept)');
    execSync(`curl -sL -o ${RAW}/alt.zip https://download.geonames.org/export/dump/alternateNamesV2.zip && unzip -o -q ${RAW}/alt.zip alternateNamesV2.txt -d ${RAW} && grep -P '\\tfr\\t' ${RAW}/alternateNamesV2.txt > ${RAW}/alt-fr.txt && rm ${RAW}/alt.zip ${RAW}/alternateNamesV2.txt`);
  }
}

// ---------- geometry ----------
const kmX = (lat: number) => 111.32 * Math.cos((lat * Math.PI) / 180);
const KM_Y = 110.57;
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  return Math.hypot((lon2 - lon1) * kmX((lat1 + lat2) / 2), (lat2 - lat1) * KM_Y);
}

function coastIndex() {
  const B = 0.1;
  const grid = new Map<string, [number[], number[]][]>();
  const coast = JSON.parse(readFileSync(`${RAW}/coast.geojson`, 'utf8'));
  for (const f of coast.features) {
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const l of lines) for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1];
      if (a[1] < 25 || a[1] > 73 || a[0] < -33 || a[0] > 46) continue;
      const k = `${Math.floor((a[0] + b[0]) / 2 / B)},${Math.floor((a[1] + b[1]) / 2 / B)}`;
      (grid.get(k) ?? grid.set(k, []).get(k)!).push([a, b]);
    }
  }
  return (lon: number, lat: number) => {
    let best = Infinity;
    const cx = Math.floor(lon / B), cy = Math.floor(lat / B), kx = kmX(lat);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [a, b] of grid.get(`${cx + dx},${cy + dy}`) ?? []) {
      const ax = (a[0] - lon) * kx, ay = (a[1] - lat) * KM_Y, bx = (b[0] - lon) * kx, by = (b[1] - lat) * KM_Y;
      const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
      const t = l2 ? Math.max(0, Math.min(1, -(ax * vx + ay * vy) / l2)) : 0;
      best = Math.min(best, Math.hypot(ax + t * vx, ay + t * vy));
    }
    return best;
  };
}

function seaLocator() {
  const marine = JSON.parse(readFileSync(`${RAW}/marine.geojson`, 'utf8'));
  const polys = marine.features
    .filter((f: any) => SEA_OF[f.properties.name])
    .map((f: any) => ({
      sea: SEA_OF[f.properties.name],
      // generic "Mediterranean"/"Atlantic" polygons are checked last so specific seas win
      generic: ['North Atlantic Ocean', 'Mediterranean Sea', 'Arctic Ocean'].includes(f.properties.name),
      rings: (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][],
    }))
    .sort((a: any, b: any) => Number(a.generic) - Number(b.generic));
  const inRing = (x: number, y: number, r: number[][]) => {
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const at = (lon: number, lat: number): Sea | null => {
    for (const p of polys) for (const poly of p.rings) {
      if (inRing(lon, lat, poly[0]) && !poly.slice(1).some((h) => inRing(lon, lat, h))) return p.sea;
    }
    return null;
  };
  // Try the point, then rings of points around it (coastal cells can fall just outside the polygons).
  return (lon: number, lat: number): Sea | null => {
    for (const r of [0, 0.15, 0.3, 0.5, 0.8, 1.2]) {
      for (let a = 0; a < (r ? 12 : 1); a++) {
        const s = at(lon + r * Math.cos((a * Math.PI) / 6) / Math.cos((lat * Math.PI) / 180), lat + r * Math.sin((a * Math.PI) / 6));
        if (s) return s;
      }
    }
    return null;
  };
}

// ---------- names ----------
function frenchNames(ids: Set<string>) {
  const best = new Map<string, { name: string; score: number }>();
  for (const line of readFileSync(`${RAW}/alt-fr.txt`, 'utf8').split('\n')) {
    const c = line.split('\t');
    if (c.length < 4 || !ids.has(c[1]) || c[6] === '1' || c[7] === '1') continue; // skip colloquial/historic
    if (/^https?:/.test(c[3])) continue;
    const score = (c[4] === '1' ? 2 : 0) + (c[5] === '1' ? 1 : 0);
    const prev = best.get(c[1]);
    if (!prev || score > prev.score) best.set(c[1], { name: c[3], score });
  }
  return (id: string) => best.get(id)?.name;
}

async function main() {
  ensureSources();
  const distToCoast = coastIndex();
  const seaAt = seaLocator();

  // GeoNames columns: 0 id, 1 name, 2 ascii, 4 lat, 5 lon, 7 feature code, 8 country, 10 admin1, 14 population
  const places = readFileSync(`${RAW}/cities1000.txt`, 'utf8').split('\n')
    .map((l) => l.split('\t'))
    .filter((r) => COUNTRIES[r[8]] && !['PPLX', 'PPLH', 'PPLQ', 'PPLW', 'PPLCH'].includes(r[7]))
    .map((r) => ({ gid: r[0], name: r[1], lat: +r[4], lon: +r[5], cc: r[8], admin1: r[10], pop: +r[14] || 0 }))
    // GeoNames files the British bases in Cyprus (Dhekelia) under GB: keep the UK to the British Isles.
    .filter((p) => !(p.cc === 'GB' && p.lat < 49))
    .filter((p) => distToCoast(p.lon, p.lat) <= coastKm(p.pop));
  console.log(`${places.length} coastal localities`);

  // Ocean mask from a recent monthly mean (a cell is "ocean" when it has a value).
  const axis = await timeAxis('sst.mon.mean.nc');
  const mask = await fetchBlock('sst.mon.mean.nc', axis.length - 2, axis.length - 2);
  const nearestCell = (lat: number, lon: number) => {
    const i0 = latIdx(lat), j0 = lonIdx(lon);
    let best: { i: number; j: number; d: number } | null = null;
    for (let di = -8; di <= 8; di++) for (let dj = -8; dj <= 8; dj++) {
      const i = i0 + di, j = (j0 + dj + 1440) % 1440;
      if (Number.isNaN(mask.get(0, i, j))) continue;
      const d = distanceKm(lat, lon, idxLat(i), idxLon(j));
      if (!best || d < best.d) best = { i, j, d };
    }
    return best;
  };

  // Admin1 (region) names: code → geonameid + ascii name
  const admin1 = new Map<string, { gid: string; name: string }>();
  for (const l of readFileSync(`${RAW}/admin1.txt`, 'utf8').split('\n')) {
    const [code, name, , gid] = l.split('\t');
    if (code) admin1.set(code, { gid, name });
  }
  const fr = frenchNames(new Set([...places.map((p) => p.gid), ...[...admin1.values()].map((a) => a.gid)]));

  // Dedupe: most populated first, drop anything within DEDUPE_KM of an already kept place.
  places.sort((a, b) => b.pop - a.pop);
  const kept: typeof places = [];
  const bins = new Map<string, typeof places>();
  const bin = (lat: number, lon: number) => `${Math.floor(lat * 20)},${Math.floor(lon * 20)}`;
  for (const p of places) {
    let near = false;
    for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1 && !near; b++) {
      near = (bins.get(`${Math.floor(p.lat * 20) + a},${Math.floor(p.lon * 20) + b}`) ?? []).some((q) => distanceKm(p.lat, p.lon, q.lat, q.lon) < DEDUPE_KM);
    }
    if (near) continue;
    kept.push(p);
    (bins.get(bin(p.lat, p.lon)) ?? bins.set(bin(p.lat, p.lon), []).get(bin(p.lat, p.lon))!).push(p);
  }
  // Resorts go in after the dedupe, so a bigger neighbour can't swallow them; skip any already found by GeoNames.
  for (const r of RESORTS) {
    const twin = kept.find((p) => p.cc === r.cc && (slugify(fr(p.gid) ?? p.name) === slugify(r.name) || distanceKm(p.lat, p.lon, r.lat, r.lon) < 0.5));
    if (twin) { console.log(`  resort ${r.name} already there as ${fr(twin.gid) ?? twin.name}`); continue; }
    kept.push({ gid: `r-${slugify(r.name)}`, ...r });
  }

  const spots = [];
  const used = new Set<string>();
  const twins = new Set<string>();
  let noCell = 0, noSea = 0;
  for (const p of kept) {
    const cell = nearestCell(p.lat, p.lon);
    if (!cell || cell.d > MAX_CELL_KM) { noCell++; continue; }
    let sea = seaAt(idxLon(cell.j), idxLat(cell.i)) ?? seaAt(p.lon, p.lat);
    // Natural Earth puts the Iroise Sea (Brest, Crozon) in the Channel polygon: west/south Brittany is Atlantic.
    if (sea === 'manche' && p.lat < 48.55 && p.lon < -2.5) sea = 'atlantique';
    if (!sea) { noSea++; continue; }
    const a1 = admin1.get(`${p.cc}.${p.admin1}`);
    const region = ((a1 && (fr(a1.gid) ?? a1.name)) || COUNTRIES[p.cc]).replace(/^Région (de |d'|du )?/, '').replace(/^(Comté|District) (de |d'|du )?/, '');
    const name = RENAME[fr(p.gid) ?? p.name] ?? fr(p.gid) ?? p.name;
    const country = COUNTRIES[p.cc];
    const countrySlug = slugify(country), regionSlug = slugify(region);
    // Same name, region and ocean cell as a bigger place already kept (kept is sorted by population): both pages would
    // show the same figures and text (Borgarnes, Golfo Aranci, Brevik), so keep one.
    const twin = `${countrySlug}/${regionSlug}/${slugify(name)}/${cellKey(cell.i, cell.j)}`;
    if (twins.has(twin)) continue;
    twins.add(twin);
    let slug = slugify(name) || p.gid;
    while (used.has(`${countrySlug}/${regionSlug}/${slug}`)) slug = `${slug}-${p.gid}`;
    used.add(`${countrySlug}/${regionSlug}/${slug}`);
    spots.push({
      id: `${countrySlug}-${regionSlug}-${slug}`, slug, name, country, countrySlug, region, regionSlug,
      lat: Math.round(p.lat * 1e4) / 1e4, lon: Math.round(p.lon * 1e4) / 1e4, sea, pop: p.pop, cell: cellKey(cell.i, cell.j),
    });
  }
  spots.sort((a, b) => a.id.localeCompare(b.id));
  writeFileSync('data/spots.json', JSON.stringify(spots) + '\n');

  const by = (k: 'country' | 'sea') => Object.entries(spots.reduce<Record<string, number>>((m, s) => ((m[s[k]] = (m[s[k]] ?? 0) + 1), m), {}));
  console.log(`Wrote ${spots.length} spots (${kept.length} after dedupe, ${noCell} without ocean cell, ${noSea} without sea), ${new Set(spots.map((s) => s.cell)).size} distinct cells`);
  console.log('By country:', by('country').map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('By sea:', by('sea').map(([k, v]) => `${k} ${v}`).join(', '));
}

main().catch((e) => { console.error(e); process.exit(1); });
