// French département of each French spot, from the official geo.api.gouv.fr (Etalab, open licence).
// 1. The commune that contains the spot's coordinates.
// 2. Fallback (coordinates on the water): communes with the same name, the closest one wins.
// Writes data/departments.json: { [spotId]: { code, name } }.
// Usage: npx tsx scripts/build-departments.ts
import fs from 'node:fs';

type Spot = { id: string; name: string; country: string; lat: number; lon: number };
type Dept = { code: string; name: string };
const OUT = 'data/departments.json';
const spots: Spot[] = JSON.parse(fs.readFileSync('data/spots.json', 'utf8')).filter((s: Spot) => s.country === 'France');
const out: Record<string, Dept> = {};

async function get(url: string): Promise<any[]> {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await new Promise((res) => setTimeout(res, 1000 * (i + 1)));
  }
  return [];
}

async function find(s: Spot): Promise<Dept | null> {
  const at = await get(`https://geo.api.gouv.fr/communes?lat=${s.lat}&lon=${s.lon}&fields=departement`);
  if (at[0]?.departement) return { code: at[0].departement.code, name: at[0].departement.nom };
  const named = await get(`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(s.name)}&fields=departement,centre&limit=20`);
  const d2 = (c: any) => (c.centre.coordinates[1] - s.lat) ** 2 + (c.centre.coordinates[0] - s.lon) ** 2;
  const best = named.filter((c) => c.centre && c.departement).sort((a, b) => d2(a) - d2(b))[0];
  return best && d2(best) < 0.1 ? { code: best.departement.code, name: best.departement.nom } : null;
}

const todo = [...spots];
async function worker() {
  for (let s = todo.shift(); s; s = todo.shift()) {
    const d = await find(s);
    if (d) out[s.id] = d;
    else console.warn('no département for', s.id);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))));
const count: Record<string, number> = {};
for (const d of Object.values(out)) count[d.name] = (count[d.name] ?? 0) + 1;
console.log(count);
console.log(`${Object.keys(out).length} / ${spots.length} spots`);
