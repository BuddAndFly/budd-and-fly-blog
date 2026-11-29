// Génère, pour chaque photo JPEG de public/images, deux versions WebP plus légères
// (400, 800 et 1600 px de large) utilisées par le composant Pic.astro. Lancé avant chaque build.
import sharp from 'sharp';
import { readdir, stat, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = 'public/images';
const WIDTHS = [400, 800, 1600];

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.jpe?g$/i.test(e.name) && !/-print\.jpe?g$/i.test(e.name)) yield p;
  }
}

const isFresh = async (src, out) => {
  try { return (await stat(out)).mtimeMs >= (await stat(src)).mtimeMs; } catch { return false; }
};

let made = 0;
// Largeur réelle de chaque photo (pour un srcset honnête) : .cache/img-widths.json, lu par src/lib/img.ts.
const widths = {};
for await (const src of walk(ROOT)) {
  widths['/' + src.replace(/^public\//, '')] = (await sharp(src).metadata()).width;
  // Version imprimable (JPEG 1000 px) : intégrée telle quelle dans les PDF, bien plus légère qu'un WebP ré-encodé.
  const printOut = src.replace(/\.jpe?g$/i, '-print.jpg');
  if (!(await isFresh(src, printOut))) {
    await sharp(src).resize({ width: 1000, withoutEnlargement: true }).jpeg({ quality: 68, mozjpeg: true }).toFile(printOut);
    made++;
  }
  for (const w of WIDTHS) {
    const out = src.replace(/\.jpe?g$/i, `-${w}.webp`);
    if (await isFresh(src, out)) continue;
    await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toFile(out);
    made++;
  }
}
await mkdir('.cache', { recursive: true });
await writeFile('.cache/img-widths.json', JSON.stringify(widths));
console.log(`images : ${made} fichier(s) générés`);
