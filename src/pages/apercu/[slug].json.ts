import type { APIRoute } from 'astro';

// Le guide « cockpit » en JSON pour l'application Budd&Fly : /apercu/<slug>.json
const files = import.meta.glob('/src/data/apercu/*.json', { eager: true }) as Record<string, { default: unknown }>;

export function getStaticPaths() {
  return Object.keys(files).map((k) => ({ params: { slug: k.split('/').pop()!.replace('.json', '') } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(files[`/src/data/apercu/${params.slug}.json`]!.default), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
