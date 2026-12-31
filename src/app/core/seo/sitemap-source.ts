import { SitemapContent, buildSitemap } from './sitemap-builder';

export interface SitemapSourceOptions {
  /** Base da blog-api com barra final (ex.: https://blog-api.bluefoxglobalgroup.com/). */
  apiBase: string;
  blogId: string;
  /** Slugs dos artigos que têm rota no site: um post publicado sem rota não entra (daria "não encontrado"). */
  knownArticles: readonly string[];
  ttlMs?: number;
  fetchFn?: typeof fetch;
  now?: () => number;
}

/**
 * Gera o sitemap a partir da blog-api (artigos publicados, interruptor do catálogo e, se ligado, as fichas
 * publicadas), com cache em memória. Aprovar um artigo em /admin/content o põe no sitemap em até `ttlMs`.
 * A API anônima só devolve conteúdo publicado, então rascunhos nunca chegam aqui.
 * Se a API falhar, serve a última versão (mesmo vencida); sem nenhuma, lança: um sitemap só com as páginas fixas
 * faria os buscadores esquecerem os artigos.
 */
export function createSitemapProvider(options: SitemapSourceOptions): () => Promise<string> {
  const { apiBase, blogId, knownArticles, ttlMs = 10 * 60 * 1000, fetchFn = fetch, now = Date.now } = options;
  let cache: { xml: string; at: number } | null = null;

  const get = async <T>(path: string): Promise<T> => {
    const res = await fetchFn(`${apiBase}${path}`, { headers: { 'X-Blog-ID': blogId } });
    if (!res.ok) throw new Error(`HTTP ${res.status} em ${path}`);
    return (await res.json()) as T;
  };

  const build = async (): Promise<string> => {
    const [posts, features] = await Promise.all([
      get<{ slug: string; updatedAt?: string }[]>('api/v1/posts'),
      get<{ catalog?: boolean; builder?: boolean; plants?: boolean }>('api/v1/features').catch(() => ({}) as { catalog?: boolean; builder?: boolean; plants?: boolean }),
    ]);
    const catalogLive = features.catalog === true;
    const species = catalogLive ? await get<{ slug: string; updatedAt?: string }[]>('api/v1/aquarismo/species').catch(() => []) : [];
    const plantsLive = features.plants === true;
    const plants = plantsLive ? await get<{ slug: string; updatedAt?: string }[]>('api/v1/aquarismo/plants').catch(() => []) : [];
    const valid = (s: { slug: string }) => /^[a-z0-9-]+$/.test(s.slug);
    const content: SitemapContent = {
      articles: posts.filter((p) => valid(p) && knownArticles.includes(p.slug)),
      species: species.filter(valid),
      plants: plants.filter(valid),
      plantsLive,
      catalogLive,
      builderLive: features.builder === true,
    };
    return buildSitemap(content);
  };

  return async () => {
    if (cache && now() - cache.at < ttlMs) return cache.xml;
    try {
      cache = { xml: await build(), at: now() };
    } catch (error) {
      if (!cache) throw error;
      // Serve a versão anterior e tenta de novo em 1 minuto (sem martelar uma API que está fora do ar).
      cache = { xml: cache.xml, at: now() - ttlMs + 60_000 };
    }
    return cache.xml;
  };
}
