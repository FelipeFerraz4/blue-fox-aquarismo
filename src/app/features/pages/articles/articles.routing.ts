import { isDevMode } from '@angular/core';
import { Routes } from '@angular/router';

import { publishedPostGuard } from '../../../core/guards/published-post.guard';
import { APPROVAL_ARTICLES } from './approval-articles';

/**
 * Apenas artigos PUBLICADOS devem ter rota aqui. Cada rota é pré-renderizada no build e entra no sitemap;
 * um artigo ainda sem texto viraria uma página vazia com status 200 (e seria indexada).
 *
 * Para publicar um artigo (os componentes dos rascunhos já existem em ./<slug>/):
 *  1. escreva o texto no <article class="content"> do componente (e o SCSS, se precisar);
 *  2. registre a rota abaixo;
 *  3. adicione a URL em public/sitemap.xml;
 *  4. publique o post no backend: PUT /api/v1/posts/:id com {"published": true} (papel de editor/admin).
 *
 * Prévia local: os rascunhos abaixo (draftRoutes) só são registrados em modo de desenvolvimento (`ng serve`);
 * no build de produção eles não existem, não são pré-renderizados e respondem 404. O cabeçalho (título e imagem)
 * vem da API: com o post ainda como rascunho, ele só aparece se o seu backend local tiver o post publicado.
 *
 * Rascunhos pendentes: nenhum no momento.
 */

const publishedRoutes: Routes = [
  {
    path: 'aquarium-selection-guide',
    loadComponent: () =>
      import('./aquarium-selection-guide/aquarium-selection-guide').then(
        (m) => m.AquariumSelectionGuide,
      ),
  },
  {
    path: 'aquarium-size',
    loadComponent: () => import('./aquarium-size/aquarium-size').then((m) => m.AquariumSize),
  },
  {
    path: 'aquarium-glass-bowing-danger',
    loadComponent: () => import('./aquarium-glass-bowing-danger/aquarium-glass-bowing-danger').then((m) => m.AquariumGlassBowingDanger),
  },
  {
    path: 'betta-fish-7-care-tips',
    loadComponent: () => import('./betta-fish-7-care-tips/betta-fish-7-care-tips').then((m) => m.BettaFish7CareTips),
  },
  {
    path: 'how-to-choose-aquarium-filter',
    loadComponent: () => import('./how-to-choose-aquarium-filter/how-to-choose-aquarium-filter').then((m) => m.HowToChooseAquariumFilter),
  },
  {
    path: 'aquarium-filtration-guide',
    loadComponent: () => import('./aquarium-filtration-guide/aquarium-filtration-guide').then((m) => m.AquariumFiltrationGuide),
  },
  {
    path: 'aquarium-tpa-guide',
    loadComponent: () => import('./aquarium-tpa-guide/aquarium-tpa-guide').then((m) => m.AquariumTpaGuide),
  },
  {
    path: 'tetra-fish-guide',
    loadComponent: () => import('./tetra-fish-guide/tetra-fish-guide').then((m) => m.TetraFishGuide),
  },
  {
    path: 'community-aquarium-guide',
    loadComponent: () => import('./community-aquarium-guide/community-aquarium-guide').then((m) => m.CommunityAquariumGuide),
  },
  {
    path: 'aquatic-plants-guide',
    loadComponent: () => import('./aquatic-plants-guide/aquatic-plants-guide').then((m) => m.AquaticPlantsGuide),
  },
  {
    path: 'freshwater-vs-saltwater-aquarium',
    loadComponent: () => import('./freshwater-vs-saltwater-aquarium/freshwater-vs-saltwater-aquarium').then((m) => m.FreshwaterVsSaltwaterAquarium),
  },
  {
    path: 'low-tech-vs-high-tech-aquarium',
    loadComponent: () => import('./low-tech-vs-high-tech-aquarium/low-tech-vs-high-tech-aquarium').then((m) => m.LowTechVsHighTechAquarium),
  },
  {
    path: 'planted-vs-decorative-aquarium',
    loadComponent: () => import('./planted-vs-decorative-aquarium/planted-vs-decorative-aquarium').then((m) => m.PlantedVsDecorativeAquarium),
  },
  {
    path: 'hobby-vs-breeding-aquarium',
    loadComponent: () => import('./hobby-vs-breeding-aquarium/hobby-vs-breeding-aquarium').then((m) => m.HobbyVsBreedingAquarium),
  },
  {
    path: 'aquarium-cycling-guide',
    loadComponent: () => import('./aquarium-cycling-guide/aquarium-cycling-guide').then((m) => m.AquariumCyclingGuide),
  },
  {
    path: 'aquarium-biomes-guide',
    loadComponent: () => import('./aquarium-biomes-guide/aquarium-biomes-guide').then((m) => m.AquariumBiomesGuide),
  },
  {
    path: 'amazon-biome-aquarium',
    loadComponent: () => import('./amazon-biome-aquarium/amazon-biome-aquarium').then((m) => m.AmazonBiomeAquarium),
  },
  {
    path: 'southeast-asia-biome-aquarium',
    loadComponent: () => import('./southeast-asia-biome-aquarium/southeast-asia-biome-aquarium').then((m) => m.SoutheastAsiaBiomeAquarium),
  },
  {
    path: 'african-lakes-biome-aquarium',
    loadComponent: () => import('./african-lakes-biome-aquarium/african-lakes-biome-aquarium').then((m) => m.AfricanLakesBiomeAquarium),
  },
  {
    path: 'fish-families-guide',
    loadComponent: () => import('./fish-families-guide/fish-families-guide').then((m) => m.FishFamiliesGuide),
  },
  {
    path: 'how-to-choose-compatible-fish',
    loadComponent: () => import('./how-to-choose-compatible-fish/how-to-choose-compatible-fish').then((m) => m.HowToChooseCompatibleFish),
  },
  {
    path: 'cyprinids-aquarium-guide',
    loadComponent: () => import('./cyprinids-aquarium-guide/cyprinids-aquarium-guide').then((m) => m.CyprinidsAquariumGuide),
  },
  {
    path: 'livebearers-aquarium-guide',
    loadComponent: () => import('./livebearers-aquarium-guide/livebearers-aquarium-guide').then((m) => m.LivebearersAquariumGuide),
  },
  {
    path: 'corydoras-aquarium-guide',
    loadComponent: () => import('./corydoras-aquarium-guide/corydoras-aquarium-guide').then((m) => m.CorydorasAquariumGuide),
  },
  {
    path: 'suckermouth-catfish-aquarium-guide',
    loadComponent: () => import('./suckermouth-catfish-aquarium-guide/suckermouth-catfish-aquarium-guide').then((m) => m.SuckermouthCatfishAquariumGuide),
  },
  {
    path: 'cichlids-aquarium-guide',
    loadComponent: () => import('./cichlids-aquarium-guide/cichlids-aquarium-guide').then((m) => m.CichlidsAquariumGuide),
  },
  {
    path: 'aquarium-heater-guide',
    loadComponent: () => import('./aquarium-heater-guide/aquarium-heater-guide').then((m) => m.AquariumHeaterGuide),
  },
  {
    path: 'aquarium-lighting-guide',
    loadComponent: () => import('./aquarium-lighting-guide/aquarium-lighting-guide').then((m) => m.AquariumLightingGuide),
  },
  {
    path: 'aquarium-substrate-hardscape-guide',
    loadComponent: () => import('./aquarium-substrate-hardscape-guide/aquarium-substrate-hardscape-guide').then((m) => m.AquariumSubstrateHardscapeGuide),
  },
  {
    path: 'aquarium-co2-fertilization-guide',
    loadComponent: () => import('./aquarium-co2-fertilization-guide/aquarium-co2-fertilization-guide').then((m) => m.AquariumCo2FertilizationGuide),
  },
  {
    path: 'aquarium-pumps-aeration-guide',
    loadComponent: () => import('./aquarium-pumps-aeration-guide/aquarium-pumps-aeration-guide').then((m) => m.AquariumPumpsAerationGuide),
  },
  {
    path: 'water-test-kits-conditioners-guide',
    loadComponent: () => import('./water-test-kits-conditioners-guide/water-test-kits-conditioners-guide').then((m) => m.WaterTestKitsConditionersGuide),
  },
  {
    path: 'aquarium-stand-location-guide',
    loadComponent: () => import('./aquarium-stand-location-guide/aquarium-stand-location-guide').then((m) => m.AquariumStandLocationGuide),
  },
  {
    path: 'aquarium-shopping-list-by-size',
    loadComponent: () => import('./aquarium-shopping-list-by-size/aquarium-shopping-list-by-size').then((m) => m.AquariumShoppingListBySize),
  },
];

/** Artigos em redação (sem rota em produção). Ao começar um novo rascunho, registre-o aqui. */
const draftRoutes: Routes = [];

/** `/articles`: lista dos artigos aprovados (renderizada no servidor, ver app.routes.server.ts). */
const indexRoute: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./articles-index/articles-index').then((m) => m.ArticlesIndex) },
];

/** Rotas públicas: os artigos que dependem de aprovação passam pelo `publishedPostGuard`. */
const guarded = (routes: Routes): Routes =>
  routes.map((r) => (APPROVAL_ARTICLES.includes(r.path ?? '') ? { ...r, canMatch: [publishedPostGuard] } : r));

export const articlesRoutes: Routes = [...indexRoute, ...guarded(publishedRoutes), ...(isDevMode() ? draftRoutes : [])];

/**
 * Slugs dos artigos que têm rota pública (fonte única: as próprias rotas). Usado pelo sitemap e pela lista
 * `/articles`: um post publicado na API sem rota no site não pode ser listado (daria "não encontrado").
 */
export const publicArticleSlugs = (): string[] =>
  articlesRoutes.map((r) => r.path ?? '').filter((path) => path && !path.includes('*'));

/** Prévia de editor (`/admin/preview/articles/<slug>`): as mesmas páginas, sem o guard de publicação. */
export const articlePreviewRoutes: Routes = [...publishedRoutes, ...draftRoutes];
