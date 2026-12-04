// Assigns each spot its Coral Reef Watch pixel (0.05°, about 5 km): the nearest sea pixel with a value, within 25 km.
// Run once, and again after adding spots. Writes data/crw-cells.json: { spotId: "i_j" }.
// Usage: npx tsx scripts/crw-cells.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { fetchBox, lastDay, latIdx, lonIdx, idxLat, idxLon } from './lib/crw.ts';

const OUT = 'data/crw-cells.json';
const SEARCH = 5; // pixels around the spot (5 × 0.05° ≈ 25 km north-south)
const TILE = 40; // pixels per tile side (2°)

const spots: { id: string; lat: number; lon: number }[] = JSON.parse(readFileSync('data/spots.json', 'utf8'));
const tiles = new Map<string, typeof spots>();
for (const s of spots) {
  const k = `${Math.floor(latIdx(s.lat) / TILE)}_${Math.floor(lonIdx(s.lon) / TILE)}`;
  tiles.set(k, [...(tiles.get(k) ?? []), s]);
}

async function main() {
  const day = await lastDay();
  console.log(`${spots.length} spots in ${tiles.size} tiles, day ${day}`);
  const out: Record<string, string> = {};
  let far = 0, n = 0;
  for (const list of tiles.values()) {
    const is = list.map((s) => latIdx(s.lat)), js = list.map((s) => lonIdx(s.lon));
    const i0 = Math.min(...is) - SEARCH, i1 = Math.max(...is) + SEARCH;
    const j0 = Math.min(...js) - SEARCH, j1 = Math.max(...js) + SEARCH;
    const b = await fetchBox(day, day, i0, i1, j0, j1);
    for (const s of list) {
      const si = latIdx(s.lat), sj = lonIdx(s.lon);
      const kx = Math.cos((s.lat * Math.PI) / 180); // a pixel is narrower east-west than north-south
      let best: [number, number, number] | null = null;
      for (let i = si - SEARCH; i <= si + SEARCH; i++) for (let j = sj - SEARCH; j <= sj + SEARCH; j++) {
        if (Number.isNaN(b.value(0, i, j))) continue;
        const d = Math.hypot(idxLat(i) - s.lat, (idxLon(j) - s.lon) * kx);
        if (!best || d < best[0]) best = [d, i, j];
      }
      if (best) out[s.id] = `${best[1]}_${best[2]}`;
      else far++;
    }
    if (++n % 25 === 0) console.log(`  ${n}/${tiles.size} tiles`);
  }
  writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log(`Wrote ${Object.keys(out).length} spots → ${new Set(Object.values(out)).size} pixels; ${far} without a sea pixel within 25 km`);
}

main().catch((e) => { console.error(e); process.exit(1); });
