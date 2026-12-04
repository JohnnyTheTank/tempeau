// NOAA Coral Reef Watch CoralTemp v3.1: daily sea-surface temperature on a 0.05° grid (about 5 km), from the NOAA
// CoastWatch ERDDAP server. Free and open since 2002 (credit "NOAA Coral Reef Watch"); usually one day behind.
/** GET with retries. The server answers HTTP 429 when asked too often: wait longer each time. */
async function get(url: string, timeoutMs = 180_000): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 5) throw e;
      const wait = /429/.test((e as Error).message) ? 30_000 * attempt : 5_000 * attempt;
      console.warn(`  retry ${attempt} in ${wait / 1000}s: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}

export const BASE = 'https://coastwatch.noaa.gov/erddap/griddap/noaacrwsstDaily';
const RES = 0.05;
// Grid centres: latitude -89.975 → 89.975 (ascending), longitude -179.975 → 179.975.
export const latIdx = (lat: number) => Math.round((lat + 89.975) / RES);
export const lonIdx = (lon: number) => Math.round((lon + 179.975) / RES);
export const idxLat = (i: number) => +(-89.975 + i * RES).toFixed(3);
export const idxLon = (j: number) => +(-179.975 + j * RES).toFixed(3);

const enc = (q: string) => q.replace(/\[/g, '%5B').replace(/\]/g, '%5D');

/** Last day available on the server (YYYY-MM-DD). */
export async function lastDay(): Promise<string> {
  const txt = (await get(`${BASE}.csv?time%5B(last)%5D`)).toString('utf8');
  return txt.trim().split('\n').at(-1)!.slice(0, 10);
}

/** A [day][lat][lon] block; value(t, i, j) takes global grid indices and gives NaN on land, ice or outside. */
export type Block = { days: string[]; value: (t: number, i: number, j: number) => number };

/** Daily SST over the index box [i0..i1] × [j0..j1], from day `from` to day `to` (YYYY-MM-DD, inclusive). */
export async function fetchBox(from: string, to: string, i0: number, i1: number, j0: number, j1: number): Promise<Block> {
  const q = `analysed_sst[(${from}T12:00:00Z):1:(${to}T12:00:00Z)][${i0}:1:${i1}][${j0}:1:${j1}]`;
  const buf = await get(`${BASE}.dods?${enc(q)}`);
  // OPeNDAP binary: header, "Data:", then the grid array (two big-endian int32 counts, float64 values), then its maps.
  const marker = buf.indexOf('\nData:\n');
  if (marker < 0) throw new Error(`Bad DODS response: ${buf.subarray(0, 300).toString()}`);
  const header = buf.subarray(0, marker).toString();
  const dims = /analysed_sst\[time = (\d+)\]\[latitude = (\d+)\]\[longitude = (\d+)\]/.exec(header);
  if (!dims) throw new Error(`Unexpected DODS header: ${header.slice(0, 300)}`);
  const [nt, ny, nx] = dims.slice(1).map(Number);
  const n = buf.readUInt32BE(marker + 7);
  if (n !== nt * ny * nx || ny !== i1 - i0 + 1 || nx !== j1 - j0 + 1) throw new Error(`Unexpected size ${n} (${nt}×${ny}×${nx})`);
  const off = marker + 15;
  // The time map follows the array: seconds since 1970, one per day.
  const tOff = off + n * 8 + 8;
  const days = Array.from({ length: nt }, (_, t) => new Date(buf.readDoubleBE(tOff + t * 8) * 1000).toISOString().slice(0, 10));
  return {
    days,
    value(t, i, j) {
      if (i < i0 || i > i1 || j < j0 || j > j1) return NaN;
      const v = buf.readDoubleBE(off + ((t * ny + (i - i0)) * nx + (j - j0)) * 8);
      return v > -5 && v < 40 ? v : NaN;
    },
  };
}
