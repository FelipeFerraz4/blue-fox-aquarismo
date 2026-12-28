import { Routes } from '@angular/router';

/** Página de cada equipamento do catálogo (`/equipment/:slug`). */
export const equipmentRoutes: Routes = [
  { path: ':slug', loadComponent: () => import('./equipment-detail/equipment-detail').then((m) => m.EquipmentDetail) },
];
