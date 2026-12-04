// Reports internal links in dist/ that point to pages that don't exist. Run after `npm run build`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files: string[] = [];
(function walk(d: string) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.html')) files.push(p);
  }
})('dist');

const broken = new Map<string, Set<string>>();
for (const f of files) {
  for (const m of readFileSync(f, 'utf8').matchAll(/href="(\/[^"#?]*)"/g)) {
    const url = m[1];
    if (!existsSync(join('dist', url, url.endsWith('/') ? 'index.html' : ''))) {
      (broken.get(url) ?? broken.set(url, new Set()).get(url)!).add(f.split('\\').join('/'));
    }
  }
}
for (const [url, from] of broken) console.log(`${url}  <- ${[...from].slice(0, 2).join(', ')}`);
console.log(`${files.length} pages, ${broken.size} broken internal link(s)`);
process.exit(broken.size ? 1 : 0);
