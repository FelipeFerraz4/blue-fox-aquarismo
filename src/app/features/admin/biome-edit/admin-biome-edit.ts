import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';

import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService, BiomeTranslationInput } from '../../../core/services/admin/admin-api-service';
import { Biome, Level, Publication, TechLevel } from '../../../shared/model/types/aquarismo';
import { PUBLICATIONS } from '../content/admin-content';

/** Idiomas dos textos: o primeiro é obrigatório, os outros caem no português quando vazios. */
export const TEXT_LANGS = [
  { code: 'pt-BR', label: 'ADMIN.EDITING.TEXTS_PT', required: true },
  { code: 'en', label: 'ADMIN.EDITING.TEXTS_EN', required: false },
  { code: 'es', label: 'ADMIN.EDITING.TEXTS_ES', required: false },
] as const;

/**
 * Edição de um bioma: parâmetros da água, ambiente, imagem e textos em português, inglês e espanhol.
 * Salvar grava direto na API (vale no site na hora); a prévia mostra a página como ela ficará.
 */
@Component({
  selector: 'app-admin-biome-edit',
  imports: [TranslatePipe, LocalizePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-biome-edit.html',
  styleUrls: ['../admin-edit-shared.scss', '../admin-shared.scss'],
})
export class AdminBiomeEdit implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly biome = signal<Biome | null>(null);
  readonly loadError = signal(false);
  readonly saving = signal(false);
  readonly status = signal<{ text: string; ok: boolean } | null>(null);

  readonly publications = PUBLICATIONS;
  readonly langs = TEXT_LANGS;
  readonly levels: Level[] = ['LOW', 'MEDIUM', 'HIGH'];
  readonly techLevels: TechLevel[] = ['LOW', 'HIGH'];

  private text = (required: boolean) =>
    this.fb.group({
      name: ['', required ? Validators.required : []],
      region: [''],
      description: ['', required ? Validators.required : []],
      substrate: [''],
      hardscape: [''],
      plants: [''],
    });

  readonly form = this.fb.group({
    publication: ['DRAFT' as Publication],
    imageUrl: [''],
    tempMinC: [0, [Validators.required, Validators.min(0), Validators.max(40)]],
    tempMaxC: [0, [Validators.required, Validators.min(0), Validators.max(40)]],
    phMin: [0, [Validators.required, Validators.min(0), Validators.max(14)]],
    phMax: [0, [Validators.required, Validators.min(0), Validators.max(14)]],
    ghMin: [null as number | null],
    ghMax: [null as number | null],
    khMin: [null as number | null],
    khMax: [null as number | null],
    current: ['LOW' as Level],
    light: ['MEDIUM' as Level],
    techLevel: ['LOW' as TechLevel],
    texts: this.fb.group({ 'pt-BR': this.text(true), en: this.text(false), es: this.text(false) }),
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    forkJoin(Object.fromEntries(TEXT_LANGS.map((l) => [l.code, this.api.getBiome(slug, l.code)]))).subscribe({
      next: (all) => {
        const base = all['pt-BR'];
        this.biome.set(base);
        const texts = Object.fromEntries(
          TEXT_LANGS.map(({ code }) => {
            const b = all[code];
            // Sem tradução a API devolve o português (fallback): nesse caso o campo fica vazio.
            return [code, b.locale === code ? { name: b.name, region: b.region ?? '', description: b.description, substrate: b.substrate ?? '', hardscape: b.hardscape ?? '', plants: b.plants ?? '' } : {}];
          }),
        );
        this.form.patchValue({ ...base, imageUrl: base.imageUrl ?? '', texts });
      },
      error: () => this.loadError.set(true),
    });
  }

  save(): void {
    const biome = this.biome();
    if (!biome) return;
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.status.set({ text: this.translate.instant('ADMIN.EDITING.REQUIRED_ERROR'), ok: false });
      return;
    }
    if (v.tempMinC > v.tempMaxC || v.phMin > v.phMax || (v.ghMin != null && v.ghMax != null && v.ghMin > v.ghMax) || (v.khMin != null && v.khMax != null && v.khMin > v.khMax)) {
      this.status.set({ text: this.translate.instant('ADMIN.EDITING.RANGE_ERROR'), ok: false });
      return;
    }
    const { texts, imageUrl, ...fields } = v;
    const translations: BiomeTranslationInput[] = TEXT_LANGS.flatMap(({ code, required }) => {
      const t = texts[code];
      return required || (t.name.trim() && t.description.trim()) ? [{ locale: code, ...this.clean(t) }] : [];
    });
    this.saving.set(true);
    this.api
      .updateBiome(biome.id, { ...fields, ghMin: v.ghMin ?? null, ghMax: v.ghMax ?? null, khMin: v.khMin ?? null, khMax: v.khMax ?? null, imageUrl: imageUrl.trim() || null, translations })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.biome.update((b) => (b ? { ...b, publication: updated.publication, imageUrl: updated.imageUrl } : b));
          this.status.set({ text: this.translate.instant('ADMIN.EDITING.SAVED', { status: this.translate.instant('ADMIN.PUBLICATION.' + updated.publication) }), ok: true });
        },
        error: () => {
          this.saving.set(false);
          this.status.set({ text: this.translate.instant('ADMIN.EDITING.SAVE_ERROR'), ok: false });
        },
      });
  }

  /** Remove textos opcionais vazios (a API trata ausente como "sem valor"). */
  private clean(t: { name: string; region: string; description: string; substrate: string; hardscape: string; plants: string }) {
    return {
      name: t.name.trim(),
      description: t.description.trim(),
      ...(t.region.trim() && { region: t.region.trim() }),
      ...(t.substrate.trim() && { substrate: t.substrate.trim() }),
      ...(t.hardscape.trim() && { hardscape: t.hardscape.trim() }),
      ...(t.plants.trim() && { plants: t.plants.trim() }),
    };
  }
}
