import { Routes } from '@angular/router';

/** Catálogo de plantas: listagem com filtros (`/plants`) e ficha de cada planta (`/plants/:slug`). */
export const plantRoutes: Routes = [
  { path: '', loadComponent: () => import('./plant-catalog/plant-catalog').then((m) => m.PlantCatalog) },
  { path: ':slug', loadComponent: () => import('./plant-detail/plant-detail').then((m) => m.PlantDetail) },
];
