import { existsSync, readFileSync } from 'node:fs';

// Largeurs réelles des photos (écrites par scripts/images.mjs) : le srcset n'annonce jamais plus que la source.
let WIDTHS: Record<string, number> = {};
try { WIDTHS = JSON.parse(readFileSync('.cache/img-widths.json', 'utf8')); } catch { /* premier build : largeurs nominales */ }

/** srcset WebP 400/800/1600 px d'une photo JPEG de public/images, s'ils ont été générés (scripts/images.mjs). */
export function webpSet(src: string | undefined | null): string | undefined {
  if (!src || !/\.jpe?g$/i.test(src)) return undefined;
  const base = src.replace(/\.jpe?g$/i, '');
  if (!existsSync(`public${base}-800.webp`) || !existsSync(`public${base}-1600.webp`)) return undefined;
  const real = WIDTHS[src];
  const w = (n: number) => (real ? Math.min(n, real) : n);
  const parts = [];
  if (existsSync(`public${base}-400.webp`)) parts.push(`${base}-400.webp ${w(400)}w`);
  if (!real || real > 400) parts.push(`${base}-800.webp ${w(800)}w`);
  if (!real || real > 800) parts.push(`${base}-1600.webp ${w(1600)}w`);
  return parts.join(', ');
}

/** Version imprimable d'une photo : JPEG 1000 px (scripts/images.mjs) si elle existe. Le JPEG est intégré
 *  tel quel dans le PDF, alors qu'un WebP y serait ré-encodé et beaucoup plus lourd. */
export function smallSrc(src: string | undefined | null): string | undefined {
  if (!src) return undefined;
  const base = src.replace(/\.jpe?g$/i, '');
  return /\.jpe?g$/i.test(src) && existsSync(`public${base}-print.jpg`) ? `${base}-print.jpg` : src;
}
