// Veille France Diplomatie : signale les guides dont une source officielle a changé depuis la dernière vérification.
//   node scripts/veille.mjs   → veille.md / veille.csv (+ résumé GitHub)
// Pour chaque guide : rubriques Entrée/séjour, Santé, Sécurité et Dernières minutes. La date « Dernière mise à jour le »
// de la page est comparée à la version vérifiée (notée dans le libellé de la source) ou, à défaut, à la date de vérification.
// Une requête toutes les 2 secondes, robot identifié ; on s'arrête net si le site refuse (403/429) : pas de contournement.
import { readdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const parseFr = (s) => {
  const m = s?.match(/(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/i);
  const i = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  return i < 0 ? null : `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
};
const SECTIONS = { entry: ['Entrée et séjour', 'conseils-aux-voyageurs-entree-sejour'], health: ['Santé', 'conseils-aux-voyageurs-sante'], safety: ['Sécurité', 'conseils-aux-voyageurs-securite'] };
const UA = 'BuddAndFlyVeille/1.0 (+https://buddandfly.com/a-propos/)';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let stopped = null;

async function fdDate(url) {
  if (stopped) return null;
  await wait(2000);
  let r;
  for (let attempt = 0; !r; attempt++) {
    try {
      r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
    } catch (e) {
      // Coupure réseau : une seule nouvelle tentative 30 s plus tard, puis arrêt propre avec rapport partiel.
      if (attempt >= 1) { stopped = `France Diplomatie ne répond plus (${e.cause?.code ?? e.message}) : veille interrompue, rapport partiel.`; return null; }
      await wait(30000);
    }
  }
  if (r.status === 403 || r.status === 429) { stopped = `France Diplomatie a répondu ${r.status} : veille interrompue.`; return null; }
  if (!r.ok) return { error: r.status };
  const html = await r.text();
  return { date: parseFr(html.match(/mise à jour le\s*:?\s*([^<]+)/i)?.[1]) };
}

const rows = [];
const only = process.env.VEILLE_ONLY?.split(',');  // ex. VEILLE_ONLY=japon,maroc pour un test
for (const f of readdirSync('src/content/destinations').filter((x) => x.endsWith('.json')).sort()) {
  if (only && !only.includes(f.slice(0, -5))) continue;
  if (stopped) break;
  const g = JSON.parse(readFileSync(`src/content/destinations/${f}`, 'utf8'));
  if (g.status !== 'valide') continue;
  const fdUrls = ['entry', 'health', 'safety'].map((k) => g[k]?.source?.url).filter((u) => u?.includes('diplomatie.gouv.fr'));
  const slug = fdUrls.map((u) => u.match(/(?:information-par-pays|conseils-par-pays-destination)\/([^/]+)/)?.[1]).find(Boolean);
  if (!slug) continue; // territoires français : sources Service-Public / Pasteur, hors veille
  const checked = ['entry', 'health', 'safety'].map((k) => g[k]?.checkedAt).filter(Boolean).sort()[0] ?? null;
  for (const [k, [label, path]] of Object.entries(SECTIONS)) {
    const b = g[k];
    if (!b?.source?.url?.includes('diplomatie.gouv.fr')) continue;
    const ref = parseFr(b.source.label.match(/mise à jour du ([^)]+)/i)?.[1]) ?? b.checkedAt;
    const res = await fdDate(`https://www.diplomatie.gouv.fr/fr/information-par-pays/${slug}/${path}`);
    if (!res) break;
    rows.push({ guide: f.slice(0, -5), name: g.name, section: label, ref, fd: res.date, error: res.error, changed: !!(res.date && ref && res.date > ref) });
  }
  const alert = await fdDate(`https://www.diplomatie.gouv.fr/fr/information-par-pays/${slug}/dernieres-minutes-et-alertes`);
  if (alert) rows.push({ guide: f.slice(0, -5), name: g.name, section: 'Dernières minutes', ref: checked, fd: alert.date, error: alert.error, changed: !!(alert.date && checked && alert.date > checked) });
}

const changed = rows.filter((r) => r.changed);
const byGuide = Object.entries(Object.groupBy(changed, (r) => r.guide));
const errors = rows.filter((r) => r.error || !r.fd);
let md = `# Veille France Diplomatie\n\n**${byGuide.length} guide${byGuide.length > 1 ? 's' : ''} à mettre à jour** (${changed.length} rubrique${changed.length > 1 ? 's' : ''} modifiée${changed.length > 1 ? 's' : ''} depuis la vérification), sur ${new Set(rows.map((r) => r.guide)).size} guides contrôlés.\n\n`;
if (stopped) md += `> ⚠️ ${stopped}\n\n`;
if (byGuide.length) {
  md += '| Guide | Rubrique | Version vérifiée | Version actuelle |\n|---|---|---|---|\n';
  md += byGuide.flatMap(([, list]) => list.map((r) => `| [${r.name}](https://buddandfly.com/destinations/${r.guide}/) | ${r.section} | ${r.ref} | ${r.fd} |`)).join('\n') + '\n\n';
  md += 'À faire : relire la rubrique sur France Diplomatie, mettre le guide à jour, puis changer la date `checkedAt` et la date notée dans le libellé de la source.\n\n';
}
if (errors.length) md += `<details><summary>${errors.length} page(s) sans date lisible</summary>\n\n${errors.map((r) => `- ${r.name} · ${r.section}${r.error ? ` (erreur ${r.error})` : ''}`).join('\n')}\n</details>\n`;
writeFileSync('veille.md', md);
writeFileSync('veille.csv', 'guide;rubrique;version_verifiee;version_actuelle;a_mettre_a_jour\n' + rows.map((r) => [r.guide, r.section, r.ref ?? '', r.fd ?? `erreur ${r.error ?? ''}`, r.changed ? 'oui' : 'non'].join(';')).join('\n') + '\n');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(md); // aussi dans le journal de l'exécution
console.log(`${byGuide.length} guides à mettre à jour, ${errors.length} pages sans date${stopped ? ` · ${stopped}` : ''}.`);
