import { DOCUMENT } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { Publication } from '../../../shared/model/types/aquarismo';
import { DashboardStats, ViewKind } from '../../../shared/model/types/dashboard';

export const VIEW_KINDS: ViewKind[] = ['article', 'species', 'biome', 'equipment'];
const PAGE_STEP = 10;

/** Prévia de editor de cada tipo de página (funciona mesmo com a funcionalidade desligada). */
const PREVIEW_PATH: Record<ViewKind, string> = {
  article: '/admin/preview/articles/',
  species: '/admin/preview/fish/',
  biome: '/admin/preview/biomes/',
  equipment: '/admin/preview/equipment/',
};

/**
 * Visão geral: o que pede ação (relatos, rascunhos, fichas para revisar), as visualizações de todas as
 * páginas públicas (total, médias e ranking com busca), a situação de cada tipo de conteúdo e as
 * distribuições por categoria, família e bioma. Os números ficam em tabelas; as barras são só reforço
 * visual (aria-hidden).
 */
@Component({
  selector: 'app-admin-dashboard',
  imports: [LocalDatePipe, TranslatePipe, LocalizePipe, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrls: ['./admin-dashboard.scss', '../admin-shared.scss'],
})
export class AdminDashboard implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly document = inject(DOCUMENT);

  readonly kinds = VIEW_KINDS;
  readonly publications: Publication[] = ['PUBLISHED', 'REVIEWED', 'DRAFT'];

  readonly stats = signal<DashboardStats | null>(null);
  readonly error = signal(false);

  /** Ranking das páginas mais vistas: busca, tipo e quantas linhas mostrar. */
  readonly query = signal('');
  readonly kind = signal<ViewKind | ''>('');
  readonly limit = signal(PAGE_STEP);

  readonly ranking = computed(() => {
    const items = this.stats()?.views.items ?? [];
    const words = normalize(this.query()).split(/\s+/).filter(Boolean);
    return items.filter((i) => (!this.kind() || i.kind === this.kind()) && words.every((w) => normalize(`${i.title} ${i.group ?? ''}`).includes(w)));
  });
  readonly shown = computed(() => this.ranking().slice(0, this.limit()));
  readonly maxViews = computed(() => Math.max(1, ...(this.stats()?.views.items ?? []).map((i) => i.views)));

  /** Itens revisados que ainda não foram ao ar (espécies, biomas e equipamentos). */
  readonly waiting = computed(() => {
    const c = this.stats()?.content;
    return c ? c.species.REVIEWED + c.biome.REVIEWED + c.equipment.REVIEWED : 0;
  });

  ngOnInit(): void {
    this.api.stats().subscribe({
      next: (s) => this.stats.set(s),
      error: () => this.error.set(true),
    });
  }

  setQuery(value: string): void {
    this.query.set(value);
    this.limit.set(PAGE_STEP);
  }

  setKind(value: string): void {
    this.kind.set(value as ViewKind | '');
    this.limit.set(PAGE_STEP);
  }

  /** Rola até a lista de fichas para revisar (uma âncora simples não rola com o roteador). */
  scrollToStale(): void {
    this.document.getElementById('h-stale')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Explicação aberta no momento (o ícone "i" também abre no mouse, via CSS). */
  readonly hintOpen = signal<string | null>(null);

  openHint(id: string): void {
    this.hintOpen.set(id);
  }

  closeHint(id: string): void {
    this.hintOpen.update((cur) => (cur === id ? null : cur));
  }

  more(): void {
    this.limit.update((n) => n + PAGE_STEP);
  }

  previewLink(kind: ViewKind, slug: string): string {
    return PREVIEW_PATH[kind] + slug;
  }

  situationTotal(kind: ViewKind): number {
    const row = this.stats()?.content[kind];
    return row ? row.PUBLISHED + row.REVIEWED + row.DRAFT : 0;
  }

  /** Largura relativa da barra (0–100%) em relação ao maior valor da lista. */
  bar(value: number, values: number[]): number {
    const max = Math.max(1, ...values);
    return Math.round((value / max) * 100);
  }

  counts(rows: { count: number }[]): number[] {
    return rows.map((r) => r.count);
  }

  viewsOf(rows: { views: number }[]): number[] {
    return rows.map((r) => r.views);
  }
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
