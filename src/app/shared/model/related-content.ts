import { Equipment } from './types/aquarismo';
import { Post } from './types/post';

/** Quantos itens cada fileira de "relacionados" mostra. */
export const RELATED_LIMIT = 3;

/**
 * O que levar o leitor a ver depois de uma ficha de equipamento: três equipamentos que trabalham junto e os
 * artigos mais ligados ao assunto, do mais para o menos próximo. Quem ainda não está publicado some sozinho
 * da lista e entra quando for publicado (sem mexer no código).
 */
const FILTER_ARTICLES = ['how-to-choose-aquarium-filter', 'aquarium-filtration-guide', 'aquarium-cycling-guide', 'aquarium-tpa-guide', 'aquarium-pumps-aeration-guide'];
const PLANT_ARTICLES = ['aquarium-co2-fertilization-guide', 'aquatic-plants-guide', 'low-tech-vs-high-tech-aquarium', 'aquarium-lighting-guide', 'planted-vs-decorative-aquarium'];

export const EQUIPMENT_RELATED: Record<string, { equipment: string[]; articles: string[] }> = {
  // Filtros: um por tipo; os "parecidos" são os tipos que o leitor compara na hora de escolher.
  'filtro-esponja': { equipment: ['bomba-de-ar', 'filtro-interno', 'filtro-hang-on'], articles: ['betta-fish-7-care-tips', ...FILTER_ARTICLES] },
  'filtro-interno': { equipment: ['filtro-esponja', 'filtro-hang-on', 'aquecedor'], articles: FILTER_ARTICLES },
  'filtro-hang-on': { equipment: ['filtro-hibrido', 'filtro-interno', 'filtro-canister'], articles: FILTER_ARTICLES },
  'filtro-hibrido': { equipment: ['filtro-hang-on', 'filtro-canister', 'filtro-interno'], articles: FILTER_ARTICLES },
  'filtro-canister': { equipment: ['filtro-hibrido', 'filtro-sump', 'bomba-de-circulacao'], articles: FILTER_ARTICLES },
  'filtro-sump': { equipment: ['filtro-canister', 'bomba-de-circulacao', 'aquecedor'], articles: FILTER_ARTICLES },
  'bomba-de-circulacao': {
    equipment: ['filtro-hang-on', 'filtro-canister', 'co2-pressurizado'],
    articles: ['aquarium-pumps-aeration-guide', 'aquarium-filtration-guide', 'how-to-choose-aquarium-filter', 'aquarium-co2-fertilization-guide'],
  },
  'bomba-de-ar': {
    equipment: ['filtro-esponja', 'bomba-de-circulacao', 'aquecedor'],
    articles: ['aquarium-pumps-aeration-guide', 'aquarium-filtration-guide', 'how-to-choose-aquarium-filter', 'betta-fish-7-care-tips'],
  },
  aquecedor: {
    equipment: ['filtro-hang-on', 'iluminacao', 'kit-de-testes'],
    articles: ['aquarium-heater-guide', 'aquarium-shopping-list-by-size', 'betta-fish-7-care-tips', 'aquarium-selection-guide', 'freshwater-vs-saltwater-aquarium'],
  },
  iluminacao: {
    equipment: ['co2-pressurizado', 'substrato', 'aquecedor'],
    articles: ['aquarium-lighting-guide', 'low-tech-vs-high-tech-aquarium', 'aquatic-plants-guide', 'planted-vs-decorative-aquarium', 'aquarium-co2-fertilization-guide'],
  },
  'kit-de-testes': {
    equipment: ['filtro-esponja', 'fertilizante-liquido', 'aquecedor'],
    articles: ['water-test-kits-conditioners-guide', 'aquarium-cycling-guide', 'aquarium-tpa-guide', 'how-to-choose-aquarium-filter', 'community-aquarium-guide'],
  },
  // CO₂ e fertilizantes: um por tipo.
  'co2-pressurizado': { equipment: ['co2-liquido', 'fertilizante-liquido', 'iluminacao'], articles: PLANT_ARTICLES },
  'co2-liquido': { equipment: ['co2-pressurizado', 'fertilizante-liquido', 'fertilizante-de-raiz'], articles: PLANT_ARTICLES },
  'fertilizante-liquido': { equipment: ['fertilizante-de-raiz', 'co2-pressurizado', 'iluminacao'], articles: PLANT_ARTICLES },
  'fertilizante-de-raiz': { equipment: ['fertilizante-liquido', 'substrato', 'co2-liquido'], articles: PLANT_ARTICLES },
  // Fundo
  substrato: {
    equipment: ['rochas', 'tronco', 'fertilizante-de-raiz'],
    articles: ['aquarium-substrate-hardscape-guide', 'aquatic-plants-guide', 'planted-vs-decorative-aquarium', 'aquarium-biomes-guide', 'african-lakes-biome-aquarium'],
  },
  rochas: {
    equipment: ['tronco', 'substrato', 'kit-de-testes'],
    articles: ['aquarium-substrate-hardscape-guide', 'african-lakes-biome-aquarium', 'aquarium-biomes-guide', 'cichlids-aquarium-guide', 'planted-vs-decorative-aquarium'],
  },
  tronco: {
    equipment: ['rochas', 'substrato', 'iluminacao'],
    articles: ['aquarium-substrate-hardscape-guide', 'amazon-biome-aquarium', 'aquarium-biomes-guide', 'aquatic-plants-guide', 'planted-vs-decorative-aquarium'],
  },
  'movel-de-suporte': {
    equipment: ['filtro-canister', 'aquecedor', 'iluminacao'],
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
