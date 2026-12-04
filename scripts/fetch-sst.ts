// Daily sea-surface temperature from NOAA Coral Reef Watch CoralTemp (satellites, 0.05° ≈ 5 km, free and open,
// usually one day behind), read from NOAA CoastWatch ERDDAP. Each spot uses its pixel from data/crw-cells.json
// (scripts/crw-cells.ts). Stored per pixel in data/sst.json:
//   daily:  the last KEEP_DAILY days
//   months: average / min / max of daily values for each complete month of the last HISTORY_MONTHS months
// The monthly normals (data/climate.json) come from NOAA OISST, which has the long series. When a pixel is new, its past
// months are seeded from the OISST cell of the same spot (if the old store has it); later months come from CoralTemp.
// Requests go one at a time, by zones: the server answers HTTP 429 to bursts.
// Usage: npx tsx scripts/fetch-sst.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchBox, lastDay } from './lib/crw.ts';

const HISTORY_MONTHS = 25;
const KEEP_DAILY = 70;
const REFETCH_DAYS = 3; // the last days are sometimes reprocessed
const ZONE = 40; // pixels per zone side (2°) when a pixel needs its whole daily window
const ZONE_UPDATE = 160; // 8° when only the last days are needed
const PAUSE_MS = 400;
const OUT = 'data/sst.json';

type CellSst = { daily: [string, number][]; months: Record<string, [number, number, number]> };
type Store = { updated: string; cells: Record<string, CellSst> };

const spots: { id: string; cell: string }[] = JSON.parse(readFileSync('data/spots.json', 'utf8'));
const assigned: Record<string, string> = JSON.parse(readFileSync('data/crw-cells.json', 'utf8'));
const cells = [...new Set(Object.values(assigned))].map((k) => ({ k, i: +k.split('_')[0], j: +k.split('_')[1] }));
// OISST cell of a pixel (through any spot using it), to seed the past months of new pixels.
const oisstOf = new Map(spots.filter((s) => assigned[s.id]).map((s) => [assigned[s.id], s.cell]));
const r1 = (v: number) => Math.round(v * 10) / 10;
const isoDaysAgo = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86400_000).toISOString().slice(0, 10);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const prev: Store | null = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  const latest = await lastDay();
  const known = (k: string) => prev?.cells[k]?.daily.at(-1)?.[0];
  const lastKnown = cells.map((c) => known(c.k)).filter(Boolean).sort()[0];
  const missing = cells.filter((c) => !known(c.k));
  if (!missing.length && lastKnown && lastKnown >= latest) {
    console.log(`Nothing new on the server (last day ${latest}), data/sst.json unchanged`);
    return;
  }

  // New pixels need the whole daily window: small zones. Known pixels only need a few days: big zones, fewer requests.
  const zones = new Map<string, typeof cells>();
  for (const c of cells) {
    const z = known(c.k) ? ZONE_UPDATE : ZONE;
    const key = `${z}:${Math.floor(c.i / z)}_${Math.floor(c.j / z)}`;
    zones.set(key, [...(zones.get(key) ?? []), c]);
  }
  console.log(`${cells.length} pixels (${missing.length} new) in ${zones.size} zones, up to ${latest}`);
  const fresh = new Map(cells.map((c) => [c.k, new Map<string, number>()]));
  let n = 0, failed = 0;
  for (const list of zones.values()) {
    // A zone with a new pixel gets the whole daily window; otherwise only the days after its oldest last value.
    const last = list.map((c) => known(c.k)).sort()[0];
    const from = last ? addDays(last, -REFETCH_DAYS) : addDays(latest, -(KEEP_DAILY - 1));
    if (last && last >= latest) continue;
    const is = list.map((c) => c.i), js = list.map((c) => c.j);
    let b;
    try {
      b = await fetchBox(from, latest, Math.min(...is), Math.max(...is), Math.min(...js), Math.max(...js));
    } catch (e) {
      // Keep going: the zone keeps its old values and is fetched again on the next run.
      console.warn(`  zone skipped (${(e as Error).message})`);
      failed++;
      continue;
    }
    for (const c of list) b.days.forEach((d, t) => {
      const v = b.value(t, c.i, c.j);
      if (!Number.isNaN(v)) fresh.get(c.k)!.set(d, r1(v));
    });
    if (++n % 25 === 0) console.log(`  ${n}/${zones.size} zones`);
    await sleep(PAUSE_MS);
  }

  const minMonth = isoDaysAgo(HISTORY_MONTHS * 31).slice(0, 7);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const out: Store = { updated: new Date().toISOString(), cells: {} };
  for (const c of cells) {
    const old = prev?.cells[c.k];
    const seed = old ? undefined : prev?.cells[oisstOf.get(c.k) ?? '']?.months;
    const daily = new Map(old?.daily ?? []);
    for (const [d, v] of fresh.get(c.k)!) daily.set(d, v);
    const sorted = [...daily.entries()].sort(([a], [b]) => a.localeCompare(b));

    // Recompute stats for every complete month we hold enough daily values for; keep older stored months.
    const months: CellSst['months'] = { ...(old?.months ?? seed ?? {}) };
    const byMonth = new Map<string, number[]>();
    for (const [d, v] of sorted) byMonth.set(d.slice(0, 7), [...(byMonth.get(d.slice(0, 7)) ?? []), v]);
    for (const [m, v] of byMonth) {
      if (m >= currentMonth || v.length < 25) continue;
      months[m] = [r1(v.reduce((a, b) => a + b, 0) / v.length), Math.min(...v), Math.max(...v)];
    }
    for (const m of Object.keys(months)) if (m < minMonth) delete months[m];

    if (sorted.length) out.cells[c.k] = { daily: sorted.slice(-KEEP_DAILY), months };
  }
  if (failed) console.warn(`${failed} zones skipped, retried next run`);
  if (failed === zones.size) throw new Error('Every zone failed');
  // Leave the file untouched when nothing changed, so CI can skip the rebuild and deploy.
  if (prev && JSON.stringify(prev.cells) === JSON.stringify(out.cells)) {
    console.log('No new data, data/sst.json unchanged');
    return;
  }
  writeFileSync(OUT, JSON.stringify(out) + '\n');
  const sample = Object.values(out.cells)[0];
  console.log(`Wrote ${Object.keys(out.cells).length} pixels; last day ${sample?.daily.at(-1)?.[0]}, ${Object.keys(sample?.months ?? {}).length} months`);
}

main().catch((e) => { console.error(e); process.exit(1); });
