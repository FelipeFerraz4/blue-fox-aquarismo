// Gera public/sitemap.xml: cada página entra uma vez por idioma, com os <xhtml:link hreflang>
// de todas as versões e o x-default (pt-BR). Uso: `npm run sitemap` depois de editar PAGES.
//
// PAGES = páginas públicas pré-renderizadas (nunca /admin, /account nem rascunhos).
// As fichas de peixe (/fish/<slug>) não ficam em PAGES: o script busca na blog-api as espécies PUBLISHED
// (só elas respondem), então publicar uma ficha em /admin/catalog e rodar `npm run sitemap` a inclui.
// API padrão: produção; `SITEMAP_API=http://localhost:8082/` usa a local. `--no-species` pula a busca
// (e remove as fichas do arquivo). Se a API não responder, o script falha em vez de apagar as fichas.
// LOCALES espelha SUPPORTED_LOCALES de src/app/core/i18n/locales.ts (o padrão fica na raiz).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://bluefoxaquarismo.space';

const LOCALES = [
  { code: 'pt-BR', prefix: '' },
  { code: 'en', prefix: '/en' },
];

const PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/terms-of-use', changefreq: 'weekly', priority: '0.6' },
  { path: '/privacy-policy', changefreq: 'weekly', priority: '0.6' },
  { path: '/app/daily-habits/privacy-policy', changefreq: 'weekly', priority: '0.6' },
  { path: '/app/daily-habits/terms-of-use', changefreq: 'weekly', priority: '0.6' },
  { path: '/about', changefreq: 'weekly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.4' },
  { path: '/fish', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-selection-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-size', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-glass-bowing-danger', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/betta-fish-7-care-tips', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/how-to-choose-aquarium-filter', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-filtration-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-tpa-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/tetra-fish-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/community-aquarium-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquatic-plants-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/freshwater-vs-saltwater-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/low-tech-vs-high-tech-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/planted-vs-decorative-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/hobby-vs-breeding-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-cycling-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/aquarium-biomes-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/amazon-biome-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/southeast-asia-biome-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/african-lakes-biome-aquarium', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/fish-families-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/how-to-choose-compatible-fish', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/cyprinids-aquarium-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/livebearers-aquarium-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/corydoras-aquarium-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/suckermouth-catfish-aquarium-guide', changefreq: 'weekly', priority: '0.8' },
  { path: '/articles/cichlids-aquarium-guide', changefreq: 'weekly', priority: '0.8' },
];

/** URL absoluta da página no idioma: ('/', '/en') → .../en; ('/', '') → .../ */
const url = (path, prefix) => `${ORIGIN}${prefix && path === '/' ? prefix : `${prefix}${path}`}`;

const BLOG_ID = '77e2c400-28ab-4add-b219-112233445566';
const API = (process.env.SITEMAP_API || 'https://blog-api.bluefoxglobalgroup.com/').replace(/\/?$/, '/');

/** Slugs das espécies publicadas (a API só devolve PUBLISHED + ACTIVE para quem não é editor). */
export async function fetchSpeciesSlugs() {
  const res = await fetch(`${API}api/v1/aquarismo/species`, { headers: { 'X-Blog-ID': BLOG_ID } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${API}`);
  const list = await res.json();
  return list.map((s) => s.slug).filter((slug) => /^[a-z0-9-]+$/.test(slug)).sort();
}

export function buildSitemap(extraPages = []) {
  const entries = [...PAGES, ...extraPages].flatMap((page) =>
    LOCALES.map((locale) => {
      const alternates = [
        ...LOCALES.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${url(page.path, l.prefix)}" />`),
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${url(page.path, '')}" />`,
      ];
      return [
        '  <url>',
        `    <loc>${url(page.path, locale.prefix)}</loc>`,
        ...alternates,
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = new URL('../public/sitemap.xml', import.meta.url);
  let species = [];
  if (!process.argv.includes('--no-species')) {
    try {
      species = await fetchSpeciesSlugs();
    } catch (e) {
      console.error(`sitemap: não consegui ler as espécies da API (${e.message}). Use SITEMAP_API=... ou --no-species.`);
      process.exit(1);
    }
  }
  const extra = species.map((slug) => ({ path: `/fish/${slug}`, changefreq: 'monthly', priority: '0.6' }));
  writeFileSync(target, buildSitemap(extra));
  console.log(`sitemap: ${PAGES.length + extra.length} páginas (${species.length} fichas de peixe) × ${LOCALES.length} idiomas → public/sitemap.xml`);
}
