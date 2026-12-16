// Recomprime as imagens .webp acima de 150 KB (sharp). Grava numa pasta de saída; confira lado a lado antes de copiar.
// Uso: node scripts/qa/compress-images.mjs <pasta-de-saida>
// Atenção: grava o buffer como está (toFile recodificaria). Imagens com texto e "ampliar" mantêm a resolução (lista TEXT).
// Pacotes (não são dependências do projeto): npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
import sharp from 'sharp';
import { execSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const root = '/home/felipe-ferraz/Downloads/git/blue-fox/0 - blog/blue-fox-aquarismo/src/assets/images';
const out = process.argv[2];
const files = execSync(`find "${root}" -name "*.webp" -size +150k`).toString().trim().split('\n').sort();
const TEXT = ['aquarium-dimension-diagram', 'aquarium-filter-types-comparison1', 'aquarium-filter-types-comparison2']; // têm texto e "ampliar": mantém a resolução
const TARGET = 150 * 1024;
const psnr = async (aBuf, bBuf, w, h) => {
  const a = await sharp(aBuf).resize(w, h).removeAlpha().raw().toBuffer(); const b = await sharp(bBuf).resize(w, h).removeAlpha().raw().toBuffer();
  let se = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; se += d * d; } const mse = se / a.length; return mse === 0 ? 99 : 10 * Math.log10(255 * 255 / mse);
};
const rows = [];
for (const f of files) {
  const rel = f.replace(root + '/', ''); const name = rel.split('/').pop().replace('.webp', '');
  const isText = TEXT.includes(name); const orig = statSync(f).size;
  const m = await sharp(f).metadata();
  const width = isText ? m.width : Math.min(m.width, 1080); // nunca amplia; fotos grandes caem para a largura padrão de 1080
  const qualities = isText ? [88, 84, 80, 76] : [80, 76, 72, 68, 64];
  let best = null;
  for (const q of qualities) {
    const buf = await sharp(f).resize({ width, withoutEnlargement: true }).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer();
    best = { q, buf };
    if (buf.length <= TARGET) break;
  }
  const mm = await sharp(best.buf).metadata();
  const origBuf = await sharp(f).toBuffer();
  const p = await psnr(origBuf, best.buf, mm.width, mm.height);
  mkdirSync(`${out}/${dirname(rel)}`, { recursive: true });
  writeFileSync(`${out}/${rel}`, best.buf); // grava o buffer como está (toFile recodificaria)
  rows.push({ rel, de: `${m.width}x${m.height}`, para: `${mm.width}x${mm.height}`, q: best.q, antes: Math.round(orig / 1024), depois: Math.round(best.buf.length / 1024), psnr: p.toFixed(1) });
}
console.log('arquivo'.padEnd(52), 'dimensão'.padEnd(22), 'q'.padEnd(4), 'antes→depois (KB)'.padEnd(20), 'PSNR');
for (const r of rows) console.log(r.rel.padEnd(52), `${r.de} → ${r.para}`.padEnd(22), String(r.q).padEnd(4), `${r.antes} → ${r.depois}`.padEnd(20), r.psnr);
const a = rows.reduce((s, r) => s + r.antes, 0), d = rows.reduce((s, r) => s + r.depois, 0);
console.log(`\ntotal: ${a} KB → ${d} KB (${Math.round((1 - d / a) * 100)}% menor); acima de 150 KB depois: ${rows.filter((r) => r.depois > 150).length}`);
