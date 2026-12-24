import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, debounceTime, of, startWith, switchMap, tap } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Biome, Family, Species, SpeciesFilters } from '../../../../shared/model/types/aquarismo';

/**
 * Catálogo de peixes: lista as espécies publicadas e filtra pelos campos estruturados do catálogo
 * (a mesma API que a ferramenta "Monte seu aquário" vai usar). Os filtros viram a query da API;
 * `?family=` e `?biome=` na URL já chegam preenchidos (links das fichas e dos artigos).
 * Busca, família, bioma e dificuldade ficam à vista; os demais filtros, no acordeão "Mais filtros".
 */
/** Campos que ficam no acordeão "Mais filtros". */
const EXTRA_FILTERS = ['temperament', 'layer', 'volume', 'temperature', 'ph'] as const;

@Component({
  selector: 'app-fish-catalog',
  imports: [ReactiveFormsModule, RouterLink, LocalizePipe, ImageSrcsetPipe, TranslatePipe],
  templateUrl: './fish-catalog.html',
  styleUrl: './fish-catalog.scss',
})
export class FishCatalog implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly species = signal<Species[]>([]);
  readonly families = signal<Family[]>([]);
  readonly biomes = signal<Biome[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    q: [''],
    family: [''],
    biome: [''],
    temperament: [''],
    difficulty: [''],
    layer: [''],
    temperature: [''],
    ph: [''],
    volume: [''],
  });

  ngOnInit(): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.FISH_TITLE'),
      description: this.translate.instant('META.FISH_DESCRIPTION'),
      url: 'https://bluefoxaquarismo.space/fish',
      type: 'website',
    });

    const query = this.route.snapshot.queryParamMap;
    this.form.patchValue({ family: query.get('family') ?? '', biome: query.get('biome') ?? '' }, { emitEvent: false });

    this.catalog.listFamilies().pipe(catchError(() => of([] as Family[]))).subscribe((f) => this.families.set(f));
    this.catalog.listBiomes().pipe(catchError(() => of([] as Biome[]))).subscribe((b) => this.biomes.set(b));

    this.form.valueChanges
      .pipe(
        startWith(this.form.getRawValue()),
        debounceTime(250),
        tap(() => this.loading.set(true)),
        switchMap(() =>
          this.catalog.listSpecies(this.filters()).pipe(
            tap(() => this.failed.set(false)),
            catchError(() => {
              this.failed.set(true);
              return of([] as Species[]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        this.species.set(list);
        this.loading.set(false);
      });
  }

  get hasFilters(): boolean {
    return Object.values(this.form.getRawValue()).some((v) => v !== '');
  }

  /** Filtros preenchidos dentro do acordeão "Mais filtros" (o resumo mostra quantos, mesmo fechado). */
  get activeExtraFilters(): number {
    const v = this.form.getRawValue();
    return EXTRA_FILTERS.filter((k) => v[k] !== '').length;
  }

  clear(): void {
    this.form.reset();
  }

  /** Valores do formulário → filtros da API (vazio vira ausente; números só se forem válidos). */
  private filters(): SpeciesFilters {
    const v = this.form.getRawValue();
    const num = (s: string) => (s.trim() !== '' && Number.isFinite(Number(s.replace(',', '.'))) ? Number(s.replace(',', '.')) : undefined);
    return {
      q: v.q.trim() || undefined,
      family: v.family || undefined,
      biome: v.biome || undefined,
      temperament: (v.temperament || undefined) as SpeciesFilters['temperament'],
      difficulty: (v.difficulty || undefined) as SpeciesFilters['difficulty'],
      layer: (v.layer || undefined) as SpeciesFilters['layer'],
      temperature: num(v.temperature),
      ph: num(v.ph),
      volume: num(v.volume),
    };
  }
}
