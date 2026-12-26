import { Location } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { ImageSrcsetPipe } from '../../../shared/pipes/image-srcset.pipe';
import { Biome, Equipment, EquipmentType, Publication, Species } from '../../../shared/model/types/aquarismo';
import { articlePreviewRoutes } from '../../pages/articles/articles.routing';
import {
  CatalogFilters,
  CatalogItem,
  CatalogKind,
  EMPTY_FILTERS,
  biomeItem,
  equipmentItem,
  filterItems,
  speciesItem,
} from './catalog-items';

/** Situações editoriais, na ordem do fluxo (rótulos em ADMIN.PUBLICATION.*). */
export const PUBLICATIONS: Publication[] = ['DRAFT', 'REVIEWED', 'PUBLISHED'];
export const KINDS: CatalogKind[] = ['species', 'biome', 'equipment'];
export const EQUIPMENT_TYPES: EquipmentType[] = ['FILTER', 'HEATER', 'LIGHTING', 'CO2', 'PUMP', 'TEST_KIT', 'SUBSTRATE', 'OTHER'];

/**
 * Catálogo no painel: espécies, biomas e equipamentos numa só tela, com busca, filtros e cards.
 * Cada card abre a edição (hoje só as espécies têm tela própria), a página do site e muda a publicação.
 * Os filtros ficam na URL, então voltar da edição devolve a lista como estava.
 */
@Component({
  selector: 'app-admin-catalog',
  imports: [LocalDatePipe, TranslatePipe, LocalizePipe, RouterLink, ImageSrcsetPipe],
  templateUrl: './admin-catalog.html',
  styleUrls: ['./admin-catalog.scss', '../admin-shared.scss'],
})
export class AdminCatalog implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);

  readonly publications = PUBLICATIONS;
  readonly kinds = KINDS;
  readonly equipmentTypes = EQUIPMENT_TYPES;

  private readonly species = signal<Species[] | null>(null);
  private readonly biomes = signal<Biome[] | null>(null);
  private readonly equipment = signal<Equipment[] | null>(null);
  readonly filters = signal<CatalogFilters>({ ...EMPTY_FILTERS });
  readonly busy = signal<ReadonlySet<string>>(new Set());
  readonly status = signal<{ text: string; ok: boolean } | null>(null);

  private readonly guides = articlePreviewRoutes.map((r) => r.path ?? '');

  readonly loaded = computed(() => this.species() !== null && this.biomes() !== null && this.equipment() !== null);
  readonly items = computed<CatalogItem[]>(() => [
    ...(this.species() ?? []).map(speciesItem),
    ...(this.biomes() ?? []).map((b) => biomeItem(b, this.guides)),
    ...(this.equipment() ?? []).map((e) => equipmentItem(e, this.guides)),
  ]);
  readonly shown = computed(() => filterItems(this.items(), this.filters()));
  readonly counts = computed(() => {
    const counts: Record<CatalogKind | 'all', number> = { all: this.items().length, species: 0, biome: 0, equipment: 0 };
    for (const i of this.items()) counts[i.kind]++;
    return counts;
  });
  readonly families = computed(() => {
    const byslug = new Map<string, string>();
    for (const i of this.items()) if (i.familySlug && i.familyName) byslug.set(i.familySlug, i.familyName);
    return [...byslug].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  });
  readonly hasFilters = computed(() => Object.entries(this.filters()).some(([, v]) => v !== ''));

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.filters.set({
      q: q.get('q') ?? '',
      kind: (KINDS as string[]).includes(q.get('type') ?? '') ? (q.get('type') as CatalogKind) : '',
      status: (PUBLICATIONS as string[]).includes(q.get('status') ?? '') ? (q.get('status') as Publication) : '',
      family: q.get('family') ?? '',
      equipmentType: (EQUIPMENT_TYPES as string[]).includes(q.get('equipment') ?? '') ? (q.get('equipment') as EquipmentType) : '',
    });

    this.api.listSpecies().subscribe({ next: (l) => this.species.set(l), error: () => this.failed(this.species, 'ADMIN.CATALOG.SPECIES') });
    this.api.listBiomes().subscribe({ next: (l) => this.biomes.set(l), error: () => this.failed(this.biomes, 'ADMIN.CATALOG.BIOMES') });
    this.api.listEquipment().subscribe({ next: (l) => this.equipment.set(l), error: () => this.failed(this.equipment, 'ADMIN.CATALOG.EQUIPMENT') });
  }

  setFilter<K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]): void {
    const next = { ...this.filters(), [key]: value };
    // Os filtros de um tipo não valem para os outros.
    if (key === 'kind') {
      if (value !== 'species') next.family = '';
      if (value !== 'equipment') next.equipmentType = '';
    }
    this.filters.set(next);
    const params = new URLSearchParams();
    if (next.q) params.set('q', next.q);
    if (next.kind) params.set('type', next.kind);
    if (next.status) params.set('status', next.status);
    if (next.family) params.set('family', next.family);
    if (next.equipmentType) params.set('equipment', next.equipmentType);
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

  publish(item: CatalogItem): void {
    if (!confirm(this.translate.instant('ADMIN.CATALOG.CONFIRM_PUBLISH', { name: item.title }))) return;
    this.change(item, 'PUBLISHED');
  }

  /** Tirar do ar e "marcar revisado" levam à mesma situação: revisado, mas escondido do público. */
  hide(item: CatalogItem): void {
    this.change(item, 'REVIEWED');
  }

  private change(item: CatalogItem, publication: Publication): void {
    this.busy.update((b) => new Set(b).add(item.uid));
    const request: Observable<{ publication: Publication }> =
      item.kind === 'species'
        ? this.api.updateSpecies(item.id, { publication })
        : item.kind === 'biome'
          ? this.api.setBiomePublication(item.id, publication)
          : this.api.setEquipmentPublication(item.id, publication);
    request.subscribe({
      next: (updated) => {
        // Só a situação muda na lista: a resposta pode vir noutro idioma e não deve trocar os textos dos cards.
        const apply = <T extends { id: string; publication: Publication }>(list: T[] | null) =>
          list?.map((i) => (i.id === item.id ? { ...i, publication: updated.publication } : i)) ?? null;
        if (item.kind === 'species') this.species.update(apply);
        else if (item.kind === 'biome') this.biomes.update(apply);
        else this.equipment.update(apply);
        this.done(item, this.translate.instant('ADMIN.CATALOG.UPDATED', { name: item.title, status: this.translate.instant('ADMIN.PUBLICATION.' + updated.publication) }), true);
      },
      error: () => this.done(item, this.translate.instant('ADMIN.CATALOG.UPDATE_ERROR', { name: item.title }), false),
    });
  }

  private done(item: CatalogItem, text: string, ok: boolean): void {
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
    this.status.set({ text: this.translate.instant('ADMIN.CATALOG.LOAD_ERROR', { what }), ok: false });
  }
}
