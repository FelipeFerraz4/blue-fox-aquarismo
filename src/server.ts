import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { environment } from './environments/environment';
import { createSitemapProvider } from './app/core/seo/sitemap-source';
import { publicArticleSlugs } from './app/features/pages/articles/articles.routing';

const browserDistFolder = join(import.meta.dirname, '../browser');

const rawAllowedHosts = process.env['ALLOWED_HOSTS'] || process.env['NG_ALLOWED_HOSTS'];
const allowedHosts = rawAllowedHosts
  ? rawAllowedHosts
      .split(',')
      .map((h) => h.trim())
      .filter(Boolean)
  : environment.allowedHosts;

const app = express();
const angularApp = new AngularNodeAppEngine({
  allowedHosts,
});

/**
 * Example Express Rest API endpoints can be defined here.
 * Uncomment and define endpoints as necessary.
 *
 * Example:
 * ```ts
 * app.get('/api/{*splat}', (req, res) => {
 *   // Handle API request
 * });
 * ```
 */

/**
 * sitemap.xml dinâmico: artigos publicados (e fichas, com o catálogo no ar) vêm da blog-api, com cache de 10 min.
 * Aprovar um artigo em /admin/content o inclui sozinho, sem script nem commit. Registrado antes dos arquivos
 * estáticos (não existe mais um public/sitemap.xml).
 */
const sitemap = createSitemapProvider({
  apiBase: environment.blogApi.urlBase,
  blogId: environment.blogApi.blogId,
  knownArticles: publicArticleSlugs(),
});
app.get('/sitemap.xml', async (_req, res) => {
  try {
    res.type('application/xml').set('Cache-Control', 'public, max-age=600').send(await sitemap());
  } catch (error) {
    console.error('[sitemap] não foi possível montar o sitemap:', (error as Error).message);
    res.status(503).set('Retry-After', '300').type('text/plain').send('Sitemap temporarily unavailable');
  }
});

/**
 * Serve static files from /browser
 */
const isProd = process.env['NODE_ENV'] === 'production';

app.use(
  express.static(browserDistFolder, {
    maxAge: isProd ? '1y' : 0,
    setHeaders: (res) => {
      if (!isProd) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
    },
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
