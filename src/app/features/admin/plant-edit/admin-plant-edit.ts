import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';

import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService, PlantTranslationInput } from '../../../core/services/admin/admin-api-service';
import { Co2Need, Difficulty, Level, Plant, PlantGrowthForm, PlantPlacement, Publication } from '../../../shared/model/types/aquarismo';
import { PLANT_GROWTH_FORMS, PLANT_PLACEMENTS } from '../../pages/plants/plant-catalog/plant-catalog';
import { TEXT_LANGS } from '../biome-edit/admin-biome-edit';
import { PUBLICATIONS } from '../content/admin-content';

/**
 * Edição da ficha de uma planta: situação, imagem, forma, água, cultivo, fontes e textos em português, inglês e
 * espanhol. Salvar grava direto na API; "Marcar como revisada hoje" atualiza a data de revisão.
 */
@Component({
  selector: 'app-admin-plant-edit',
  imports: [TranslatePipe, LocalizePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-plant-edit.html',
  styleUrls: ['../admin-edit-shared.scss', '../admin-shared.scss'],
})
export class AdminPlantEdit implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly item = signal<Plant | null>(null);
  readonly loadError = signal(false);
  readonly saving = signal(false);
  readonly status = signal<{ text: string; ok: boolean } | null>(null);

  readonly publications = PUBLICATIONS;
  readonly langs = TEXT_LANGS;
  readonly growthForms: readonly PlantGrowthForm[] = PLANT_GROWTH_FORMS;
  readonly placements: readonly PlantPlacement[] = PLANT_PLACEMENTS;
  readonly levels: Level[] = ['LOW', 'MEDIUM', 'HIGH'];
  readonly co2Needs: Co2Need[] = ['NOT_NEEDED', 'RECOMMENDED', 'REQUIRED'];
  readonly difficulties: Difficulty[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

  private text = (required: boolean) =>
    this.fb.group({
      commonName: ['', required ? Validators.required : []],
      region: [''],
      description: ['', required ? Validators.required : []],
      careNotes: [''],
    });

  readonly form = this.fb.group({
    publication: ['DRAFT' as Publication],
    markReviewed: [false],
    imageUrl: [''],
    botanicalFamily: [''],
    growthForm: ['STEM' as PlantGrowthForm],
    placement: ['MIDGROUND' as PlantPlacement],
    maxHeightCm: [0, [Validators.required, Validators.min(0.5)]],
    tempMinC: [0, [Validators.required, Validators.min(0), Validators.max(40)]],
    tempMaxC: [0, [Validators.required, Validators.min(0), Validators.max(40)]],
    phMin: [0, [Validators.required, Validators.min(0), Validators.max(14)]],
    phMax: [0, [Validators.required, Validators.min(0), Validators.max(14)]],
    ghMin: [null as number | null],
    ghMax: [null as number | null],
    light: ['MEDIUM' as Level],
    co2: ['NOT_NEEDED' as Co2Need],
    growthRate: ['MEDIUM' as Level],
    difficulty: ['BEGINNER' as Difficulty],
    rootFeeder: [false],
    sources: [''],
    texts: this.fb.group({ 'pt-BR': this.text(true), en: this.text(false), es: this.text(false) }),
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    forkJoin(Object.fromEntries(TEXT_LANGS.map((l) => [l.code, this.api.getPlant(slug, l.code)]))).subscribe({
      next: (all) => {
        const base = all['pt-BR'];
        this.item.set(base);
        const texts = Object.fromEntries(
          TEXT_LANGS.map(({ code }) => {
            const p = all[code];
            // Sem tradução a API devolve o português (fallback): nesse caso o campo fica vazio.
            return [code, p.locale === code ? { commonName: p.commonName, region: p.region ?? '', description: p.description, careNotes: p.careNotes ?? '' } : {}];
          }),
        );
        this.form.patchValue({
          ...base,
          imageUrl: base.imageUrl ?? '',
          botanicalFamily: base.botanicalFamily ?? '',
          markReviewed: false,
          sources: base.sources.join('\n'),
          texts,
        });
      },
      error: () => this.loadError.set(true),
    });
  }

  save(): void {
    const item = this.item();
    if (!item) return;
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.status.set({ text: this.translate.instant('ADMIN.EDITING.REQUIRED_ERROR'), ok: false });
      return;
    }
    if (v.tempMinC > v.tempMaxC || v.phMin > v.phMax || (v.ghMin != null && v.ghMax != null && v.ghMin > v.ghMax)) {
      this.status.set({ text: this.translate.instant('ADMIN.EDITING.RANGE_ERROR'), ok: false });
      return;
    }

    const { texts, imageUrl, botanicalFamily, sources, markReviewed, ...fields } = v;
    const translations: PlantTranslationInput[] = TEXT_LANGS.flatMap(({ code, required }) => {
      const t = texts[code];
      return required || (t.commonName.trim() && t.description.trim())
        ? [
            {
              locale: code,
              commonName: t.commonName.trim(),
              description: t.description.trim(),
              ...(t.region.trim() && { region: t.region.trim() }),
              ...(t.careNotes.trim() && { careNotes: t.careNotes.trim() }),
            },
          ]
        : [];
    });
    this.saving.set(true);
    this.api
      .updatePlant(item.id, {
        ...fields,
        // Vazio = limpar (null), para a correção remover um valor antigo.
        ghMin: v.ghMin ?? null,
        ghMax: v.ghMax ?? null,
        imageUrl: imageUrl.trim() || null,
        botanicalFamily: botanicalFamily.trim() || null,
        sources: sources.split('\n').map((s) => s.trim()).filter(Boolean),
        ...(markReviewed && { lastReviewedAt: new Date().toISOString() }),
        translations,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.item.update((p) => (p ? { ...p, publication: updated.publication, imageUrl: updated.imageUrl } : p));
          this.form.controls.markReviewed.setValue(false);
          this.status.set({ text: this.translate.instant('ADMIN.EDITING.SAVED', { status: this.translate.instant('ADMIN.PUBLICATION.' + updated.publication) }), ok: true });
        },
        error: () => {
          this.saving.set(false);
          this.status.set({ text: this.translate.instant('ADMIN.EDITING.SAVE_ERROR'), ok: false });
        },
      });
  }
}
