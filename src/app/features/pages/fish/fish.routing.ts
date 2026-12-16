import { Routes } from '@angular/router';

/** Catálogo de peixes: listagem com filtros (`/fish`) e ficha de cada espécie (`/fish/:slug`). */
export const fishRoutes: Routes = [
  { path: '', loadComponent: () => import('./fish-catalog/fish-catalog').then((m) => m.FishCatalog) },
  { path: ':slug', loadComponent: () => import('./fish-detail/fish-detail').then((m) => m.FishDetail) },
];
