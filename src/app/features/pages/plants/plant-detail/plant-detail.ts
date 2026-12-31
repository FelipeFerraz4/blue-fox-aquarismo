import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, OnDestroy, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, map, of, shareReplay, switchMap, tap } from 'rxjs';

import { LanguageService } from '../../../../core/i18n/language-service';
import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { PostService } from '../../../../core/services/post/post';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { ArticleCard } from '../../../../shared/components/post/article-card/article-card';
import { ReportError } from '../../../../shared/components/general/report-error/report-error';
import { Plant } from '../../../../shared/model/types/aquarismo';
import { Post } from '../../../../shared/model/types/post';
import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { publicArticleSlugs } from '../../articles/articles.routing';
import { sourceLabel } from '../../fish/fish-detail/fish-detail';
import { plantArticles, plantTraits, plantsLike } from './plant-text';

const JSON_LD_ID = 'plant-jsonld';

/**
 * Ficha da planta: parâmetros em tabela (vindos do catálogo, fonte única dos dados), cuidados, resumo em texto,
 * fontes e data de revisão, outras plantas da mesma posição e "relatar erro". Só plantas publicadas respondem;
 * as demais caem no estado "não encontrada". Usa o mesmo visual da ficha de peixe.
 */
@Component({
  selector: 'app-plant-detail',
  imports: [ImageSrcsetPipe, RouterLink, LocalizePipe, LocalDatePipe, TranslatePipe, ReportError, ArticleCard],
  templateUrl: './plant-detail.html',
  styleUrl: '../../fish/fish-detail/fish-detail.scss',
})
export class PlantDetail implements OnDestroy {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  private readonly posts = inject(PostService);

  readonly sourceLabel = sourceLabel;
  readonly traits = plantTraits;
  readonly plant = signal<Plant | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly related = signal<Post[]>([]);
  readonly others = signal<Plant[]>([]);
  /** Artigos publicados; carregados uma vez, ao mostrar a primeira ficha. */
  private published$?: Observable<Post[]>;

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((p) => p.get('slug') ?? ''),
        tap(() => {
          this.loading.set(true);
          this.notFound.set(false);
          this.related.set([]);
          this.others.set([]);
        }),
        switchMap((slug) =>
          this.catalog.getPlant(slug).pipe(
            catchError(() => {
              this.notFound.set(true);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((p) => {
        this.plant.set(p);
        this.loading.set(false);
        if (p) {
          this.applySeo(p);
          this.catalog.incrementPlantViews(p.slug).pipe(catchError(() => of(undefined))).subscribe();
        } else this.removeJsonLd();
      });

    // Depois da ficha, sem atrasá-la: se a lista falhar, a página só fica sem os relacionados.
    toObservable(this.plant)
      .pipe(
        switchMap((p) => (p ? this.publishedPosts().pipe(map((all) => plantArticles(all, publicArticleSlugs()))) : of([]))),
        takeUntilDestroyed(),
      )
      .subscribe((list) => this.related.set(list));

    toObservable(this.plant)
      .pipe(
        switchMap((p) =>
          p ? this.catalog.listPlants({ placement: p.placement }).pipe(map((all) => plantsLike(p, all)), catchError(() => of([] as Plant[]))) : of([] as Plant[]),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((list) => this.others.set(list));
  }

  private publishedPosts(): Observable<Post[]> {
    this.published$ ??= this.posts.getPublishedPosts().pipe(
      catchError(() => of([] as Post[])),
      shareReplay(1),
    );
    return this.published$;
  }

  ngOnDestroy(): void {
    this.removeJsonLd();
  }

  private applySeo(p: Plant): void {
    const description = p.description.length > 155 ? `${p.description.slice(0, 152).trimEnd()}…` : p.description;
    this.seo.updateMetadata({
      title: this.translate.instant('META.PLANT_DETAIL_TITLE', { name: p.commonName, scientific: p.scientificName }),
      description,
      image: p.imageUrl ? `https://bluefoxaquarismo.space/${p.imageUrl}` : undefined,
      url: `https://bluefoxaquarismo.space/plants/${p.slug}`,
      type: 'article',
    });
    this.setJsonLd(p, description);
  }

  /** schema.org `Taxon`: nome científico, nomes populares e família botânica. Entra no HTML renderizado no servidor. */
  private setJsonLd(p: Plant, description: string): void {
    this.removeJsonLd();
    const data: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Taxon',
      name: p.scientificName,
      alternateName: [p.commonName, ...p.otherNames],
      taxonRank: 'species',
      description,
      inLanguage: this.language.current(),
    };
    if (p.botanicalFamily) data['parentTaxon'] = { '@type': 'Taxon', name: p.botanicalFamily, taxonRank: 'family' };
    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.id = JSON_LD_ID;
    // `<` escapado: nenhum texto do catálogo consegue fechar a tag <script>.
    script.text = JSON.stringify(data).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }

  private removeJsonLd(): void {
    this.document.getElementById(JSON_LD_ID)?.remove();
  }
}
