/**
 * Artigos que nascem como rascunho no backend e só abrem para o público depois que um editor aprova
 * (publica) em /admin/content: o texto vai no deploy, mas `publishedPostGuard` só libera a rota quando o post
 * está publicado. Um editor revisa antes em /admin/preview/articles/<slug>. Para um artigo novo que precisa de
 * aprovação, registre a rota normalmente e acrescente o slug aqui (e `published: false` no seed do backend).
 * Os 10 guias antigos não precisam: já estão publicados.
 */
export const APPROVAL_ARTICLES: readonly string[] = [
  'freshwater-vs-saltwater-aquarium',
  'low-tech-vs-high-tech-aquarium',
  'planted-vs-decorative-aquarium',
  'hobby-vs-breeding-aquarium',
  'aquarium-cycling-guide',
  'aquarium-biomes-guide',
  'amazon-biome-aquarium',
  'southeast-asia-biome-aquarium',
  'african-lakes-biome-aquarium',
  'fish-families-guide',
  'how-to-choose-compatible-fish',
  'cyprinids-aquarium-guide',
  'livebearers-aquarium-guide',
  'corydoras-aquarium-guide',
  'suckermouth-catfish-aquarium-guide',
  'cichlids-aquarium-guide',
  'aquarium-heater-guide',
  'aquarium-lighting-guide',
  'aquarium-substrate-hardscape-guide',
  'aquarium-co2-fertilization-guide',
  'aquarium-pumps-aeration-guide',
  'water-test-kits-conditioners-guide',
  'aquarium-stand-location-guide',
  'aquarium-shopping-list-by-size',
];


