// Google Search Console, via un compte de service (secret GitHub GSC_KEY = contenu du fichier JSON).
//   node scripts/gsc.mjs sitemap  → renvoie sitemap-index.xml à Google (après chaque déploiement)
//   node scripts/gsc.mjs report   → état d'indexation de chaque page du sitemap (bilan hebdomadaire)
//   node scripts/gsc.mjs perf     → mots-clés Google des 28 derniers jours, « victoires faciles » et, si UMAMI_API_KEY
//                                   est fourni, visites et téléchargements de PDF par page (Umami)
// Sans GSC_KEY, le script ne fait rien. Aucune dépendance : signature JWT avec node:crypto.
import { createSign } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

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

if (mode === 'perf') {
  const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const startDate = day(30), endDate = day(3); // Google publie ses chiffres avec 2 à 3 jours de décalage
  const query = async (dimensions) => {
    const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${enc(site)}/searchAnalytics/query`, {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate, endDate, dimensions, rowLimit: 5000 }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`Search Analytics ${r.status} : ${JSON.stringify(j).slice(0, 300)}`);
    return j.rows ?? [];
  };
  const pages = await query(['page']);
  const pq = await query(['page', 'query']);
  const short = (u) => u.replace(`https://${HOST}`, '') || '/';
  const pct = (x) => `${(x * 100).toFixed(1)} %`;
  const pos = (x) => x.toFixed(1);
  const tot = pages.reduce((a, r) => ({ c: a.c + r.clicks, i: a.i + r.impressions }), { c: 0, i: 0 });

  // Umami (facultatif) : vues et téléchargements de PDF par page.
  const views = new Map(), pdf = new Map();
  let umamiNote = 'Umami non relié (ajouter le secret UMAMI_API_KEY pour voir les visites ici).';
  const ukey = process.env.UMAMI_API_KEY;
  if (ukey) {
    try {
      const id = readFileSync('src/data/site.ts', 'utf8').match(/umami:\s*'([0-9a-f-]{36})'/)?.[1];
      const base = `https://api.umami.is/v1/websites/${id}`;
      const range = `startAt=${Date.parse(startDate)}&endAt=${Date.parse(endDate) + 864e5}`;
      const get = async (p) => { const r = await fetch(`${base}${p}${p.includes('?') ? '&' : '?'}${range}`, { headers: { 'x-umami-api-key': ukey, Accept: 'application/json' } }); return r.ok ? r.json() : null; };
      const val = (v) => (typeof v === 'object' && v ? v.value : v) ?? 0;
      const stats = await get('/stats');
      let rows = (await get('/metrics?type=url&limit=500')) ?? [];
      if (!rows.length) rows = (await get('/metrics?type=path&limit=500')) ?? [];
      for (const r of rows) views.set(r.x, r.y);
      let ev = (await get('/event-data/values?event=PDF&propertyName=guide')) ?? (await get('/event-data/values?eventName=PDF&propertyName=guide')) ?? [];
      for (const r of ev) pdf.set(r.value ?? r.x, r.total ?? r.y ?? 0);
      umamiNote = stats ? `Umami : **${val(stats.visitors)} visiteurs**, ${val(stats.pageviews)} pages vues, ${[...pdf.values()].reduce((a, b) => a + b, 0)} PDF téléchargés sur la période.` : 'Umami : clé refusée ou API indisponible.';
    } catch (e) { umamiNote = `Umami : erreur (${e.message}).`; }
  }

  // Victoires faciles : requêtes où la page est entre la 5e et la 20e place avec de vraies impressions.
  const wins = pq.filter((r) => r.position >= 5 && r.position <= 20 && r.impressions >= 10).sort((a, b) => b.impressions - a.impressions).slice(0, 40);
  // Titres à revoir : beaucoup d'affichages, peu de clics.
  const lowCtr = pages.filter((r) => r.impressions >= 100 && r.ctr < 0.01).sort((a, b) => b.impressions - a.impressions).slice(0, 20);
  const topQ = new Map();
  for (const r of pq) { const q = r.keys[1]; const t = topQ.get(q) ?? { c: 0, i: 0 }; topQ.set(q, { c: t.c + r.clicks, i: t.i + r.impressions }); }

  let md = `# Mots-clés Google de ${HOST} (${startDate} → ${endDate})\n\n`;
  md += `**${tot.c} clics** et ${tot.i} affichages dans Google, sur ${pages.length} pages.\n\n${umamiNote}\n\n`;
  md += `## Victoires faciles (${wins.length})\n\nPages entre la 5e et la 20e place : améliorer le titre, la description ou ajouter un paragraphe qui répond à la recherche peut les faire passer en première page.\n\n| Recherche | Page | Position | Affichages | Clics |\n|---|---|---|---|---|\n`;
  md += wins.map((r) => `| ${r.keys[1]} | ${short(r.keys[0])} | ${pos(r.position)} | ${r.impressions} | ${r.clicks} |`).join('\n') + '\n\n';
  md += `## Titres à revoir (${lowCtr.length})\n\nBeaucoup d'affichages mais moins de 1 % de clics : le titre ou la description donnent peu envie.\n\n| Page | Affichages | Taux de clic | Position |\n|---|---|---|---|\n`;
  md += lowCtr.map((r) => `| ${short(r.keys[0])} | ${r.impressions} | ${pct(r.ctr)} | ${pos(r.position)} |`).join('\n') + '\n\n';
  md += `## Les 30 recherches principales\n\n| Recherche | Clics | Affichages |\n|---|---|---|\n`;
  md += [...topQ].sort((a, b) => b[1].i - a[1].i).slice(0, 30).map(([q, t]) => `| ${q} | ${t.c} | ${t.i} |`).join('\n') + '\n\n';
  md += `## Pages (Google${ukey ? ' + Umami' : ''})\n\n| Page | Clics | Affichages | Position |${ukey ? ' Vues | PDF |' : ''}\n|---|---|---|---|${ukey ? '---|---|' : ''}\n`;
  md += pages.sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 60).map((r) => {
    const p = short(r.keys[0]); const g = p.match(/^\/destinations\/([^/]+)\//)?.[1];
    return `| ${p} | ${r.clicks} | ${r.impressions} | ${pos(r.position)} |${ukey ? ` ${views.get(p) ?? 0} | ${g ? pdf.get(g) ?? 0 : ''} |` : ''}`;
  }).join('\n') + '\n';
  writeFileSync('mots-cles.md', md);
  writeFileSync('mots-cles.csv', 'page;recherche;clics;affichages;ctr;position\n' + pq.map((r) => [short(r.keys[0]), r.keys[1].replace(/;/g, ','), r.clicks, r.impressions, r.ctr.toFixed(4), pos(r.position)].join(';')).join('\n') + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(md); // aussi dans le journal de l'exécution
  console.log(`${tot.c} clics, ${tot.i} affichages, ${wins.length} victoires faciles.`);
  process.exit(0);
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
console.log(md); // aussi dans le journal de l'exécution
console.log(`${ok.length} indexées, ${ko.length} non indexées.`);
