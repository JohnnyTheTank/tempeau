// Color scale for water temperature (°C): deep navy → steel → aqua → sea-foam → sand → apricot → coral → crimson.
const STOPS: [number, string][] = [
  [6, '#1b2f5e'], [10, '#2b5694'], [13, '#3a82b0'], [16, '#4fa9b3'], [18, '#7cc2a6'],
  [20, '#c3d18f'], [22, '#ead27f'], [24, '#f1ac63'], [26, '#e57a4d'], [28, '#c94c43'], [30, '#8e2c3e'],
];

function hex(c: string) { return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); }

function rgb(t: number): number[] {
  if (t <= STOPS[0][0]) return hex(STOPS[0][1]);
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    if (t <= t1) {
      const [t0, c0] = STOPS[i - 1];
      const k = (t - t0) / (t1 - t0);
      const a = hex(c0), b = hex(c1);
      return a.map((v, j) => Math.round(v + (b[j] - v) * k));
    }
  }
  return hex(STOPS.at(-1)![1]);
}

export function tempColor(t: number | null | undefined): string {
  if (t == null || Number.isNaN(t)) return '#b9b3a6';
  return `rgb(${rgb(t).join(',')})`;
}

/** Readable text color (ink or white) on top of tempColor(t). */
export function tempInk(t: number | null | undefined): string {
  if (t == null || Number.isNaN(t)) return '#0b1d2c';
  // WCAG relative luminance; pick whichever of ink or white contrasts more with the cell.
  const [r, g, b] = rgb(t).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Pure black, not the site ink: around 27–28° the coral cells sit where neither #0b1d2c nor white reaches 4.5:1.
  return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#000000' : '#ffffff';
}

/** Arrow rotation for a direction in degrees (where the wind comes FROM → points where it goes). */
export const arrowRotation = (fromDeg: number) => (fromDeg + 180) % 360;

/** Link to the text of a Creative Commons licence ("CC BY-SA 4.0" → creativecommons.org/…/deed.fr), in the reader's language. */
export function licenseUrl(license: string, lang = 'fr'): string | null {
  const m = /^CC (BY(?:-SA)?) ([0-9.]+)/i.exec(license);
  if (m) return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/deed.${lang}`;
  if (/^CC0/i.test(license)) return `https://creativecommons.org/publicdomain/zero/1.0/deed.${lang}`;
  return null;
}
