import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, map, of, switchMap, tap } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Equipment } from '../../../../shared/model/types/aquarismo';
import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { publicArticleSlugs } from '../../articles/articles.routing';

/**
 * Página de um equipamento do catálogo: o que é, para que tamanho de aquário serve e como dimensionar.
 * Só equipamentos publicados respondem (editores veem rascunhos em `/admin/preview/equipment/<slug>`).
 */
@Component({
  selector: 'app-equipment-detail',
  imports: [ImageSrcsetPipe, LocalizePipe, RouterLink, TranslatePipe],
  templateUrl: './equipment-detail.html',
  styleUrls: ['../../catalog-page.scss'],
})
export class EquipmentDetail {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);

  readonly item = signal<Equipment | null>(null);
  readonly loading = signal(true);
  readonly guide = signal<string | null>(null);

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((p) => p.get('slug') ?? ''),
        tap(() => this.loading.set(true)),
        switchMap((slug) => this.catalog.getEquipment(slug).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.item.set(e);
        this.loading.set(false);
        this.guide.set(e?.guideSlug && publicArticleSlugs().includes(e.guideSlug) ? e.guideSlug : null);
        if (e) {
          this.applySeo(e);
          this.catalog.incrementEquipmentViews(e.slug).pipe(catchError(() => of(undefined))).subscribe();
        }
      });
  }

  /** Faixa de volume do aquário em que o equipamento serve; vazio quando não há limite cadastrado. */
  tank(e: Equipment): { key: string; min?: number; max?: number } | null {
    if (e.minVolumeL != null && e.maxVolumeL != null) return { key: 'EQUIPMENT_PAGE.TANK_BETWEEN', min: e.minVolumeL, max: e.maxVolumeL };
    if (e.minVolumeL != null) return { key: 'EQUIPMENT_PAGE.TANK_FROM', min: e.minVolumeL };
    if (e.maxVolumeL != null) return { key: 'EQUIPMENT_PAGE.TANK_UP_TO', max: e.maxVolumeL };
    return null;
  }

  hasSizing(e: Equipment): boolean {
    return e.sizingUnit !== 'NONE' && e.sizingMin != null && e.sizingMax != null;
  }

  private applySeo(e: Equipment): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.EQUIPMENT_TITLE', { name: e.name }),
      description: e.description.length > 155 ? `${e.description.slice(0, 152).trimEnd()}…` : e.description,
      image: e.imageUrl ? `https://bluefoxaquarismo.space/${e.imageUrl}` : undefined,
      url: `https://bluefoxaquarismo.space/equipment/${e.slug}`,
    });
  }
}
