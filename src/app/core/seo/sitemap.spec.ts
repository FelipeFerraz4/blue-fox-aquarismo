import { SUPPORTED_LOCALES } from '../i18n/locales';
import { publicArticleSlugs } from '../../features/pages/articles/articles.routing';
import { buildSitemap, sitemapPages, SITE_ORIGIN } from './sitemap-builder';
import { createSitemapProvider } from './sitemap-source';

const entries = (xml: string) => [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
const locs = (xml: string) => entries(xml).map((e) => /<loc>([^<]+)<\/loc>/.exec(e)![1]);
const content = {
  articles: [{ slug: 'aquarium-size', updatedAt: '2026-11-20T10:00:00.000Z' }, { slug: 'amazon-biome-aquarium' }],
  species: [{ slug: 'betta-splendens', updatedAt: '2026-11-29T00:00:00.000Z' }],
  catalogLive: false,
};

describe('buildSitemap', () => {
  it('lists every page in every active language with hreflang alternates and x-default', () => {
    const xml = buildSitemap(content);
    const pages = sitemapPages(content);
    expect(entries(xml)).toHaveLength(pages.length * SUPPORTED_LOCALES.length);
    expect(locs(xml)).toContain(`${SITE_ORIGIN}/articles/aquarium-size`);
    expect(locs(xml)).toContain(`${SITE_ORIGIN}/en/articles/aquarium-size`);
    expect(locs(xml)).toContain(`${SITE_ORIGIN}/es/articles/aquarium-size`);
    expect(locs(xml)).toContain(`${SITE_ORIGIN}/en`);
    expect(locs(xml)).toContain(`${SITE_ORIGIN}/es`);
    const first = entries(xml)[0];
    expect(first).toContain('hreflang="pt-BR" href="https://bluefoxaquarismo.space/"');
    expect(first).toContain('hreflang="en" href="https://bluefoxaquarismo.space/en"');
    expect(first).toContain('hreflang="es" href="https://bluefoxaquarismo.space/es"');
    expect(first).toContain('hreflang="x-default" href="https://bluefoxaquarismo.space/"');
  });

  it('adds lastmod only when the API gave a date', () => {
    const xml = buildSitemap(content);
    const size = entries(xml).find((e) => e.includes('/articles/aquarium-size</loc>'))!;
    const amazon = entries(xml).find((e) => e.includes('/articles/amazon-biome-aquarium</loc>'))!;
    expect(size).toContain('<lastmod>2026-11-20</lastmod>');
    expect(amazon).not.toContain('lastmod');
  });

  it('leaves the fish catalogue out while it is off, and adds the index and profiles when it is live', () => {
    expect(locs(buildSitemap(content)).some((u) => u.includes('/fish'))).toBe(false);
    const live = locs(buildSitemap({ ...content, catalogLive: true }));
    expect(live).toContain(`${SITE_ORIGIN}/fish`);
    expect(live).toContain(`${SITE_ORIGIN}/en/fish/betta-splendens`);
  });

  it('lists the builder page only when the tool is live', () => {
    expect(locs(buildSitemap(content)).some((u) => u.includes('/builder'))).toBe(false);
    const live = locs(buildSitemap({ ...content, builderLive: true }));
    expect(live).toContain(`${SITE_ORIGIN}/builder`);
    expect(live).toContain(`${SITE_ORIGIN}/en/builder`);
  });

  it('lists the plant catalogue only when the switch is on', () => {
    const withPlants = { ...content, plants: [{ slug: 'anubias-barteri-nana', updatedAt: '2026-12-30T00:00:00.000Z' }] };
    expect(locs(buildSitemap(withPlants)).some((u) => u.includes('/plants'))).toBe(false);
    const live = locs(buildSitemap({ ...withPlants, plantsLive: true }));
    expect(live).toContain(`${SITE_ORIGIN}/plants`);
    expect(live).toContain(`${SITE_ORIGIN}/es/plants/anubias-barteri-nana`);
  });

  it('never lists private pages or an article that is not in the content', () => {
    const all = locs(buildSitemap(content));
    expect(all.filter((u) => /\/(admin|account)(\/|$)/.test(u))).toEqual([]);
    expect(all.some((u) => u.includes('cichlids-aquarium-guide'))).toBe(false);
  });
});

describe('createSitemapProvider', () => {
  const json = (data: unknown, ok = true) => ({ ok, status: ok ? 200 : 503, json: async () => data }) as Response;
  const make = (routes: Record<string, () => Response>, now: () => number) => {
    const calls: string[] = [];
    const fetchFn = jest.fn(async (url: string | URL | Request) => {
      const path = String(url).replace('https://api.test/', '');
      calls.push(path);
      return routes[path]();
    }) as unknown as typeof fetch;
    return { calls, provider: createSitemapProvider({ apiBase: 'https://api.test/', blogId: 'b', knownArticles: ['aquarium-size'], fetchFn, now }) };
  };
  const base = {
    'api/v1/posts': () => json([{ slug: 'aquarium-size' }, { slug: 'no-route-yet' }]),
    'api/v1/features': () => json({ catalog: false }),
  };

  it('includes only published posts that have a route, and skips the species while the catalogue is off', async () => {
    const { provider, calls } = make(base, () => 0);
    const xml = await provider();
    expect(locs(xml)).toContain(`${SITE_ORIGIN}/articles/aquarium-size`);
    expect(xml).not.toContain('no-route-yet');
    expect(calls).not.toContain('api/v1/aquarismo/species');
  });

  it('reads the species when the catalogue is on', async () => {
    const { provider } = make(
      { ...base, 'api/v1/features': () => json({ catalog: true }), 'api/v1/aquarismo/species': () => json([{ slug: 'danio-rerio' }]) },
      () => 0,
    );
    expect(locs(await provider())).toContain(`${SITE_ORIGIN}/fish/danio-rerio`);
  });

  it('caches for the TTL, then refreshes and picks up a newly approved article', async () => {
    let t = 0;
    let posts = [{ slug: 'aquarium-size' }];
    const { provider, calls } = make({ ...base, 'api/v1/posts': () => json(posts) }, () => t);
    await provider();
    t = 60_000;
    await provider();
    expect(calls.filter((c) => c === 'api/v1/posts')).toHaveLength(1);
    posts = [{ slug: 'aquarium-size' }, { slug: 'aquarium-size' }];
    t = 11 * 60_000;
    await provider();
    expect(calls.filter((c) => c === 'api/v1/posts')).toHaveLength(2);
  });

  it('serves the last good sitemap when the API fails, and throws when there is none', async () => {
    let fail = false;
    let t = 0;
    const { provider } = make({ ...base, 'api/v1/posts': () => (fail ? json({}, false) : json([{ slug: 'aquarium-size' }])) }, () => t);
    const first = await provider();
    fail = true;
    t = 11 * 60_000;
    await expect(provider()).resolves.toBe(first);

    const empty = make({ ...base, 'api/v1/posts': () => json({}, false) }, () => 0);
    await expect(empty.provider()).rejects.toThrow('HTTP 503');
  });

  it('only counts articles that have a public route', () => {
    const slugs = publicArticleSlugs();
    expect(slugs).toContain('aquarium-size');
    expect(slugs).toContain('cichlids-aquarium-guide');
    expect(slugs).not.toContain('');
  });
});
