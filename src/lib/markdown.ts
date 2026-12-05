/**
 * Version texte (Markdown) d'un guide, pour les assistants IA : /destinations/<pays>.md et /llms-full.txt.
 * Même contenu que la page, sans mise en page, avec les sources et les dates de vérification.
 */
import { SITE, MONTHS, RATING_LABEL } from '@/data/site';
import { frDate, profileLabel, type Destination } from '@/lib/content';

const chk = (s: string | null | undefined) => (s ? `vérifié le ${frDate(s)}` : 'à vérifier');

export function guideMarkdown(d: Destination): string {
  const g = d.data;
  const url = `${SITE.url}/destinations/${d.id}/`;
  const L: string[] = [];
  L.push(`# Guide de voyage ${g.name}`, '');
  L.push(`Source : ${url} · Guide gratuit Budd&Fly, mis à jour le ${frDate(g.updatedAt)} · PDF : ${SITE.url}/pdf/${d.id}.pdf`, '');
  L.push(g.summary, '');
  if (g.advisory) L.push(`> Avis de France Diplomatie : ${g.advisory.text}`, '');

  L.push('## L\'essentiel', '');
  L.push(`- Meilleure période : ${g.essentials.bestPeriod}`);
  if (g.budget) L.push(`- Budget par jour et par personne : ${g.budget.totalSolo} seul, ${g.budget.totalDuo} à deux (${g.budget.checkedAt ? `prix relevés le ${frDate(g.budget.checkedAt)}` : 'estimation'})`);
  L.push(`- Langue : ${g.essentials.languages}`, `- Monnaie : ${g.essentials.currency}`);
  if (g.essentials.timeDiff) L.push(`- Décalage avec Paris : ${g.essentials.timeDiff}`);
  if (g.essentials.plugs) L.push(`- Prises : ${g.essentials.plugs}`);
  if (g.essentials.emergency) L.push(`- Urgences : ${g.essentials.emergency}`);
  L.push('');

  for (const [title, b] of [['Entrée et formalités', g.entry], ['Santé', g.health], ['Sécurité', g.safety]] as const) {
    if (!b) continue;
    L.push(`## ${title}`, '', b.text, '', ...b.points.map((p) => `- ${p}`), '', `Source : [${b.source.label}](${b.source.url}), ${chk(b.checkedAt)}.`, '');
  }

  L.push(`## Quand partir ${g.prep}`, '');
  g.months.forEach((m, i) => L.push(`- ${MONTHS[i]!.name} : ${RATING_LABEL[m.rating]}. ${m.note}`));
  L.push('');

  L.push('## Les étapes', '');
  for (const c of g.cities) {
    L.push(`### ${c.name}`, '', `Durée conseillée : ${c.nights}. Idéal pour : ${c.for.map(profileLabel).join(', ')}. Page : ${url}${c.slug}/`, '', c.summary, '');
    L.push('À voir :', ...c.see.map((s) => `- ${s.name} : ${s.note}`));
    if (c.hidden.length) L.push('', 'Moins connu :', ...c.hidden.map((s) => `- ${s.name} : ${s.note}`));
    L.push('', `Où dormir : ${c.sleep}`, `Où manger : ${c.eat}`, `Se déplacer : ${c.getAround}`);
    if (c.tip) L.push(`Conseil : ${c.tip}`);
    L.push('');
  }

  if (g.itineraries.length) {
    L.push('## Itinéraires', '');
    for (const it of g.itineraries) {
      L.push(`### ${it.days} jours : ${it.title}`, '', ...it.steps.map((s) => `- ${s.days} · ${s.place} : ${s.note}`), '');
    }
  }

  L.push('## Se déplacer', '', ...g.transport.map((t) => `- ${t.title} : ${t.text}`), '');
  if (g.budget) {
    L.push('## Budget', '', `| Par jour et par personne | Seul | À deux |`, `|---|---|---|`, ...g.budget.rows.map((r) => `| ${r.label} | ${r.solo} | ${r.duo} |`), `| Total | ${g.budget.totalSolo} | ${g.budget.totalDuo} |`, '', g.budget.note, '');
  }
  if (g.freeTip) L.push(`## Le bon plan gratuit : ${g.freeTip.title}`, '', g.freeTip.text, '');
  if (g.culture.length) L.push('## Savoir-vivre', '', ...g.culture.map((c) => `- ${c}`), '');
  if (g.phrases.length) L.push('## Mots utiles', '', ...g.phrases.map((p) => `- ${p.fr} : ${p.local}${p.say ? ` (${p.say})` : ''}`), '');
  if (g.checklist.length) L.push('## Check-list', '', ...g.checklist.map((c) => `- ${c}`), '');
  if (g.faq.length) L.push('## Questions fréquentes', '', ...g.faq.flatMap((f) => [`**${f.q}**`, f.a, '']));
  L.push('---', `Informations vérifiées aux dates indiquées. Les conditions d'entrée et de sécurité peuvent changer : vérifier France Diplomatie avant de partir. © Budd&Fly, ${SITE.url}`, '');
  return L.join('\n');
}
