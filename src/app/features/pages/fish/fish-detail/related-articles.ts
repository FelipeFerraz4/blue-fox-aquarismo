import { Species } from '../../../../shared/model/types/aquarismo';
import { BIOME_GUIDES, FAMILY_ARTICLES, SPECIES_ARTICLES } from '../../../../shared/model/article-species';
import { Post } from '../../../../shared/model/types/post';

/** Úteis para qualquer peixe; completam a lista quando os guias específicos ainda não foram publicados. */
const GENERAL_ARTICLES = [
  'how-to-choose-compatible-fish',
  'community-aquarium-guide',
  'aquarium-cycling-guide',
  'aquarium-tpa-guide',
];

/** Até `limit` artigos publicados e com página, dos mais específicos da espécie aos gerais. */
export function relatedArticles(species: Species, published: Post[], routes: readonly string[], limit = 3): Post[] {
  const wanted = [
    SPECIES_ARTICLES[species.slug],
    species.family ? FAMILY_ARTICLES[species.family.slug] : undefined,
    ...species.biomes.map((b) => BIOME_GUIDES[b.slug]),
    ...GENERAL_ARTICLES,
  ];
  const bySlug = new Map(published.filter((p) => routes.includes(p.slug)).map((p) => [p.slug, p]));
  return [...new Set(wanted)]
    .map((slug) => (slug ? bySlug.get(slug) : undefined))
    .filter((p): p is Post => !!p)
    .slice(0, limit);
}
