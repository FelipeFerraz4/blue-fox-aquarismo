// Grava src/app/features/pages/articles/published-slugs.generated.ts com os artigos PUBLICADOS na blog-api.
// Roda antes do build (`prebuild:prod`, e no Dockerfile antes do `ng build`). O build usa a lista para decidir,
// só entre os artigos que dependem de aprovação (APPROVAL_ARTICLES), quais viram HTML pré-renderizado: os já
// publicados. Os demais (rascunho, ou aprovados depois do build) são renderizados no servidor a cada pedido.
//
// API padrão: produção; `PUBLISHED_API=http://localhost:8081/` usa outra. Se a API não responder, o arquivo
// anterior é mantido e o script termina sem erro (o build continua; no pior caso mais artigos caem no servidor).
import { readFileSync, writeFileSync } from 'node:fs';

const BLOG_ID = '77e2c400-28ab-4add-b219-112233445566';
const API = (process.env.PUBLISHED_API || 'https://blog-api.bluefoxglobalgroup.com/').replace(/\/?$/, '/');
const target = new URL('../src/app/features/pages/articles/published-slugs.generated.ts', import.meta.url);

try {
  const res = await fetch(`${API}api/v1/posts`, { headers: { 'X-Blog-ID': BLOG_ID } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${API}`);
  const slugs = (await res.json()).map((p) => p.slug).filter((s) => /^[a-z0-9-]+$/.test(s)).sort();
  const body = `// GERADO por scripts/published-articles.mjs (npm run build:prod). Não edite à mão.
/** Artigos publicados na API quando o build começou. */
export const PUBLISHED_AT_BUILD: readonly string[] = ${JSON.stringify(slugs, null, 2)};
`;
  let current = '';
  try { current = readFileSync(target, 'utf8'); } catch { /* primeiro build */ }
  if (current !== body) writeFileSync(target, body);
  console.log(`published-articles: ${slugs.length} artigos publicados em ${API}`);
} catch (e) {
  console.warn(`published-articles: não consegui ler a API (${e.message}); mantendo o arquivo anterior.`);
}
