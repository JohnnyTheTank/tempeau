import type { APIRoute } from 'astro';
import { spotsOf, monthNormal } from '../lib/data';

// Monthly normals of every spot, in the order of /{lang}/points.json (the same in every language).
// Month pages with a big map read their figures here instead of carrying them in the HTML.
export const GET: APIRoute = () => {
  const normals = spotsOf('fr').map((s) => Array.from({ length: 12 }, (_, m) => monthNormal(s, m)));
  return new Response(JSON.stringify(normals), { headers: { 'Content-Type': 'application/json' } });
};
