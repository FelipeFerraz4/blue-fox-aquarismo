// Confere o HTML pré-renderizado depois do build: cada artigo precisa sair com título e cabeçalho, e a home com os
// destaques. Se a blog-api não respondeu durante o build, as páginas saem vazias (sem título, descrição nem imagem
// de compartilhamento) e ficariam assim até o próximo deploy. Aqui o build falha e o site anterior continua no ar.
// Uso: node scripts/check-prerender.mjs [pasta-do-browser]   (roda no Dockerfile, ou seja, no deploy; o CI descarta o HTML e não o executa)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? new URL('../dist/aquarismo-app/browser', import.meta.url).pathname.replaceAll('%20', ' ');
const GENERIC_TITLE = 'Blue Fox Aquarismo';
const text = (html) => html.replace(/<[^>]+>/g, '').trim();
const problems = [];

function check(file, { needsFeatured = false } = {}) {
  const html = readFileSync(file, 'utf8');
  const title = text(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  const h1 = text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
  const page = file.slice(root.length) || '/';
  if (needsFeatured) {
    if (!/class="[^"]*\bfeatured-main\b/.test(html)) problems.push(`${page}: sem os destaques da home`);
  } else if (!h1 || title === GENERIC_TITLE) {
    problems.push(`${page}: título "${title}", h1 "${h1}"`);
  }
}

let articles = 0;
for (const prefix of ['', 'en', 'es']) {
  const dir = join(root, prefix, 'articles');
  if (existsSync(join(root, prefix, 'index.html'))) check(join(root, prefix, 'index.html'), { needsFeatured: true });
  if (!existsSync(dir)) continue;
  for (const slug of readdirSync(dir)) {
    const file = join(dir, slug, 'index.html');
    if (existsSync(file)) {
      check(file);
      articles++;
    }
  }
}

if (process.env.SKIP_PRERENDER_CHECK === '1') {
  console.warn(`check-prerender: ignorado (SKIP_PRERENDER_CHECK=1); ${problems.length} problema(s).`);
} else if (problems.length) {
  console.error(`check-prerender: ${problems.length} página(s) pré-renderizada(s) sem os dados da blog-api:`);
  problems.slice(0, 20).forEach((p) => console.error(`  ${p}`));
  console.error('A API respondeu durante o build? Rode o build de novo com ela no ar.');
  process.exit(1);
} else {
  console.log(`check-prerender: ${articles} artigos e a home com título, cabeçalho e destaques.`);
}
