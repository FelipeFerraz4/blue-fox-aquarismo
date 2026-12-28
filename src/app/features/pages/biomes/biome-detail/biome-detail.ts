import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { catchError, map, of, switchMap, tap } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { PostService } from '../../../../core/services/post/post';
import { ArticleCard } from '../../../../shared/components/post/article-card/article-card';
import { BiomeCards } from '../../../../shared/components/aquarismo/biome-cards/biome-cards';
import { SpeciesCarousel } from '../../../../shared/components/aquarismo/species-carousel/species-carousel';
import { BIOME_GUIDES } from '../../../../shared/model/article-species';
import { biomeArticles, RELATED_LIMIT } from '../../../../shared/model/related-content';
import { Biome } from '../../../../shared/model/types/aquarismo';
import { Post } from '../../../../shared/model/types/post';
import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { publicArticleSlugs } from '../../articles/articles.routing';
import { biomeParagraphs } from './biome-text';

/**
 * Página de um bioma do catálogo: parâmetros da água, substrato, decoração, plantas e os peixes que combinam.
 * Só biomas publicados respondem (editores veem rascunhos em `/admin/preview/biomes/<slug>`).
 */
@Component({
  selector: 'app-biome-detail',
  imports: [ArticleCard, BiomeCards, ImageSrcsetPipe, LocalizePipe, RouterLink, SpeciesCarousel, TranslatePipe],
  templateUrl: './biome-detail.html',
  styleUrls: ['../../catalog-page.scss'],
})
export class BiomeDetail {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly posts = inject(PostService);

  readonly biome = signal<Biome | null>(null);
  readonly loading = signal(true);
  readonly guide = signal<string | null>(null);
  /** Os outros biomas publicados, para o leitor explorar (no máximo 3). */
  readonly otherBiomes = signal<Biome[]>([]);
  /** Artigos publicados ligados ao bioma (nunca rascunho). */
  readonly articles = signal<Post[]>([]);
  /** Textos corridos da água e do ambiente, montados com os parâmetros do bioma. */
  readonly text = computed(() => {
    const b = this.biome();
    return b ? biomeParagraphs(b) : { water: [], setup: [] };
  });

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((p) => p.get('slug') ?? ''),
        tap(() => this.loading.set(true)),
        switchMap((slug) => this.catalog.getBiome(slug).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((b) => {
        this.biome.set(b);
        this.loading.set(false);
        const guide = b ? BIOME_GUIDES[b.slug] : undefined;
        this.guide.set(guide && publicArticleSlugs().includes(guide) ? guide : null);
        if (b) {
          this.applySeo(b);
          this.loadArticles(b);
          this.loadOtherBiomes(b);
          this.catalog.incrementBiomeViews(b.slug).pipe(catchError(() => of(undefined))).subscribe();
        }
      });
  }

  /** Depois da página, sem atrasá-la: se a lista falhar, a página só fica sem os outros biomas. */
  private loadOtherBiomes(b: Biome): void {
    this.otherBiomes.set([]);
    this.catalog
      .listBiomes()
      .pipe(catchError(() => of([] as Biome[])))
      .subscribe((all) => this.otherBiomes.set(all.filter((o) => o.slug !== b.slug).slice(0, RELATED_LIMIT)));
  }

  /** Depois da página, sem atrasá-la: se a lista falhar, a página só fica sem os artigos. */
  private loadArticles(b: Biome): void {
    this.articles.set([]);
    this.posts
      .getPublishedPosts()
      .pipe(catchError(() => of([] as Post[])))
      .subscribe((all) => this.articles.set(biomeArticles(b.slug, all, publicArticleSlugs(), this.guide())));
  }

  private applySeo(b: Biome): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.BIOME_TITLE', { name: b.name }),
      description: b.description.length > 155 ? `${b.description.slice(0, 152).trimEnd()}…` : b.description,
      image: b.imageUrl ? `https://bluefoxaquarismo.space/${b.imageUrl}` : undefined,
      url: `https://bluefoxaquarismo.space/biomes/${b.slug}`,
    });
  }
}
