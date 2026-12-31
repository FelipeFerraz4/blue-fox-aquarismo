import { Plant } from '../../../../shared/model/types/aquarismo';
import { Post } from '../../../../shared/model/types/post';

/** Artigos úteis para qualquer planta, do mais ao menos próximo. */
const PLANT_ARTICLES = ['aquatic-plants-guide', 'planted-vs-decorative-aquarium', 'low-tech-vs-high-tech-aquarium', 'aquarium-co2-fertilization-guide'];

/** Até `limit` artigos publicados e com página. */
export function plantArticles(published: Post[], routes: readonly string[], limit = 3): Post[] {
  const bySlug = new Map(published.filter((p) => routes.includes(p.slug)).map((p) => [p.slug, p]));
  return PLANT_ARTICLES.map((slug) => bySlug.get(slug)).filter((p): p is Post => !!p).slice(0, limit);
}

/** Planta que dispensa CO₂ e aceita luz até média. */
export const isLowTech = (p: Plant): boolean => p.co2 === 'NOT_NEEDED' && p.light !== 'HIGH';

/** "Em resumo": frases (chaves de tradução `PLANTS.TRAITS.*`) montadas com os dados do catálogo. */
export function plantTraits(p: Plant): string[] {
  const keys = [isLowTech(p) ? 'LOW_TECH' : 'HIGH_TECH'];
  if (p.difficulty !== 'BEGINNER') keys.push('INTERMEDIATE');
  if (p.growthForm === 'EPIPHYTE') keys.push('EPIPHYTE');
  if (p.growthForm === 'FLOATING') keys.push('FLOATING');
  if (p.rootFeeder) keys.push('ROOT');
  return keys.map((k) => `PLANTS.TRAITS.${k}`);
}

/** Até `limit` outras plantas da mesma posição no aquário, sem a da própria ficha. */
export function plantsLike(plant: Plant, same: Plant[], limit = 3): Plant[] {
  return same.filter((p) => p.slug !== plant.slug).slice(0, limit);
}
