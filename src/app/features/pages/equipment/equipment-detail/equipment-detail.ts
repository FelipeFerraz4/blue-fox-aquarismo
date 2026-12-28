import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, map, of, switchMap, tap } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { PostService } from '../../../../core/services/post/post';
import { ArticleCard } from '../../../../shared/components/post/article-card/article-card';
import { EquipmentCards } from '../../../../shared/components/aquarismo/equipment-cards/equipment-cards';
import { equipmentArticles, relatedEquipment } from '../../../../shared/model/related-content';
import { Equipment } from '../../../../shared/model/types/aquarismo';
import { Post } from '../../../../shared/model/types/post';
import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { publicArticleSlugs } from '../../articles/articles.routing';

/**
 * Página de um equipamento do catálogo: o que é, para que tamanho de aquário serve como funciona, tipos e faixas, como usar passo a passo e como dimensionar, com links para os outros equipamentos.
 * Só equipamentos publicados respondem (editores veem rascunhos em `/admin/preview/equipment/<slug>`).
 */
@Component({
  selector: 'app-equipment-detail',
  imports: [ArticleCard, EquipmentCards, ImageSrcsetPipe, LocalizePipe, RouterLink, TranslatePipe],
  templateUrl: './equipment-detail.html',
  styleUrls: ['../../catalog-page.scss'],
})
export class EquipmentDetail {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly posts = inject(PostService);

  readonly item = signal<Equipment | null>(null);
  readonly loading = signal(true);
  readonly guide = signal<string | null>(null);
  /** Os outros equipamentos publicados, para o leitor seguir de uma ficha para outra. */
  readonly related = signal<Equipment[]>([]);
  /** Artigos publicados ligados ao assunto (nunca rascunho). */
  readonly articles = signal<Post[]>([]);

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
          this.loadRelated(e);
          this.catalog.incrementEquipmentViews(e.slug).pipe(catchError(() => of(undefined))).subscribe();
        }
      });
  }

  /** Depois da ficha, sem atrasá-la: se uma lista falhar, a página só fica sem ela. */
  private loadRelated(e: Equipment): void {
    this.related.set([]);
    this.articles.set([]);
    this.catalog
      .listEquipment()
      .pipe(catchError(() => of([] as Equipment[])))
      .subscribe((all) => this.related.set(relatedEquipment(e, all)));
    this.posts
      .getPublishedPosts()
      .pipe(catchError(() => of([] as Post[])))
      .subscribe((all) => this.articles.set(equipmentArticles(e, all, publicArticleSlugs())));
  }

  /** Divide um texto do catálogo em linhas: um parágrafo, item ou passo em cada uma. */
  lines(text: string | null): string[] {
    return (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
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
