import type { APIRoute } from 'astro';
import { getArticles, getDestinations } from '@/lib/content';
import { guideMarkdown } from '@/lib/markdown';
import { SITE } from '@/data/site';

// Tout le contenu du site en texte, pour les assistants IA (convention llms-full.txt) : guides puis articles.
export const GET: APIRoute = async () => {
  const dests = (await getDestinations()).sort((a, b) => a.data.name.localeCompare(b.data.name, 'fr'));
  const posts = (await getArticles()).sort((a, b) => a.data.title.localeCompare(b.data.title, 'fr'));
  const parts = [
    `# ${SITE.name} : contenu complet`,
    '',
    `> ${SITE.description} Résumé et liste des pages : ${SITE.url}/llms.txt`,
    '',
    ...dests.map(guideMarkdown),
    ...posts.map((a) => [`# ${a.data.title}`, '', `Source : ${SITE.url}/blog/${a.id}/ · mis à jour le ${a.data.updatedAt ?? a.data.publishedAt}`, '', a.data.description, '', (a.body ?? '').trim(), ''].join('\n')),
  ];
  return new Response(parts.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
