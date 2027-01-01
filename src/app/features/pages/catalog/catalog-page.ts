import { Location } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { CatalogIndex } from '../../../core/services/aquarismo/catalog-index';
import { SeoService } from '../../../core/services/seo/seo-service';
import { CatalogEntry, ENTRY_KINDS, EntryKind, countByKind, filterEntries, sortByKindAndName } from '../../../shared/model/catalog-entries';
import { ImageSrcsetPipe } from '../../../shared/pipes/image-srcset.pipe';

/** Onde fica a busca avançada de cada tipo (só peixes e plantas têm filtros próprios). */
const ADVANCED: Partial<Record<EntryKind, string>> = { fish: '/fish', plant: '/plants' };

/**
 * Catálogo geral: peixes, plantas, biomas, equipamentos e artigos numa página só, com busca e abas por tipo.
 * A busca e as abas ficam na URL (`?q=` e `?type=`), então a home e os links chegam já filtrados. Usa o visual do
 * catálogo de peixes. Só aparecem as abas dos tipos que têm itens (o interruptor de cada funcionalidade decide).
 */
@Component({
  selector: 'app-catalog-page',
  imports: [RouterLink, LocalizePipe, TranslatePipe, ImageSrcsetPipe],
  templateUrl: './catalog-page.html',
  styleUrl: '../fish/fish-catalog/fish-catalog.scss',
})
export class CatalogPage implements OnInit {
  private readonly index = inject(CatalogIndex);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);

  readonly entries = signal<CatalogEntry[]>([]);
  readonly loading = signal(true);
  readonly q = signal('');
  readonly type = signal<EntryKind | ''>('');

  readonly counts = computed(() => countByKind(this.entries(), this.q()));
  /** Abas dos tipos que existem no catálogo (sem interruptor ligado ou sem ficha publicada, a aba some). */
  readonly kinds = computed(() => ENTRY_KINDS.filter((k) => this.entries().some((e) => e.kind === k)));
  readonly shown = computed(() => sortByKindAndName(filterEntries(this.entries(), this.q(), this.type())));
  /** Na aba "Tudo", uma seção por tipo; numa aba de tipo, uma seção só. */
  readonly groups = computed(() =>
    ENTRY_KINDS.map((kind) => ({ kind, items: this.shown().filter((e) => e.kind === kind) })).filter((g) => g.items.length),
  );
  readonly hasFilters = computed(() => this.q().trim() !== '' || this.type() !== '');

  ngOnInit(): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.CATALOG_TITLE'),
      description: this.translate.instant('META.CATALOG_DESCRIPTION'),
      url: 'https://bluefoxaquarismo.space/catalog',
      type: 'website',
    });

    const query = this.route.snapshot.queryParamMap;
    this.q.set((query.get('q') ?? '').slice(0, 100));
    const type = query.get('type') ?? '';
    this.type.set((ENTRY_KINDS as readonly string[]).includes(type) ? (type as EntryKind) : '');

    this.index
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((entries) => {
        this.entries.set(entries);
        this.loading.set(false);
      });
  }

  setQuery(value: string): void {
    this.q.set(value);
    this.syncUrl();
  }

  setType(type: EntryKind | ''): void {
    this.type.set(type);
    this.syncUrl();
  }

  clear(): void {
    this.q.set('');
    this.type.set('');
    this.syncUrl();
  }

  advancedLink(kind: EntryKind): string | null {
    return ADVANCED[kind] ?? null;
  }

  /** Mantém a busca e a aba na URL sem criar uma entrada nova no histórico a cada letra. */
  private syncUrl(): void {
    const params = new URLSearchParams();
    if (this.q().trim()) params.set('q', this.q().trim());
    if (this.type()) params.set('type', this.type());
    this.location.replaceState(this.location.path().split('?')[0], params.toString());
  }
}
