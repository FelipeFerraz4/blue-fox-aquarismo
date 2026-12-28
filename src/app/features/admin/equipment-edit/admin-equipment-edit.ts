import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';

import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService, EquipmentTranslationInput } from '../../../core/services/admin/admin-api-service';
import { Equipment, EquipmentType, Publication, SizingUnit, TechLevel } from '../../../shared/model/types/aquarismo';
import { EQUIPMENT_TYPES, PUBLICATIONS } from '../content/admin-content';
import { TEXT_LANGS } from '../biome-edit/admin-biome-edit';

/**
 * Edição de um equipamento: tipo, faixa de aquário, regra de dimensionamento, guia, imagem e textos em
 * português, inglês e espanhol. Salvar grava direto na API; a prévia mostra a página como ela ficará.
 */
@Component({
  selector: 'app-admin-equipment-edit',
  imports: [TranslatePipe, LocalizePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-equipment-edit.html',
  styleUrls: ['../admin-edit-shared.scss', '../admin-shared.scss'],
})
export class AdminEquipmentEdit implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly item = signal<Equipment | null>(null);
  readonly loadError = signal(false);
  readonly saving = signal(false);
  readonly status = signal<{ text: string; ok: boolean } | null>(null);

  readonly publications = PUBLICATIONS;
  readonly types = EQUIPMENT_TYPES;
  readonly langs = TEXT_LANGS;
  readonly techLevels: TechLevel[] = ['LOW', 'HIGH'];
  readonly units: SizingUnit[] = ['NONE', 'WATTS_PER_LITER', 'TURNOVER_PER_HOUR', 'KG_PER_LITER'];

  private text = (required: boolean) =>
    this.fb.group({
      name: ['', required ? Validators.required : []],
      description: ['', required ? Validators.required : []],
      sizingNote: [''],
      howItWorks: [''],
      types: [''],
      howToUse: [''],
    });

  readonly form = this.fb.group({
    publication: ['DRAFT' as Publication],
    imageUrl: [''],
    type: ['OTHER' as EquipmentType],
    techLevel: ['LOW' as TechLevel],
    minVolumeL: [null as number | null],
    maxVolumeL: [null as number | null],
    sizingUnit: ['NONE' as SizingUnit],
    sizingMin: [null as number | null],
    sizingMax: [null as number | null],
    guideSlug: [''],
    texts: this.fb.group({ 'pt-BR': this.text(true), en: this.text(false), es: this.text(false) }),
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    forkJoin(Object.fromEntries(TEXT_LANGS.map((l) => [l.code, this.api.getEquipment(slug, l.code)]))).subscribe({
      next: (all) => {
        const base = all['pt-BR'];
        this.item.set(base);
        const texts = Object.fromEntries(
          TEXT_LANGS.map(({ code }) => {
            const e = all[code];
            // Sem tradução a API devolve o português (fallback): nesse caso o campo fica vazio.
            return [code, e.locale === code ? {
                name: e.name,
                description: e.description,
                sizingNote: e.sizingNote ?? '',
                howItWorks: e.howItWorks ?? '',
                types: e.types ?? '',
                howToUse: e.howToUse ?? '',
              } : {}];
          }),
        );
        this.form.patchValue({ ...base, imageUrl: base.imageUrl ?? '', guideSlug: base.guideSlug ?? '', texts });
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
    if (this.inverted(v.minVolumeL, v.maxVolumeL) || this.inverted(v.sizingMin, v.sizingMax)) {
      this.status.set({ text: this.translate.instant('ADMIN.EDITING.RANGE_ERROR'), ok: false });
      return;
    }
    const { texts, imageUrl, guideSlug, ...fields } = v;
    const translations: EquipmentTranslationInput[] = TEXT_LANGS.flatMap(({ code, required }) => {
      const t = texts[code];
      return required || (t.name.trim() && t.description.trim())
        ? [
            {
              locale: code,
              name: t.name.trim(),
              description: t.description.trim(),
              ...(t.sizingNote.trim() && { sizingNote: t.sizingNote.trim() }),
              ...(t.howItWorks.trim() && { howItWorks: t.howItWorks.trim() }),
              ...(t.types.trim() && { types: t.types.trim() }),
              ...(t.howToUse.trim() && { howToUse: t.howToUse.trim() }),
            },
          ]
        : [];
    });
    this.saving.set(true);
    this.api
      .updateEquipment(item.id, { ...fields, imageUrl: imageUrl.trim() || null, guideSlug: guideSlug.trim() || null, translations })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.item.update((e) => (e ? { ...e, publication: updated.publication, imageUrl: updated.imageUrl } : e));
          this.status.set({ text: this.translate.instant('ADMIN.EDITING.SAVED', { status: this.translate.instant('ADMIN.PUBLICATION.' + updated.publication) }), ok: true });
        },
        error: () => {
          this.saving.set(false);
          this.status.set({ text: this.translate.instant('ADMIN.EDITING.SAVE_ERROR'), ok: false });
        },
      });
  }

  private inverted(min: number | null, max: number | null): boolean {
    return min != null && max != null && min > max;
  }
}
