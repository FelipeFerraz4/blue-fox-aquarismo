import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { TranslateService } from '@ngx-translate/core';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { LanguageService } from '../../../../core/i18n/language-service';
import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '@ngx-translate/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  Inject,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Post } from '../../../../shared/model/types/post';
import { Biome, Plant, Species } from '../../../../shared/model/types/aquarismo';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { PostService } from '../../../../core/services/post/post';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { CatalogResults } from './catalog-results/catalog-results';

/** Ignora acentos e caixa: "amazonia" encontra "Amazônia". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Biomas cujo nome ou região contém o termo (são poucos, então o filtro fica no front). */
export function matchBiomes(biomes: Biome[], term: string): Biome[] {
  const q = fold(term.trim());
  if (!q) return [];
  return biomes.filter((b) => fold(`${b.name} ${b.region ?? ''}`).includes(q));
}

interface CatalogMatches {
  species: Species[];
  plants: Plant[];
  biomes: Biome[];
}

const NO_CATALOG: CatalogMatches = { species: [], plants: [], biomes: [] };

@Component({
  selector: 'app-search-result',
  standalone: true,
  imports: [CatalogResults, ImageSrcsetPipe, LocalizePipe, LocalDatePipe, TranslatePipe, CommonModule, RouterModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './search-result.html',
  styleUrl: './search-result.scss',
})
export class SearchResult implements OnInit {
  private readonly translate = inject(TranslateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private language = inject(LanguageService);
  private postService = inject(PostService);
  private catalog = inject(CatalogService);
  private features = inject(FeatureService);
  private searchSub?: Subscription;
  private seo = inject(SeoService);
  private destroyRef = inject(DestroyRef);

  isBrowser: boolean;

  query = signal('');
  posts = signal<Post[]>([]);
  species = signal<Species[]>([]);
  plants = signal<Plant[]>([]);
  biomes = signal<Biome[]>([]);
  /** Artigos + fichas (peixes e plantas) + biomas encontrados. */
  total = computed(() => this.posts().length + this.species().length + this.plants().length + this.biomes().length);
  isLoading = signal(false);
  hasSearched = signal(false);

  popularTags = ['Betta', 'Filtragem', 'Ciclagem', 'pH', 'Aquário', 'Plantas'];

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit(): void {
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const q = (params['q'] || '').trim();
        this.query.set(q);
        if (q) {
          this.executeSearch(q);
        } else {
          this.searchSub?.unsubscribe();
          this.setResults([], NO_CATALOG);
          this.hasSearched.set(false);
          this.seo.updateMetadata({
            title: this.translate.instant('META.SEARCH_TITLE'),
            description: this.translate.instant('META.SEARCH_DESCRIPTION'),
            url: 'https://bluefoxaquarismo.space/search',
          });
        }
      });
  }

  executeSearch(term: string) {
    this.isLoading.set(true);
    this.hasSearched.set(true);

    this.seo.updateMetadata({
      title: this.translate.instant('META.SEARCH_TERM_TITLE', { term }),
      description: this.translate.instant('META.SEARCH_TERM_DESCRIPTION', { term }),
      url: `https://bluefoxaquarismo.space/search?q=${encodeURIComponent(term)}`,
    });

    // Uma busca nova cancela a anterior, para um resultado atrasado não sobrescrever o atual
    this.searchSub?.unsubscribe();
    this.searchSub = forkJoin({
      posts: this.postService.searchPosts(term, 20).pipe(catchError(() => of([] as Post[]))),
      catalog: this.searchCatalog(term),
    }).subscribe(({ posts, catalog }) => {
      this.setResults(posts, catalog);
      this.isLoading.set(false);
    });
  }

  /**
   * Fichas de peixe e biomas publicados (só com o catálogo ligado em /admin/features) e fichas de planta
   * (só com o interruptor "plants" ligado). Cada grupo respeita o próprio interruptor.
   */
  private searchCatalog(term: string) {
    return this.features.load().pipe(
      switchMap((flags) =>
        forkJoin({
          species: flags.catalog === true ? this.catalog.listSpecies({ q: term }).pipe(catchError(() => of([] as Species[]))) : of([] as Species[]),
          plants: flags.plants === true ? this.catalog.listPlants({ q: term }).pipe(catchError(() => of([] as Plant[]))) : of([] as Plant[]),
          biomes:
            flags.catalog === true
              ? this.catalog.listBiomes().pipe(
                  map((all) => matchBiomes(all, term)),
                  catchError(() => of([] as Biome[])),
                )
              : of([] as Biome[]),
        }),
      ),
    );
  }

  private setResults(posts: Post[], catalog: CatalogMatches): void {
    this.posts.set(posts);
    this.species.set(catalog.species);
    this.plants.set(catalog.plants);
    this.biomes.set(catalog.biomes);
  }

  onSearchSubmit(inputVal: string) {
    const trimmed = inputVal.trim();
    if (trimmed) {
      this.router.navigate([this.language.localize('/search')], { queryParams: { q: trimmed } });
    }
  }

  searchTag(tag: string) {
    this.router.navigate([this.language.localize('/search')], { queryParams: { q: tag } });
  }
}
