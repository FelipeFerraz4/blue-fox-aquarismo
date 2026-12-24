import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, OnDestroy, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap, tap } from 'rxjs';

import { LanguageService } from '../../../../core/i18n/language-service';
import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { ReportError } from '../../../../shared/components/general/report-error/report-error';
import { PostService } from '../../../../core/services/post/post';
import { Species, SpeciesFilters } from '../../../../shared/model/types/aquarismo';
import { ArticleCard } from '../../../../shared/components/post/article-card/article-card';
import { Post } from '../../../../shared/model/types/post';
import { publicArticleSlugs } from '../../articles/articles.routing';
import { careParagraphs } from './care-text';
import { relatedArticles } from './related-articles';
import { SeeAlsoGroup, seeAlsoGroups } from './see-also';

/** Artigo de cada bioma do catálogo (slug do bioma → slug do artigo). */
export const BIOME_ARTICLES: Record<string, string> = {
  amazonia: 'amazon-biome-aquarium',
  'sudeste-asiatico': 'southeast-asia-biome-aquarium',
  'lagos-africanos': 'african-lakes-biome-aquarium',
};

const JSON_LD_ID = 'species-jsonld';

/** Nome de exibição das fontes mais usadas no catálogo; as demais mostram o domínio. */
const SOURCE_NAMES: Record<string, string> = {
  'seriouslyfish.com': 'Seriously Fish',
  'fishbase.se': 'FishBase',
  'fishbase.org': 'FishBase',
};

/** Rótulo curto de uma fonte: nome conhecido, senão o domínio sem "www.", senão a própria URL. */
export function sourceLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return SOURCE_NAMES[host] ?? host;
  } catch {
    return url;
  }
}

/**
 * Ficha da espécie: parâmetros em tabela (vindos do catálogo, fonte única dos dados), cuidados,
 * ligação com família e bioma, fontes e data de revisão, e "relatar erro". Só espécies publicadas
 * respondem; as demais caem no estado "não encontrada".
 */
@Component({
  selector: 'app-fish-detail',
  imports: [ImageSrcsetPipe, RouterLink, LocalizePipe, LocalDatePipe, TranslatePipe, ReportError, ArticleCard],
  templateUrl: './fish-detail.html',
  styleUrl: './fish-detail.scss',
})
export class FishDetail implements OnDestroy {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  private readonly posts = inject(PostService);

  readonly careText = careParagraphs;
  readonly species = signal<Species | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly related = signal<Post[]>([]);
  readonly seeAlso = signal<SeeAlsoGroup[]>([]);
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
          this.seeAlso.set([]);
        }),
        switchMap((slug) =>
          this.catalog.getSpecies(slug).pipe(
            catchError(() => {
              this.notFound.set(true);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((s) => {
        this.species.set(s);
        this.loading.set(false);
        if (s) {
          this.applySeo(s);
          this.catalog.incrementViews(s.slug).pipe(catchError(() => of(undefined))).subscribe();
        } else this.removeJsonLd();
      });

    // Depois da ficha, sem atrasá-la: se a lista falhar, a página só fica sem os relacionados.
    toObservable(this.species)
      .pipe(
        switchMap((s) =>
          s ? this.publishedPosts().pipe(map((all) => relatedArticles(s, all, publicArticleSlugs()))) : of([]),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((list) => this.related.set(list));

    toObservable(this.species)
      .pipe(
        switchMap((s) =>
          s
            ? forkJoin([
                this.speciesBy(s.family ? { family: s.family.slug } : null),
                this.speciesBy(s.biomes[0] ? { biome: s.biomes[0].slug } : null),
              ]).pipe(map(([family, biome]) => seeAlsoGroups(s, family, biome)))
            : of([]),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((groups) => this.seeAlso.set(groups));
  }

  private speciesBy(filters: SpeciesFilters | null): Observable<Species[]> {
    return filters ? this.catalog.listSpecies(filters).pipe(catchError(() => of([] as Species[]))) : of([]);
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

  articleOf(biomeSlug: string): string | null {
    return BIOME_ARTICLES[biomeSlug] ?? null;
  }

  readonly sourceLabel = sourceLabel;

  /** Temperamento do macho quando difere do da fêmea (ex.: Betta). */
  hasMaleDifference(s: Species): boolean {
    return !!s.maleTemperament && s.maleTemperament !== s.temperament;
  }

  private applySeo(s: Species): void {
    const description = s.description.length > 155 ? `${s.description.slice(0, 152).trimEnd()}…` : s.description;
    this.seo.updateMetadata({
      title: this.translate.instant('META.FISH_DETAIL_TITLE', { name: s.commonName, scientific: s.scientificName }),
      description,
      image: s.imageUrl ? `https://bluefoxaquarismo.space/${s.imageUrl}` : undefined,
      url: `https://bluefoxaquarismo.space/fish/${s.slug}`,
      type: 'article',
    });
    this.setJsonLd(s, description);
  }

  /** schema.org `Taxon`: nome científico, nomes populares e família. Entra no HTML renderizado no servidor. */
  private setJsonLd(s: Species, description: string): void {
    this.removeJsonLd();
    const data: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Taxon',
      name: s.scientificName,
      alternateName: [s.commonName, ...s.otherNames],
      taxonRank: 'species',
      description,
      inLanguage: this.language.current(),
    };
    if (s.family) data['parentTaxon'] = { '@type': 'Taxon', name: s.family.scientificName, taxonRank: 'family' };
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
