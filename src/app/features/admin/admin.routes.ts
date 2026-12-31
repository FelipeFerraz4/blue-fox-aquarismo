import { inject } from '@angular/core';
import { RedirectFunction, Router, Routes } from '@angular/router';

import { CONTENT_MANAGER_ROLES } from '../../core/auth/roles.constants';
import { LanguageService } from '../../core/i18n/language-service';
import { roleGuard } from '../../core/guards/role.guard';
import { articlePreviewRoutes } from '../pages/articles/articles.routing';
import { biomeRoutes } from '../pages/biomes/biomes.routing';
import { equipmentRoutes } from '../pages/equipment/equipment.routing';
import { fishRoutes } from '../pages/fish/fish.routing';
import { plantRoutes } from '../pages/plants/plants.routing';

/** Endereço antigo `/admin/posts`: leva à lista de conteúdo já filtrada em artigos (mantém o prefixo do idioma). */
export const legacyPostsRedirect: RedirectFunction = () =>
  inject(Router).parseUrl(inject(LanguageService).localize('/admin/content?type=article'));

/**
 * Painel /admin: só para quem gerencia conteúdo (editor/admin do Aquarismo).
 * Renderizado só no navegador (RenderMode.Client), fora do sitemap e com noindex.
 */
export const adminRoutes: Routes = [
  // Prévia de editor: a página real do site (artigo ou ficha), mesmo em rascunho, com a faixa de aprovação.
  {
    path: 'preview',
    canActivate: [roleGuard],
    data: { roles: CONTENT_MANAGER_ROLES },
    loadComponent: () => import('./preview/preview-shell').then((m) => m.PreviewShell),
    children: [
      { path: 'articles', children: articlePreviewRoutes },
      { path: 'fish', children: fishRoutes },
      { path: 'plants', children: plantRoutes },
      { path: 'biomes', children: biomeRoutes },
      { path: 'equipment', children: equipmentRoutes },
      { path: 'builder', loadComponent: () => import('../pages/builder/builder').then((m) => m.Builder) },
    ],
  },
  {
    path: '',
    canActivate: [roleGuard],
    data: { roles: CONTENT_MANAGER_ROLES },
    loadComponent: () => import('./layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', loadComponent: () => import('./dashboard/admin-dashboard').then((m) => m.AdminDashboard) },
      { path: 'reports', loadComponent: () => import('./reports/admin-reports').then((m) => m.AdminReports) },
      { path: 'content', loadComponent: () => import('./content/admin-content').then((m) => m.AdminContent) },
      {
        path: 'content/species/:slug',
        loadComponent: () => import('./species-edit/admin-species-edit').then((m) => m.AdminSpeciesEdit),
      },
      {
        path: 'content/plants/:slug',
        loadComponent: () => import('./plant-edit/admin-plant-edit').then((m) => m.AdminPlantEdit),
      },
      {
        path: 'content/biomes/:slug',
        loadComponent: () => import('./biome-edit/admin-biome-edit').then((m) => m.AdminBiomeEdit),
      },
      {
        path: 'content/equipment/:slug',
        loadComponent: () => import('./equipment-edit/admin-equipment-edit').then((m) => m.AdminEquipmentEdit),
      },
      { path: 'features', loadComponent: () => import('./features/admin-features').then((m) => m.AdminFeatures) },
      // Endereços antigos (links salvos, relatos e e-mails) continuam funcionando.
      { path: 'catalog', pathMatch: 'full', redirectTo: 'content' },
      { path: 'catalog/:kind/:slug', redirectTo: 'content/:kind/:slug' },
      { path: 'posts', pathMatch: 'full', redirectTo: legacyPostsRedirect },
    ],
  },
];
