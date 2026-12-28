import { Routes } from '@angular/router';

/** Página de cada bioma do catálogo (`/biomes/:slug`). Não há lista: o acesso é pela ficha do peixe, pelo guia ou pelo painel. */
export const biomeRoutes: Routes = [
  { path: ':slug', loadComponent: () => import('./biome-detail/biome-detail').then((m) => m.BiomeDetail) },
];
