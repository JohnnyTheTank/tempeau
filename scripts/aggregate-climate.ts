// Builds data/climate.json: monthly sea-surface temperature normals (average, coldest and warmest monthly mean)
// over the last 10 complete years, for every ocean cell used by a spot.
// Source: NOAA OISST v2.1 monthly means (0.25°, public domain). Run once a year: npx tsx scripts/aggregate-climate.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { fetchBlock, timeAxis } from './lib/oisst.ts';

const YEARS = 10;
const CHUNK = 24; // months per request

const spots: { cell: string }[] = JSON.parse(readFileSync('data/spots.json', 'utf8'));
const cells = [...new Set(spots.map((s) => s.cell))].map((k) => ({ k, i: +k.split('_')[0], j: +k.split('_')[1] }));

async function main() {
  const file = 'sst.mon.mean.nc';
  const axis = await timeAxis(file);
  let end = axis.length - 1;
  while (axis[end].slice(5, 7) !== '12') end--;
  const start = end - YEARS * 12 + 1;
  const period = `${axis[start].slice(0, 4)}-${axis[end].slice(0, 4)}`;
  console.log(`Period ${period}, ${cells.length} cells`);

  const values = new Map(cells.map((c) => [c.k, Array.from({ length: 12 }, () => [] as number[])]));
  for (let t0 = start; t0 <= end; t0 += CHUNK) {
    const t1 = Math.min(t0 + CHUNK - 1, end);
    const block = await fetchBlock(file, t0, t1);
    for (let t = 0; t < block.nt; t++) {
      const m = Number(axis[t0 + t].slice(5, 7)) - 1;
      for (const c of cells) {
        const v = block.get(t, c.i, c.j);
        if (!Number.isNaN(v)) values.get(c.k)![m].push(v);
      }
    }
    console.log(`  ${axis[t0]} → ${axis[t1]}`);
  }

  const r1 = (v: number) => Math.round(v * 10) / 10;
  const out: Record<string, { months: number[]; min: number[]; max: number[] }> = {};
  for (const [k, byMonth] of values) {
    if (byMonth.some((v) => !v.length)) continue;
    out[k] = {
      months: byMonth.map((v) => r1(v.reduce((a, b) => a + b, 0) / v.length)),
      min: byMonth.map((v) => r1(Math.min(...v))),
      max: byMonth.map((v) => r1(Math.max(...v))),
    };
  }
  writeFileSync('data/climate.json', JSON.stringify({ period, source: 'NOAA OISST v2.1', cells: out }) + '\n');
  console.log(`Wrote normals for ${Object.keys(out).length}/${cells.length} cells`);
}

main().catch((e) => { console.error(e); process.exit(1); });
