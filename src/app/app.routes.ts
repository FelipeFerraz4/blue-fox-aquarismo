import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { featureGuard } from './core/guards/feature.guard';
import { roleGuard } from './core/guards/role.guard';

/**
 * Páginas do site, declaradas uma vez. Português na raiz (/about) e inglês sob /en (/en/about):
 * cada idioma tem URL própria, pré-renderizada no idioma certo (SEO e desempenho). O idioma vem
 * da URL (LanguageService); links internos passam pelo pipe `localize`.
 */
const pageRoutes: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/pages/main/blog-home/blog-home').then((m) => m.BlogHome),
      },
      {
        path: '',
        loadChildren: () => import('./features/apps/app.routing').then((m) => m.appRoutes),
      },
    ],
  },
  {
    path: 'terms-of-use',
    loadComponent: () => import('./features/pages/main/terms/terms').then((m) => m.Terms),
  },
  {
    path: 'privacy-policy',
    loadComponent: () => import('./features/pages/main/privacy/privacy').then((m) => m.Privacy),
  },
  {
    path: 'about',
    loadComponent: () => import('./features/pages/main/about/about').then((m) => m.About),
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/pages/main/contact/contact').then((m) => m.Contact),
  },
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: 'account',
    canActivate: [roleGuard],
    loadComponent: () => import('./features/pages/main/account/account').then((m) => m.Account),
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./features/pages/main/search-result/search-result').then((m) => m.SearchResult),
  },
  {
    // Catálogo geral: sempre existe (os artigos estão nele); as abas de peixes, plantas, biomas e equipamentos seguem
    // cada interruptor.
    path: 'catalog',
    loadComponent: () => import('./features/pages/catalog/catalog-page').then((m) => m.CatalogPage),
  },
  {
    path: 'fish',
    // Escondido até um editor ligar "catalog" em /admin (editores veem em /admin/preview/fish).
    canMatch: [featureGuard('catalog')],
    loadChildren: () => import('./features/pages/fish/fish.routing').then((m) => m.fishRoutes),
  },
  {
    path: 'plants',
    // Escondido até um editor ligar "plants" em /admin (editores veem em /admin/preview/plants).
    canMatch: [featureGuard('plants')],
    loadChildren: () => import('./features/pages/plants/plants.routing').then((m) => m.plantRoutes),
  },
  {
    path: 'biomes',
    // Mesmo interruptor do catálogo (editores veem em /admin/preview/biomes).
    canMatch: [featureGuard('catalog')],
    loadChildren: () => import('./features/pages/biomes/biomes.routing').then((m) => m.biomeRoutes),
  },
  {
    path: 'equipment',
    canMatch: [featureGuard('catalog')],
    loadChildren: () => import('./features/pages/equipment/equipment.routing').then((m) => m.equipmentRoutes),
  },
  {
    path: 'builder',
    // Escondido até um editor ligar "builder" em /admin (editores veem em /admin/preview/builder).
    canMatch: [featureGuard('builder')],
    loadComponent: () => import('./features/pages/builder/builder').then((m) => m.Builder),
  },
  {
    path: 'articles',
    loadChildren: () =>
      import('./features/pages/articles/articles.routing').then((m) => m.articlesRoutes),
  },
];

export const routes: Routes = [
  ...pageRoutes,
  { path: 'en', children: pageRoutes },
  { path: 'es', children: pageRoutes },
  {
    path: '**',
    loadComponent: () =>
      import('./features/pages/main/not-found/not-found').then((m) => m.NotFound),
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'enabled',
      anchorScrolling: 'enabled',
    }),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {}
