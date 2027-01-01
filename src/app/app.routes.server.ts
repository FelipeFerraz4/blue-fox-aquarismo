import { RenderMode, ServerRoute } from '@angular/ssr';

import { APPROVAL_ARTICLES } from './features/pages/articles/approval-articles';
import { PUBLISHED_AT_BUILD } from './features/pages/articles/published-slugs.generated';

/**
 * Rotas conhecidas são pré-renderizadas no build. O `**` do router (NotFound) não pode ser
 * pré-renderizado; sem a última entrada, uma URL desconhecida caía no Express ("Cannot GET").
 * Ela renderiza a NotFound no servidor e responde 404.
 * Ao criar uma rota de topo nova, inclua-a em `pages` (vale para pt e en; senão ela responde 404 no SSR).
 */
/**
 * Artigos que dependem de aprovação (`APPROVAL_ARTICLES`): os que já estavam publicados quando o build começou
 * (`PUBLISHED_AT_BUILD`, gerado por scripts/published-articles.mjs) viram HTML pré-renderizado; o resto
 * (rascunho, ou aprovado depois do build) é renderizado no servidor a cada pedido. Assim aprovar em
 * /admin/content vale na hora, sem novo build, e no próximo build o artigo já sai pré-renderizado. Nunca
 * pré-renderize um rascunho: o arquivo estático (um redirecionamento para "não encontrado") seria servido antes
 * do servidor e o artigo aprovado não apareceria até o próximo build.
 */
const approvalArticles: ServerRoute[] = APPROVAL_ARTICLES.map(
  (slug): ServerRoute =>
    PUBLISHED_AT_BUILD.includes(slug)
      ? { path: `articles/${slug}`, renderMode: RenderMode.Prerender }
      : { path: `articles/${slug}`, renderMode: RenderMode.Server },
);

/** Rotas de página (sem o prefixo de idioma); cada uma vale para "/x" e "/en/x". */
const pages: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'search', renderMode: RenderMode.Prerender },
  { path: 'terms-of-use', renderMode: RenderMode.Prerender },
  { path: 'privacy-policy', renderMode: RenderMode.Prerender },
  { path: 'contact', renderMode: RenderMode.Prerender },
  // Painel e conta: só no navegador (exigem login), fora do prerender e do sitemap.
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: 'account', renderMode: RenderMode.Client },
  { path: 'app/**', renderMode: RenderMode.Prerender },
  // Catálogo geral: lê a blog-api a cada pedido (o que aparece depende dos interruptores e das fichas publicadas).
  { path: 'catalog', renderMode: RenderMode.Server },
  // Catálogo: renderizado no servidor a cada pedido (os dados mudam quando um editor publica uma ficha,
  // sem precisar de novo build; o prerender exigiria a API no ar durante o build).
  { path: 'fish', renderMode: RenderMode.Server },
  { path: 'fish/**', renderMode: RenderMode.Server },
  // Plantas: atrás de interruptor e mudam quando um editor publica, então também no servidor.
  { path: 'plants', renderMode: RenderMode.Server },
  { path: 'plants/**', renderMode: RenderMode.Server },
  // Biomas e equipamentos do catálogo: mesma razão das fichas (mudam quando um editor publica).
  { path: 'biomes/**', renderMode: RenderMode.Server },
  { path: 'equipment/**', renderMode: RenderMode.Server },
  // Ferramenta "Monte seu aquário": atrás de interruptor (muda sem build), então renderizada no servidor.
  { path: 'builder', renderMode: RenderMode.Server },
  // Lista dos artigos aprovados: muda a cada aprovação, então é renderizada no servidor.
  { path: 'articles', renderMode: RenderMode.Server },
  // As rotas específicas dos artigos que dependem de aprovação vêm antes (a primeira que casa vale).
  ...approvalArticles,
  { path: 'articles/**', renderMode: RenderMode.Prerender },
];

/** Prefixa a rota com o idioma (en/...). */
const withPrefix = (prefix: string) => (r: ServerRoute): ServerRoute => ({ ...r, path: r.path ? `${prefix}/${r.path}` : prefix });

export const serverRoutes: ServerRoute[] = [
  ...pages,
  ...pages.map(withPrefix('en')),
  ...pages.map(withPrefix('es')),
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
