// Google Search Console, via un compte de service (secret GitHub GSC_KEY = contenu du fichier JSON).
//   node scripts/gsc.mjs sitemap  → renvoie sitemap-index.xml à Google (après chaque déploiement)
//   node scripts/gsc.mjs report   → état d'indexation de chaque page du sitemap (bilan hebdomadaire)
// Sans GSC_KEY, le script ne fait rien. Aucune dépendance : signature JWT avec node:crypto.
import { createSign } from 'node:crypto';
import { appendFileSync, writeFileSync } from 'node:fs';

const HOST = 'buddandfly.com';
const SITEMAP = `https://${HOST}/sitemap-index.xml`;
const mode = process.argv[2] ?? 'sitemap';
const raw = process.env.GSC_KEY;
if (!raw) { console.log('GSC_KEY absent : étape Search Console ignorée.'); process.exit(0); }
const key = JSON.parse(raw);

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const claim = b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/webmasters', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`Jeton refusé : ${JSON.stringify(j)}`);
  return j.access_token;
}
const auth = { Authorization: `Bearer ${await token()}` };

// Propriété Search Console : « domaine » (sc-domain:) ou « préfixe d'URL », selon ce que le compte de service voit.
const sites = (await (await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers: auth })).json()).siteEntry ?? [];
const site = [`sc-domain:${HOST}`, `https://${HOST}/`, `https://www.${HOST}/`].find((s) => sites.some((e) => e.siteUrl === s));
if (!site) {
  console.error(`Le compte de service ${key.client_email} n'a accès à aucune propriété ${HOST}. Ajoute-le comme Propriétaire dans Search Console (Paramètres › Utilisateurs et autorisations).`);
  process.exit(1);
}
const enc = encodeURIComponent;

if (mode === 'sitemap') {
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${enc(site)}/sitemaps/${enc(SITEMAP)}`, { method: 'PUT', headers: auth });
  console.log(`Search Console (${site}) : sitemap renvoyé, réponse ${r.status}`);
  process.exit(r.ok ? 0 : 1);
}

// Bilan : inspection de chaque URL du sitemap (quota Google : 2 000 par jour et par propriété).
const xml = async (u) => (await fetch(u)).text();
const urls = [];
for (const [, m] of (await xml(SITEMAP)).matchAll(/<loc>([^<]+)<\/loc>/g)) {
  for (const [, u] of (await xml(m)).matchAll(/<loc>([^<]+)<\/loc>/g)) urls.push(u);
}
const rows = [];
for (const u of urls.slice(0, 1900)) {
  const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inspectionUrl: u, siteUrl: site, languageCode: 'fr' }),
  });
  const res = (await r.json()).inspectionResult?.indexStatusResult ?? {};
  rows.push({ url: u, verdict: res.verdict ?? `erreur ${r.status}`, etat: res.coverageState ?? '', vu: res.lastCrawlTime?.slice(0, 10) ?? '' });
  await new Promise((s) => setTimeout(s, 150)); // reste sous 600 requêtes par minute
}
const ok = rows.filter((r) => r.verdict === 'PASS');
const ko = rows.filter((r) => r.verdict !== 'PASS');
const byState = Object.entries(Object.groupBy(ko, (r) => r.etat || r.verdict)).sort((a, b) => b[1].length - a[1].length);
let md = `# Indexation Google de ${HOST}\n\n**${ok.length} pages sur Google**, ${ko.length} pas encore (sur ${rows.length} pages du sitemap).\n\n`;
for (const [state, list] of byState) {
  md += `## ${state} (${list.length})\n\n` + list.map((r) => `- ${r.url}${r.vu ? ` (dernier passage ${r.vu})` : ''}`).join('\n') + '\n\n';
}
md += `À faire : dans Search Console, colle les adresses les plus importantes ci-dessus dans la barre du haut puis « Demander une indexation » (une dizaine par jour).\n`;
writeFileSync('indexation.md', md);
writeFileSync('indexation.csv', 'url;verdict;etat;dernier_passage\n' + rows.map((r) => [r.url, r.verdict, r.etat, r.vu].join(';')).join('\n') + '\n');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(`${ok.length} indexées, ${ko.length} non indexées.`);
