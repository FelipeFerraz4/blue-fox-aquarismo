// Gera a versão de 720 px de cada .webp de conteúdo (celular e cartões), em assets/images/720/<pasta>/<arquivo>.
// Uso, ao adicionar ou trocar uma imagem: node scripts/image-variants.mjs [--force]
// Pacote (não é dependência do projeto): npm i --no-save sharp
// O pipe `imageSrcset` conta com estes arquivos; `image-srcset.pipe.spec.ts` falha se faltar algum.
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire(process.env.SHARP_FROM ?? import.meta.url)('sharp');
const ROOT = new URL('../src/assets/images/', import.meta.url).pathname.replaceAll('%20', ' ');
const force = process.argv.includes('--force');
let n = 0, before = 0, after = 0;
for (const dir of ['aquariums', 'equipment', 'fish', 'plants']) {
  if (!existsSync(ROOT + dir)) continue; // pasta ainda sem imagens (ex.: plants)
  mkdirSync(`${ROOT}720/${dir}`, { recursive: true });
  for (const f of readdirSync(ROOT + dir).filter((x) => x.endsWith('.webp'))) {
    const src = `${ROOT}${dir}/${f}`, out = `${ROOT}720/${dir}/${f}`;
    if (existsSync(out) && !force && statSync(out).mtimeMs >= statSync(src).mtimeMs) continue;
    await sharp(src).resize({ width: 720, withoutEnlargement: true }).webp({ quality: 76, effort: 6 }).toFile(out);
    n++; before += statSync(src).size; after += statSync(out).size;
  }
}
console.log(`${n} versões de 720 px: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
