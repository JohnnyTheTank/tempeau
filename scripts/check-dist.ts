// Gate before deploy: the site must never go live without water temperatures.
// The build drops measurements older than MAX_SST_AGE_DAYS (src/lib/data.ts); if NOAA has been down for a few days,
// every place comes out empty. Then this check fails, nothing is deployed, and Cloudflare keeps serving the last good build.
import { readFileSync } from 'node:fs';

const MIN_SHARE = 0.9; // a few cells can be missing (ice, coast masked by the satellite grid); not more
let failed = false;
for (const lang of ['fr', 'en', 'de', 'it']) {
  const points: { w: number | null }[] = JSON.parse(readFileSync(`dist/${lang}/points.json`, 'utf8'));
  const withData = points.filter((p) => p.w != null).length;
  const share = withData / points.length;
  console.log(`${lang}: ${withData}/${points.length} places with a water temperature (${(share * 100).toFixed(1)} %)`);
  if (!(share >= MIN_SHARE)) failed = true;
}
if (failed) {
  console.error(`Fewer than ${MIN_SHARE * 100} % of places have a temperature: not deploying.`);
  process.exit(1);
}
