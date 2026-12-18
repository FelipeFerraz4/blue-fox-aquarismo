import { Species } from '../../../../shared/model/types/aquarismo';

/** Um grupo do "Veja também": outros peixes da mesma família ou do mesmo bioma. */
export interface SeeAlsoGroup {
  kind: 'family' | 'biome';
  name: string;
  /** Filtro da listagem com todos os peixes do grupo. */
  query: Record<string, string>;
  fish: Species[];
}

/**
 * Até `limit` peixes de cada grupo, sem o da própria ficha e sem repetir entre os grupos.
 * Grupo sem nenhum outro peixe publicado não aparece.
 */
export function seeAlsoGroups(species: Species, family: Species[], biome: Species[], limit = 2): SeeAlsoGroup[] {
  const shown = new Set([species.slug]);
  const take = (list: Species[]) => {
    const picked = list.filter((f) => !shown.has(f.slug)).slice(0, limit);
    picked.forEach((f) => shown.add(f.slug));
    return picked;
  };
  const groups: SeeAlsoGroup[] = [];
  if (species.family) {
    groups.push({ kind: 'family', name: species.family.name, query: { family: species.family.slug }, fish: take(family) });
  }
  const [first] = species.biomes;
  if (first) groups.push({ kind: 'biome', name: first.name, query: { biome: first.slug }, fish: take(biome) });
  return groups.filter((g) => g.fish.length);
}
