// Génère un vrai fichier PDF par guide (2 à 4 pages A4, programme de 10 jours) dans dist/pdf/<pays>.pdf,
// à partir de la page imprimable. Lancé après `astro build`.
// Cache : .cache/pdf/ (un PDF n'est régénéré que si le guide ou le gabarit a changé).
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, mkdir, copyFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';

const DIST = 'dist';
const CACHE = '.cache/pdf';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// Petit serveur statique sur dist/.
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try {
    const body = await readFile(join(DIST, p));
    res.writeHead(200, { 'Content-Type': TYPES[extname(p)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;

const shared = createHash('sha1');
for (const f of ['src/pages/destinations/[slug]/imprimer.astro', 'src/lib/program.ts', 'src/styles/global.css', 'scripts/pdf.mjs']) shared.update(await readFile(f));
const sharedHash = shared.digest('hex');

await mkdir(CACHE, { recursive: true });
await mkdir(join(DIST, 'pdf'), { recursive: true });
const slugs = (await readdir('src/content/destinations')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
  .filter((s) => existsSync(join(DIST, 'destinations', s, 'imprimer', 'index.html')));
const limit = Number(process.env.PDF_LIMIT || 0);
const todo = [];
for (const s of limit ? slugs.slice(0, limit) : slugs) {
  const h = createHash('sha1').update(sharedHash).update(await readFile(`src/content/destinations/${s}.json`)).digest('hex');
  const cached = join(CACHE, `${s}.${h.slice(0, 12)}.pdf`);
  if (existsSync(cached)) await copyFile(cached, join(DIST, 'pdf', `${s}.pdf`));
  else todo.push({ s, cached });
}

let made = 0;
if (todo.length) {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext();
  const worker = async () => {
    for (let job = todo.shift(); job; job = todo.shift()) {
      const page = await ctx.newPage();
      try {
        await page.goto(`${base}/destinations/${job.s}/imprimer/?duree=10`, { waitUntil: 'networkidle', timeout: 60000 });
        const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
        const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
        if (pages > 4) console.warn(`PDF ${job.s} : ${pages} pages (4 maximum attendu)`);
        await writeFile(job.cached, pdf);
        await copyFile(job.cached, join(DIST, 'pdf', `${job.s}.pdf`));
        made++;
      } catch (e) {
        console.error(`PDF ${job.s} : échec (${e.message})`);
      } finally { await page.close(); }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await browser.close();
}
server.close();
let total = 0;
for (const f of await readdir(join(DIST, 'pdf'))) total += (await stat(join(DIST, 'pdf', f))).size;
console.log(`PDF : ${made} générés, ${(await readdir(join(DIST, 'pdf'))).length} au total (${(total / 1e6).toFixed(1)} Mo)`);
