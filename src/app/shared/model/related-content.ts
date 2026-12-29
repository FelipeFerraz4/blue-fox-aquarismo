import { Equipment } from './types/aquarismo';
import { Post } from './types/post';

/** Quantos itens cada fileira de "relacionados" mostra. */
export const RELATED_LIMIT = 3;

/**
 * O que levar o leitor a ver depois de uma ficha de equipamento: três equipamentos que trabalham junto e os
 * artigos mais ligados ao assunto, do mais para o menos próximo. Quem ainda não está publicado some sozinho
 * da lista e entra quando for publicado (sem mexer no código).
 */
export const EQUIPMENT_RELATED: Record<string, { equipment: string[]; articles: string[] }> = {
  filtro: {
    equipment: ['bomba-de-circulacao', 'kit-de-testes', 'aquecedor'],
    articles: ['aquarium-filtration-guide', 'how-to-choose-aquarium-filter', 'aquarium-cycling-guide', 'aquarium-tpa-guide', 'aquarium-pumps-aeration-guide'],
  },
  aquecedor: {
    equipment: ['filtro', 'iluminacao', 'kit-de-testes'],
    articles: ['aquarium-heater-guide', 'aquarium-shopping-list-by-size', 'betta-fish-7-care-tips', 'aquarium-selection-guide', 'freshwater-vs-saltwater-aquarium'],
  },
  iluminacao: {
    equipment: ['co2-e-fertilizacao', 'substrato-e-hardscape', 'aquecedor'],
    articles: ['aquarium-lighting-guide', 'low-tech-vs-high-tech-aquarium', 'aquatic-plants-guide', 'planted-vs-decorative-aquarium', 'aquarium-co2-fertilization-guide'],
  },
  'kit-de-testes': {
    equipment: ['filtro', 'co2-e-fertilizacao', 'aquecedor'],
    articles: ['water-test-kits-conditioners-guide', 'aquarium-cycling-guide', 'aquarium-tpa-guide', 'how-to-choose-aquarium-filter', 'community-aquarium-guide'],
  },
  'bomba-de-circulacao': {
    equipment: ['filtro', 'aquecedor', 'co2-e-fertilizacao'],
    articles: ['aquarium-pumps-aeration-guide', 'aquarium-filtration-guide', 'how-to-choose-aquarium-filter', 'aquarium-co2-fertilization-guide'],
  },
  'co2-e-fertilizacao': {
    equipment: ['iluminacao', 'kit-de-testes', 'substrato-e-hardscape'],
    articles: ['aquarium-co2-fertilization-guide', 'aquatic-plants-guide', 'low-tech-vs-high-tech-aquarium', 'aquarium-lighting-guide', 'planted-vs-decorative-aquarium'],
  },
  'substrato-e-hardscape': {
    equipment: ['iluminacao', 'co2-e-fertilizacao', 'filtro'],
    articles: ['aquarium-substrate-hardscape-guide', 'aquatic-plants-guide', 'planted-vs-decorative-aquarium', 'aquarium-biomes-guide', 'african-lakes-biome-aquarium'],
  },
  'movel-de-suporte': {
    equipment: ['filtro', 'aquecedor', 'iluminacao'],
    articles: ['aquarium-stand-location-guide', 'aquarium-size', 'aquarium-glass-bowing-danger', 'aquarium-shopping-list-by-size', 'aquarium-selection-guide'],
  },
};

/** Artigos de apoio para um equipamento que ainda não tem lista própria. */
const GENERAL_ARTICLES = ['aquarium-shopping-list-by-size', 'aquarium-selection-guide', 'aquarium-cycling-guide'];

/** Artigos de cada bioma, do mais para o menos próximo (o guia do próprio bioma é o botão da página, não entra aqui). */
export const BIOME_RELATED_ARTICLES: Record<string, string[]> = {
  amazonia: ['aquarium-biomes-guide', 'tetra-fish-guide', 'aquarium-substrate-hardscape-guide', 'corydoras-aquarium-guide', 'cichlids-aquarium-guide', 'low-tech-vs-high-tech-aquarium'],
  'sudeste-asiatico': ['aquarium-biomes-guide', 'betta-fish-7-care-tips', 'cyprinids-aquarium-guide', 'aquatic-plants-guide', 'planted-vs-decorative-aquarium', 'aquarium-substrate-hardscape-guide'],
  'lagos-africanos': ['aquarium-biomes-guide', 'cichlids-aquarium-guide', 'aquarium-substrate-hardscape-guide', 'aquarium-filtration-guide', 'community-aquarium-guide', 'aquarium-tpa-guide'],
};

const GENERAL_BIOME_ARTICLES = ['aquarium-biomes-guide', 'how-to-choose-compatible-fish', 'aquarium-cycling-guide'];

/**
 * Até `limit` artigos da lista de desejos que estão publicados e têm página, na ordem da lista.
 * `skip` tira o que a página já mostra de outro jeito (o guia, que vira botão).
 */
export function pickPublishedArticles(wanted: readonly string[], published: Post[], routes: readonly string[], skip: string | null = null, limit = RELATED_LIMIT): Post[] {
  const bySlug = new Map(published.filter((p) => routes.includes(p.slug)).map((p) => [p.slug, p]));
  return [...new Set(wanted)]
    .filter((slug) => slug !== skip)
    .map((slug) => bySlug.get(slug))
    .filter((p): p is Post => !!p)
    .slice(0, limit);
}

export function equipmentArticles(e: Equipment, published: Post[], routes: readonly string[]): Post[] {
  const wanted = [...(EQUIPMENT_RELATED[e.slug]?.articles ?? []), ...GENERAL_ARTICLES];
  return pickPublishedArticles(wanted, published, routes, e.guideSlug);
}

export function biomeArticles(slug: string, published: Post[], routes: readonly string[], guide: string | null): Post[] {
  return pickPublishedArticles([...(BIOME_RELATED_ARTICLES[slug] ?? []), ...GENERAL_BIOME_ARTICLES], published, routes, guide);
}

/** Até `limit` equipamentos publicados que combinam com este; se faltar, completa com os outros publicados. */
export function relatedEquipment(current: Equipment, all: Equipment[], limit = RELATED_LIMIT): Equipment[] {
  const others = all.filter((o) => o.slug !== current.slug);
  const preferred = (EQUIPMENT_RELATED[current.slug]?.equipment ?? [])
    .map((slug) => others.find((o) => o.slug === slug))
    .filter((o): o is Equipment => !!o);
  const rest = others.filter((o) => !preferred.includes(o));
  return [...preferred, ...rest].slice(0, limit);
}
