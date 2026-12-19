/** Ligação entre os guias e o catálogo, usada nos dois sentidos (ficha → artigo e artigo → fichas). */

/** Guia de cada família do catálogo (slug da família → slug do artigo). */
export const FAMILY_ARTICLES: Record<string, string> = {
  characidae: 'tetra-fish-guide',
  cyprinidae: 'cyprinids-aquarium-guide',
  poeciliidae: 'livebearers-aquarium-guide',
  callichthyidae: 'corydoras-aquarium-guide',
  loricariidae: 'suckermouth-catfish-aquarium-guide',
  cichlidae: 'cichlids-aquarium-guide',
};

/** Guia próprio de uma espécie (slug da espécie → slug do artigo). */
export const SPECIES_ARTICLES: Record<string, string> = {
  'betta-splendens': 'betta-fish-7-care-tips',
};

export const BIOME_GUIDES: Record<string, string> = {
  amazonia: 'amazon-biome-aquarium',
  'sudeste-asiatico': 'southeast-asia-biome-aquarium',
  'lagos-africanos': 'african-lakes-biome-aquarium',
};
