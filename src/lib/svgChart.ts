// Build-time SVG charts: no client JS, crisp at any size.

type Series = { values: (number | null)[]; color: string; label: string; dashed?: boolean };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function niceRange(values: number[], pad = 1): [number, number] {
  const lo = Math.floor(Math.min(...values) - pad);
  const hi = Math.ceil(Math.max(...values) + pad);
  return [lo, hi === lo ? lo + 1 : hi];
}

/** Multi-series line chart with x labels (e.g. 7-day forecast every 3 h). */
export function lineChart(opts: {
  series: Series[]; xLabels: { index: number; label: string }[]; unit?: string;
  width?: number; height?: number; title: string;
}): string {
  const { series, xLabels, unit = '°', width = 720, height = 240, title } = opts;
  const m = { t: 16, r: 12, b: 28, l: 34 };
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  if (!all.length) return '';
  const [lo, hi] = niceRange(all);
  const n = Math.max(...series.map((s) => s.values.length));
  const x = (i: number) => m.l + (i / Math.max(n - 1, 1)) * (width - m.l - m.r);
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (height - m.t - m.b);

  const step = Math.max(1, Math.ceil((hi - lo) / 5));
  let grid = '';
  for (let v = lo; v <= hi; v += step) {
    grid += `<line x1="${m.l}" x2="${width - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/>`;
    grid += `<text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}${unit}</text>`;
  }
  for (const { index, label } of xLabels) {
    grid += `<line x1="${x(index)}" x2="${x(index)}" y1="${m.t}" y2="${height - m.b}" class="grid"/>`;
    const nearEnd = x(index) > width - m.r - 50;
    grid += `<text x="${x(index) + (nearEnd ? -4 : 4)}" y="${height - 10}"${nearEnd ? ' text-anchor="end"' : ''} class="axis">${esc(label)}</text>`;
  }

  const paths = series.map((s) => {
    let d = '';
    s.values.forEach((v, i) => {
      if (v == null) return;
      d += `${d ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    });
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round"${s.dashed ? ' stroke-dasharray="5 4"' : ''}/>`;
  }).join('');

  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" class="chart">${grid}${paths}</svg>`;
}

/** Monthly bars (climate), with highlighted current month. */
export function barChart(opts: {
  values: number[]; labels: string[]; colors: string[]; highlight?: number; title: string;
  width?: number; height?: number;
}): string {
  const { values, labels, colors, highlight, title, width = 720, height = 220 } = opts;
  const m = { t: 22, r: 8, b: 26, l: 8 };
  const lo = Math.max(0, Math.floor(Math.min(...values)) - 4);
  const hi = Math.ceil(Math.max(...values)) + 1;
  const bw = (width - m.l - m.r) / values.length;
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (height - m.t - m.b);
  const bars = values.map((v, i) => {
    const bx = m.l + i * bw + bw * 0.12;
    const w = bw * 0.76;
    const cls = i === highlight ? ' class="hl"' : '';
    return `<g${cls}><rect x="${bx}" y="${y(v)}" width="${w}" height="${height - m.b - y(v)}" rx="4" fill="${colors[i]}"/>`
      + `<text x="${bx + w / 2}" y="${y(v) - 6}" text-anchor="middle" class="val">${Math.round(v)}°</text>`
      + `<text x="${bx + w / 2}" y="${height - 8}" text-anchor="middle" class="axis">${esc(labels[i])}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" class="chart">${bars}</svg>`;
}

/** Tide curve: cosine interpolation between successive high/low extremes. */
export function tideChart(opts: {
  tides: { t: number; h: number }[]; // t in hours from start of first day
  hours: number; dayLabels: { t: number; label: string }[]; title: string;
  width?: number; height?: number;
}): string {
  const { tides, hours, dayLabels, title, width = 720, height = 200 } = opts;
  if (tides.length < 2) return '';
  const m = { t: 14, r: 10, b: 26, l: 36 };
  const [lo, hi] = niceRange(tides.map((p) => p.h), 0.3);
  const x = (t: number) => m.l + (t / hours) * (width - m.l - m.r);
  const y = (h: number) => m.t + (1 - (h - lo) / (hi - lo)) * (height - m.t - m.b);
  let d = '';
  for (let i = 0; i < tides.length - 1; i++) {
    const a = tides[i], b = tides[i + 1];
    for (let k = 0; k <= 12; k++) {
      const t = a.t + ((b.t - a.t) * k) / 12;
      if (t < 0 || t > hours) continue;
      const h = a.h + (b.h - a.h) * (1 - Math.cos((Math.PI * k) / 12)) / 2;
      d += `${d ? 'L' : 'M'}${x(t).toFixed(1)},${y(h).toFixed(1)}`;
    }
  }
  let grid = '';
  for (let v = Math.ceil(lo); v <= hi; v++) {
    grid += `<line x1="${m.l}" x2="${width - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v} m</text>`;
  }
  for (const { t, label } of dayLabels) {
    grid += `<line x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${height - m.b}" class="grid"/><text x="${x(t) + 4}" y="${height - 9}" class="axis">${esc(label)}</text>`;
  }
  const area = `${d}L${x(Math.min(hours, tides.at(-1)!.t)).toFixed(1)},${height - m.b}L${x(Math.max(0, tides[0].t)).toFixed(1)},${height - m.b}Z`;
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" class="chart">${grid}<path d="${area}" fill="#29a3c433"/><path d="${d}" fill="none" stroke="#1f7fb0" stroke-width="2.5"/></svg>`;
}


/**
 * Daily sea temperature over the last weeks: area tinted by the temperature scale, seasonal normal dashed,
 * month boundaries, today's value called out, and a native tooltip on every day.
 */
export function seaChart(opts: {
  daily: [string, number][]; normal: (date: string) => number | null; color: (t: number) => string; title: string;
  /** Month names, decimal formatting, short month ("oct.", "Oct") and the word for the normal, in the page's language. */
  months: string[]; dec: (v: number) => string; short: (m: string) => string; normalWord: string;
}): string {
  const { daily, normal, color, title, months: MONTHS, dec, short, normalWord } = opts;
  if (daily.length < 2) return '';
  const W = 960, H = 300, m = { t: 18, r: 64, b: 34, l: 34 };
  const norms = daily.map(([d]) => normal(d));
  const all = [...daily.map(([, v]) => v), ...norms.filter((v): v is number => v != null)];
  const lo = Math.floor(Math.min(...all) - 0.6), hi = Math.ceil(Math.max(...all) + 0.6);
  const n = daily.length;
  const x = (i: number) => m.l + (i / (n - 1)) * (W - m.l - m.r);
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);

  // Vertical gradient: each height takes the colour of the temperature it represents.
  const stops = Array.from({ length: 9 }, (_, k) => {
    const v = hi - ((hi - lo) * k) / 8;
    return `<stop offset="${(k / 8) * 100}%" stop-color="${color(v)}"/>`;
  }).join('');
  const gid = `g${Math.abs([...title].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7))}`;

  let grid = '';
  const step = hi - lo > 8 ? 2 : 1;
  for (let v = lo; v <= hi; v += step) {
    grid += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}°</text>`;
  }
  // First day + every 1st of month
  daily.forEach(([d], i) => {
    const day = Number(d.slice(8, 10)), mo = Number(d.slice(5, 7)) - 1;
    if (i === 0 || day === 1) {
      if (i > 0) grid += `<line x1="${x(i)}" x2="${x(i)}" y1="${m.t}" y2="${H - m.b}" class="grid"/>`;
      if (i < n - 6) grid += `<text x="${x(i) + (i ? 6 : 0)}" y="${H - 12}" class="axis">${i === 0 ? `${day} ${short(MONTHS[mo])}` : MONTHS[mo]}</text>`;
    }
  });
  const [lastD, lastV] = daily[n - 1];
  grid += `<text x="${x(n - 1)}" y="${H - 12}" text-anchor="end" class="axis">${Number(lastD.slice(8, 10))} ${short(MONTHS[Number(lastD.slice(5, 7)) - 1])}</text>`;

  const line = daily.map(([, v], i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = `${line}L${x(n - 1).toFixed(1)},${H - m.b}L${x(0).toFixed(1)},${H - m.b}Z`;
  let normPath = '';
  norms.forEach((v, i) => { if (v != null) normPath += `${normPath ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; });

  const colW = (W - m.l - m.r) / (n - 1);
  const hits = daily.map(([d, v], i) => {
    const nv = norms[i];
    const label = `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}: ${dec(v)} °C${nv != null ? ` (${normalWord} ${dec(nv)} °C)` : ''}`;
    return `<rect class="hit" x="${(x(i) - colW / 2).toFixed(1)}" y="${m.t}" width="${colW.toFixed(1)}" height="${H - m.t - m.b}"><title>${esc(label)}</title></rect>`;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}" class="chart">`
    + `<defs><linearGradient id="${gid}" x1="0" y1="${m.t}" x2="0" y2="${H - m.b}" gradientUnits="userSpaceOnUse">${stops}</linearGradient></defs>`
    + grid
    + `<path d="${area}" fill="url(#${gid})" opacity=".55"/>`
    + (normPath ? `<path d="${normPath}" class="normal"/>` : '')
    + `<path d="${line}" fill="none" stroke="#0b1d2c" stroke-width="2.2" stroke-linejoin="round"/>`
    + `<circle cx="${x(n - 1)}" cy="${y(lastV)}" r="5" fill="#0b1d2c"/>`
    + `<text x="${x(n - 1) + 10}" y="${y(lastV) + 5}" class="axis-strong">${dec(lastV)}°</text>`
    + hits
    + `</svg>`;
}
