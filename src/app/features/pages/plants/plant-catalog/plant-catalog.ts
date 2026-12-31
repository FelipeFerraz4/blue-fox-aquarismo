import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, debounceTime, of, startWith, switchMap, tap } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { Plant, PlantFilters } from '../../../../shared/model/types/aquarismo';

/** Campos que ficam no acordeão "Mais filtros". */
const EXTRA_FILTERS = ['light', 'lowTech', 'temperature', 'ph'] as const;

export const PLANT_PLACEMENTS = ['FOREGROUND', 'MIDGROUND', 'BACKGROUND', 'SURFACE'] as const;
export const PLANT_GROWTH_FORMS = ['ROSETTE', 'STEM', 'EPIPHYTE', 'CARPET', 'FLOATING', 'MOSS'] as const;

/**
 * Catálogo de plantas: lista as fichas publicadas e filtra pelos campos do catálogo (a mesma API que o
 * "Monte seu aquário" vai usar). Os filtros viram a query da API; `?placement=` e `?growthForm=` na URL
 * já chegam preenchidos (link "Ver todas" das fichas). Usa o mesmo visual do catálogo de peixes.
 */
@Component({
  selector: 'app-plant-catalog',
  imports: [ReactiveFormsModule, RouterLink, LocalizePipe, ImageSrcsetPipe, TranslatePipe],
  templateUrl: './plant-catalog.html',
  styleUrl: '../../fish/fish-catalog/fish-catalog.scss',
})
export class PlantCatalog implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly placements = PLANT_PLACEMENTS;
  readonly growthForms = PLANT_GROWTH_FORMS;
  readonly plants = signal<Plant[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    q: [''],
    placement: [''],
    growthForm: [''],
    difficulty: [''],
    light: [''],
    lowTech: [false],
    temperature: [''],
    ph: [''],
  });

  ngOnInit(): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.PLANTS_TITLE'),
      description: this.translate.instant('META.PLANTS_DESCRIPTION'),
      url: 'https://bluefoxaquarismo.space/plants',
      type: 'website',
    });

    const query = this.route.snapshot.queryParamMap;
    const pick = (key: string, allowed: readonly string[]) => (allowed.includes(query.get(key) ?? '') ? (query.get(key) as string) : '');
    this.form.patchValue(
      { placement: pick('placement', PLANT_PLACEMENTS), growthForm: pick('growthForm', PLANT_GROWTH_FORMS) },
      { emitEvent: false },
    );

    this.form.valueChanges
      .pipe(
        startWith(this.form.getRawValue()),
        debounceTime(250),
        tap(() => this.loading.set(true)),
        switchMap(() =>
          this.catalog.listPlants(this.filters()).pipe(
            tap(() => this.failed.set(false)),
            catchError(() => {
              this.failed.set(true);
              return of([] as Plant[]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        this.plants.set(list);
        this.loading.set(false);
      });
  }

  get hasFilters(): boolean {
    return Object.values(this.form.getRawValue()).some((v) => v !== '' && v !== false);
  }

  /** Filtros preenchidos dentro do acordeão "Mais filtros" (o resumo mostra quantos, mesmo fechado). */
  get activeExtraFilters(): number {
    const v = this.form.getRawValue();
    return EXTRA_FILTERS.filter((k) => v[k] !== '' && v[k] !== false).length;
  }

  clear(): void {
    this.form.reset();
  }

  /** Valores do formulário → filtros da API (vazio vira ausente; números só se forem válidos). */
  private filters(): PlantFilters {
    const v = this.form.getRawValue();
    const num = (s: string) => (s.trim() !== '' && Number.isFinite(Number(s.replace(',', '.'))) ? Number(s.replace(',', '.')) : undefined);
    return {
      q: v.q.trim() || undefined,
      placement: (v.placement || undefined) as PlantFilters['placement'],
      growthForm: (v.growthForm || undefined) as PlantFilters['growthForm'],
      difficulty: (v.difficulty || undefined) as PlantFilters['difficulty'],
      light: (v.light || undefined) as PlantFilters['light'],
      lowTech: v.lowTech || undefined,
      temperature: num(v.temperature),
      ph: num(v.ph),
    };
  }
}
