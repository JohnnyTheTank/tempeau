// Helpers for NOAA OISST v2.1 (0.25°, public domain) via NOAA PSL OPeNDAP.
export const BASE = 'https://psl.noaa.gov/thredds/dodsC/Datasets/noaa.oisst.v2.highres';
export const NLAT = 720;
export const NLON = 1440;

export const latIdx = (lat: number) => Math.round((lat + 89.875) / 0.25);
export const lonIdx = (lon: number) => Math.round((((lon % 360) + 360) % 360 - 0.125) / 0.25);
export const idxLat = (i: number) => -89.875 + i * 0.25;
export const idxLon = (j: number) => { const l = 0.125 + j * 0.25; return l > 180 ? l - 360 : l; };
export const cellKey = (i: number, j: number) => `${i}_${j}`;

/** Europe bounding box, as grid index ranges (longitudes split at the 0° meridian). */
export const EUROPE = {
  lat: [latIdx(27), latIdx(72)] as [number, number],
  lon: [[lonIdx(-32), NLON - 1], [0, lonIdx(45)]] as [number, number][],
};

export async function get(url: string, timeoutMs = 180_000): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 4) throw e;
      console.warn(`  retry ${attempt}: ${(e as Error).message}`);
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
}

const enc = (q: string) => q.replace(/\[/g, '%5B').replace(/\]/g, '%5D');

/** Dates of a dataset's time axis (time = days since 1800-01-01). */
export async function timeAxis(file: string): Promise<string[]> {
  const txt = (await get(`${BASE}/${file}.ascii?time`)).toString('utf8');
  const epoch = Date.UTC(1800, 0, 1);
  return txt.trim().split('\n').at(-1)!.split(',')
    .map((d) => new Date(epoch + Number(d) * 86400_000).toISOString().slice(0, 10));
}

// First array of a DODS response: XDR, two big-endian int32 counts then float32 values.
function parseDods(buf: Buffer): Float32Array {
  const marker = buf.indexOf('\nData:\n');
  if (marker < 0) throw new Error(`Bad DODS response: ${buf.subarray(0, 200).toString()}`);
  const n = buf.readUInt32BE(marker + 7);
  const off = marker + 15;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = buf.readFloatBE(off + i * 4);
  return out;
}

/** A [time][lat][lon] block of SST over the Europe box; get(t, i, j) uses global grid indices, NaN on land. */
export type Block = { nt: number; get: (t: number, i: number, j: number) => number };

export async function fetchBlock(file: string, t0: number, t1: number): Promise<Block> {
  const [lat0, lat1] = EUROPE.lat;
  const ny = lat1 - lat0 + 1, nt = t1 - t0 + 1;
  const parts: { x0: number; x1: number; data: Float32Array }[] = [];
  for (const [x0, x1] of EUROPE.lon) {
    const q = `sst[${t0}:1:${t1}][${lat0}:1:${lat1}][${x0}:1:${x1}]`;
    const data = parseDods(await get(`${BASE}/${file}.dods?${enc(q)}`));
    if (data.length !== nt * ny * (x1 - x0 + 1)) throw new Error(`Unexpected size ${data.length}`);
    parts.push({ x0, x1, data });
  }
  return {
    nt,
    get(t, i, j) {
      const p = parts.find((q) => j >= q.x0 && j <= q.x1);
      if (!p || i < lat0 || i > lat1) return NaN;
      const v = p.data[t * ny * (p.x1 - p.x0 + 1) + (i - lat0) * (p.x1 - p.x0 + 1) + (j - p.x0)];
      return v > -5 && v < 40 ? v : NaN;
    },
  };
}
