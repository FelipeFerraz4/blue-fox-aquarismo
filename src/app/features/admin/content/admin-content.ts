import { Location } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable, map } from 'rxjs';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { ConfirmService } from '../../../core/services/confirm/confirm.service';
import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { ImageSrcsetPipe } from '../../../shared/pipes/image-srcset.pipe';
import { Biome, Equipment, EquipmentType, Publication, Species } from '../../../shared/model/types/aquarismo';
import { Post } from '../../../shared/model/types/post';
import {
  ContentFilters,
  ContentItem,
  ContentKind,
  EMPTY_FILTERS,
  articleItem,
  biomeItem,
  equipmentItem,
  filterItems,
  speciesItem,
} from './content-items';

/** Situações editoriais, na ordem do fluxo (rótulos em ADMIN.PUBLICATION.*). */
export const PUBLICATIONS: Publication[] = ['DRAFT', 'REVIEWED', 'PUBLISHED'];
export const KINDS: ContentKind[] = ['article', 'species', 'biome', 'equipment'];
export const EQUIPMENT_TYPES: EquipmentType[] = ['FILTER', 'HEATER', 'LIGHTING', 'CO2', 'PUMP', 'TEST_KIT', 'SUBSTRATE', 'FERTILIZER', 'HARDSCAPE', 'OTHER'];

/**
 * Conteúdo do painel: artigos, espécies, biomas e equipamentos numa só tela, com busca, filtros e cards.
 * Cada card abre a edição (os artigos não têm: o texto vive no código), a prévia da página do site e muda a publicação.
 * Lembrete: um artigo só aparece no site se, além de publicado aqui, a rota dele estiver em `publishedRoutes`.
 * Os filtros ficam na URL, então voltar da edição devolve a lista como estava.
 */
@Component({
  selector: 'app-admin-content',
  imports: [LocalDatePipe, TranslatePipe, LocalizePipe, RouterLink, ImageSrcsetPipe],
  templateUrl: './admin-content.html',
  styleUrls: ['./admin-content.scss', '../admin-shared.scss'],
})
export class AdminContent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly translate = inject(TranslateService);
  private readonly confirm = inject(ConfirmService);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);

  readonly publications = PUBLICATIONS;
  readonly kinds = KINDS;
  readonly equipmentTypes = EQUIPMENT_TYPES;

  private readonly articles = signal<Post[] | null>(null);
  private readonly species = signal<Species[] | null>(null);
  private readonly biomes = signal<Biome[] | null>(null);
  private readonly equipment = signal<Equipment[] | null>(null);
  readonly filters = signal<ContentFilters>({ ...EMPTY_FILTERS });
  readonly busy = signal<ReadonlySet<string>>(new Set());
  readonly status = signal<{ text: string; ok: boolean } | null>(null);

  readonly loaded = computed(() => this.articles() !== null && this.species() !== null && this.biomes() !== null && this.equipment() !== null);
  readonly items = computed<ContentItem[]>(() => [
    ...(this.articles() ?? []).map(articleItem),
    ...(this.species() ?? []).map(speciesItem),
    ...(this.biomes() ?? []).map(biomeItem),
    ...(this.equipment() ?? []).map(equipmentItem),
  ]);
  readonly shown = computed(() => filterItems(this.items(), this.filters()));
  readonly counts = computed(() => {
    const counts: Record<ContentKind | 'all', number> = { all: this.items().length, article: 0, species: 0, biome: 0, equipment: 0 };
    for (const i of this.items()) counts[i.kind]++;
    return counts;
  });
  /** Famílias (espécies) ou categorias (artigos), conforme o tipo escolhido. */
  readonly groups = computed(() => {
    const byslug = new Map<string, string>();
    for (const i of this.items()) if (i.kind === this.filters().kind && i.groupSlug && i.groupName) byslug.set(i.groupSlug, i.groupName);
    return [...byslug].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  });
  readonly hasFilters = computed(() => Object.entries(this.filters()).some(([, v]) => v !== ''));

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.filters.set({
      q: q.get('q') ?? '',
      kind: (KINDS as string[]).includes(q.get('type') ?? '') ? (q.get('type') as ContentKind) : '',
      status: (PUBLICATIONS as string[]).includes(q.get('status') ?? '') ? (q.get('status') as Publication) : '',
      group: q.get('group') ?? '',
      equipmentType: (EQUIPMENT_TYPES as string[]).includes(q.get('equipment') ?? '') ? (q.get('equipment') as EquipmentType) : '',
      sort: q.get('sort') === 'views' ? 'views' : '',
    });

    this.api.listPosts().subscribe({ next: (l) => this.articles.set(l), error: () => this.failed(this.articles, 'ADMIN.CONTENT.ARTICLES') });
    this.api.listSpecies().subscribe({ next: (l) => this.species.set(l), error: () => this.failed(this.species, 'ADMIN.CONTENT.SPECIES') });
    this.api.listBiomes().subscribe({ next: (l) => this.biomes.set(l), error: () => this.failed(this.biomes, 'ADMIN.CONTENT.BIOMES') });
    this.api.listEquipment().subscribe({ next: (l) => this.equipment.set(l), error: () => this.failed(this.equipment, 'ADMIN.CONTENT.EQUIPMENT') });
  }

  setFilter<K extends keyof ContentFilters>(key: K, value: ContentFilters[K]): void {
    const next = { ...this.filters(), [key]: value };
    // Os filtros de um tipo não valem para os outros.
    if (key === 'kind') {
      next.group = '';
      if (value !== 'equipment') next.equipmentType = '';
    }
    this.filters.set(next);
    const params = new URLSearchParams();
    if (next.q) params.set('q', next.q);
    if (next.kind) params.set('type', next.kind);
    if (next.status) params.set('status', next.status);
    if (next.group) params.set('group', next.group);
    if (next.equipmentType) params.set('equipment', next.equipmentType);
    if (next.sort) params.set('sort', next.sort);
    this.location.replaceState(this.location.path().split('?')[0], params.toString());
  }

  clearFilters(): void {
    this.filters.set({ ...EMPTY_FILTERS });
    this.location.replaceState(this.location.path().split('?')[0], '');
  }

  text(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  badgeClass(p: Publication): string {
    return p === 'PUBLISHED' ? 'badge-ok' : p === 'REVIEWED' ? 'badge-warn' : '';
  }

  async publish(item: ContentItem): Promise<void> {
    const ok = await this.confirm.ask({
      message: this.translate.instant('ADMIN.CONTENT.CONFIRM_PUBLISH', { name: item.title }),
      confirmLabel: this.translate.instant('ADMIN.CONTENT.PUBLISH'),
    });
    if (ok) this.change(item, 'PUBLISHED');
  }

  /** Tirar do ar e "marcar revisado" levam à mesma situação: revisado, mas escondido do público. */
  async hide(item: ContentItem): Promise<void> {
    // "Marcar revisado" (rascunho -> revisado) não tira nada do ar: só tirar do ar pede confirmação.
    if (item.publication === 'PUBLISHED') {
      const article = item.kind === 'article';
      const ok = await this.confirm.ask({
        message: this.translate.instant(article ? 'ADMIN.CONTENT.CONFIRM_UNPUBLISH_ARTICLE' : 'ADMIN.CONTENT.CONFIRM_UNPUBLISH', { name: item.title }),
        confirmLabel: this.translate.instant(article ? 'ADMIN.CONTENT.UNPUBLISH_ARTICLE' : 'ADMIN.CONTENT.UNPUBLISH'),
        danger: true,
      });
      if (!ok) return;
    }
    this.change(item, item.kind === 'article' ? 'DRAFT' : 'REVIEWED');
  }

  private change(item: ContentItem, publication: Publication): void {
    this.busy.update((b) => new Set(b).add(item.uid));
    const request: Observable<{ publication: Publication }> =
      item.kind === 'article'
        ? this.api.setPostPublished(item.id, publication === 'PUBLISHED').pipe(map((p) => ({ publication: (p.published ? 'PUBLISHED' : 'DRAFT') as Publication })))
        : item.kind === 'species'
          ? this.api.updateSpecies(item.id, { publication })
          : item.kind === 'biome'
            ? this.api.setBiomePublication(item.id, publication)
            : this.api.setEquipmentPublication(item.id, publication);
    request.subscribe({
      next: (updated) => {
        // Só a situação muda na lista: a resposta pode vir noutro idioma e não deve trocar os textos dos cards.
        const apply = <T extends { id: string; publication: Publication }>(list: T[] | null) =>
          list?.map((i) => (i.id === item.id ? { ...i, publication: updated.publication } : i)) ?? null;
        if (item.kind === 'article') {
          const published = updated.publication === 'PUBLISHED';
          this.articles.update((list) => list?.map((p) => (p.id === item.id ? { ...p, published } : p)) ?? null);
        } else if (item.kind === 'species') this.species.update(apply);
        else if (item.kind === 'biome') this.biomes.update(apply);
        else this.equipment.update(apply);
        this.done(item, this.translate.instant('ADMIN.CONTENT.UPDATED', { name: item.title, status: this.translate.instant('ADMIN.PUBLICATION.' + updated.publication) }), true);
      },
      error: () => this.done(item, this.translate.instant('ADMIN.CONTENT.UPDATE_ERROR', { name: item.title }), false),
    });
  }

  private done(item: ContentItem, text: string, ok: boolean): void {
    this.busy.update((b) => {
      const next = new Set(b);
      next.delete(item.uid);
      return next;
    });
    this.status.set({ text, ok });
  }

  private failed(list: { set(v: never[]): void }, whatKey: string): void {
    list.set([]);
    const what = this.translate.instant(whatKey).toLowerCase();
    this.status.set({ text: this.translate.instant('ADMIN.CONTENT.LOAD_ERROR', { what }), ok: false });
  }
}
