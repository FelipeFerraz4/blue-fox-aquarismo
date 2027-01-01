import { SUPPORTED_LOCALES } from '../i18n/locales';

export const SITE_ORIGIN = 'https://bluefoxaquarismo.space';

export interface SitemapPage {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  /** ISO 8601 (ex.: updatedAt da API); sai como AAAA-MM-DD. */
  lastmod?: string;
}

export interface SitemapContent {
  /** Artigos PUBLICADOS na API que têm rota no site. */
  articles: { slug: string; updatedAt?: string }[];
  /** Fichas de peixe publicadas (só entram com o catálogo no ar). */
  species: { slug: string; updatedAt?: string }[];
  catalogLive: boolean;
  /** Fichas de planta publicadas (só entram com o interruptor "plants" ligado). */
  plants?: { slug: string; updatedAt?: string }[];
  plantsLive?: boolean;
  /** Ferramenta "Monte seu aquário" no ar. */
  builderLive?: boolean;
}

/** Páginas fixas. Artigos e fichas vêm da API; nunca liste aqui um artigo (ele só entra depois de aprovado). */
export const STATIC_PAGES: SitemapPage[] = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/articles', changefreq: 'weekly', priority: '0.8' },
  { path: '/catalog', changefreq: 'weekly', priority: '0.8' },
  { path: '/about', changefreq: 'weekly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.4' },
  { path: '/terms-of-use', changefreq: 'weekly', priority: '0.6' },
  { path: '/privacy-policy', changefreq: 'weekly', priority: '0.6' },
  { path: '/app/daily-habits/privacy-policy', changefreq: 'weekly', priority: '0.6' },
  { path: '/app/daily-habits/terms-of-use', changefreq: 'weekly', priority: '0.6' },
];

const FISH_INDEX: SitemapPage = { path: '/fish', changefreq: 'weekly', priority: '0.8' };
const PLANTS_INDEX: SitemapPage = { path: '/plants', changefreq: 'weekly', priority: '0.8' };
const BUILDER_PAGE: SitemapPage = { path: '/builder', changefreq: 'monthly', priority: '0.8' };

/** URL absoluta da página no idioma: ('/', 'en') → .../en; ('/', '') → .../ */
function url(path: string, prefix: string): string {
  if (!prefix) return `${SITE_ORIGIN}${path}`;
  return path === '/' ? `${SITE_ORIGIN}/${prefix}` : `${SITE_ORIGIN}/${prefix}${path}`;
}

const day = (iso?: string): string | undefined => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : undefined);

/** Todas as páginas do sitemap, na ordem em que saem no XML. */
export function sitemapPages(content: SitemapContent): SitemapPage[] {
  return [
    ...STATIC_PAGES,
    ...(content.catalogLive ? [FISH_INDEX] : []),
    ...(content.plantsLive ? [PLANTS_INDEX] : []),
    ...(content.builderLive ? [BUILDER_PAGE] : []),
    ...content.articles.map((a): SitemapPage => ({ path: `/articles/${a.slug}`, changefreq: 'weekly', priority: '0.8', lastmod: day(a.updatedAt) })),
    ...(content.catalogLive
      ? content.species.map((s): SitemapPage => ({ path: `/fish/${s.slug}`, changefreq: 'monthly', priority: '0.6', lastmod: day(s.updatedAt) }))
      : []),
    ...(content.plantsLive
      ? (content.plants ?? []).map((p): SitemapPage => ({ path: `/plants/${p.slug}`, changefreq: 'monthly', priority: '0.6', lastmod: day(p.updatedAt) }))
      : []),
  ];
}

/**
 * sitemap.xml: cada página entra uma vez por idioma ativo, com os `xhtml:link hreflang` de todas as versões e o
 * `x-default` (idioma padrão). Só deve receber o que está publicado: rascunhos e funcionalidades desligadas não
 * podem aparecer (a rota deles responde 404).
 */
export function buildSitemap(content: SitemapContent): string {
  const entries = sitemapPages(content).flatMap((page) =>
    SUPPORTED_LOCALES.map((locale) => {
      const alternates = [
        ...SUPPORTED_LOCALES.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${url(page.path, l.urlPrefix)}" />`),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${url(page.path, SUPPORTED_LOCALES[0].urlPrefix)}" />`,
      ];
      return [
        '  <url>',
        `    <loc>${url(page.path, locale.urlPrefix)}</loc>`,
        ...alternates,
        ...(page.lastmod ? [`    <lastmod>${page.lastmod}</lastmod>`] : []),
        `    <changefreq>${page.changefreq}</changefreq>`,
        `    <priority>${page.priority}</priority>`,
        '  </url>',
      ].join('\n');
    }),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    entries.join('\n\n'),
    '</urlset>',
    '',
  ].join('\n');
}
