import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ConfirmService } from '../../../core/services/confirm/confirm.service';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { FeatureService } from '../../../core/services/feature/feature-service';
import { FeatureKey } from '../../../shared/model/types/features';

/** Funcionalidades que podem ser colocadas no ar (a chave vira texto em ADMIN.FEATURES.ITEM.<CHAVE>). */
export const FEATURES: { key: FeatureKey; preview: string }[] = [
  { key: 'catalog', preview: '/admin/preview/fish' },
  { key: 'builder', preview: '/admin/preview/builder' },
  { key: 'plants', preview: '/admin/preview/plants' },
];

/**
 * "Colocar no ar": o código das funcionalidades novas sobe escondido do público e um editor liga cada uma aqui,
 * quando quiser. Desligada, a rota e o link somem do site (dá "não encontrado"); editores veem em prévia.
 */
@Component({
  selector: 'app-admin-features',
  imports: [TranslatePipe, LocalizePipe, RouterLink],
  templateUrl: './admin-features.html',
  styleUrls: ['./admin-features.scss', '../admin-shared.scss'],
})
export class AdminFeatures implements OnInit {
  private readonly features = inject(FeatureService);
  private readonly translate = inject(TranslateService);
  private readonly confirm = inject(ConfirmService);

  readonly items = FEATURES;
  readonly flags = this.features.flags;
  readonly loaded = signal(false);
  readonly busy = signal<FeatureKey | null>(null);
  readonly status = signal<{ text: string; ok: boolean } | null>(null);

  ngOnInit(): void {
    this.features.load().subscribe(() => this.loaded.set(true));
  }

  isOn(key: FeatureKey): boolean {
    return this.flags()[key] === true;
  }

  async toggle(key: FeatureKey): Promise<void> {
    const enabled = !this.isOn(key);
    const name = this.translate.instant('ADMIN.FEATURES.ITEM.' + key + '.NAME');
    if (enabled) {
      const ok = await this.confirm.ask({
        message: this.translate.instant('ADMIN.FEATURES.CONFIRM_ON', { name }),
        confirmLabel: this.translate.instant('CONFIRM.PUT_LIVE'),
      });
      if (!ok) return;
    }
    this.busy.set(key);
    this.features.set(key, enabled).subscribe({
      next: () => {
        this.busy.set(null);
        this.status.set({ text: this.translate.instant(enabled ? 'ADMIN.FEATURES.DONE_ON' : 'ADMIN.FEATURES.DONE_OFF', { name }), ok: true });
      },
      error: () => {
        this.busy.set(null);
        this.status.set({ text: this.translate.instant('ADMIN.FEATURES.ERROR', { name }), ok: false });
      },
    });
  }
}
