import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { LanguageService } from '../../../../core/i18n/language-service';
import { TranslatePipe } from '@ngx-translate/core';
import { Component, DestroyRef, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, forkJoin, of, Subject, switchMap, tap } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { PostService } from '../../../../core/services/post/post';
import { Plant, Species } from '../../../model/types/aquarismo';
import { Post } from '../../../model/types/post';

/** Quantas sugestões de cada grupo o dropdown mostra. */
const ARTICLE_SUGGESTIONS = 4;
const CATALOG_SUGGESTIONS = 3;

interface Suggestions {
  posts: Post[];
  fish: Species[];
  plants: Plant[];
}

const NONE: Suggestions = { posts: [], fish: [], plants: [] };

/**
 * Campo de busca da navbar com dropdown de sugestões (a partir de 2 caracteres): artigos e, quando os
 * interruptores estão ligados, fichas de peixes (catálogo) e de plantas.
 */
@Component({
  selector: 'app-navbar-search',
  imports: [ImageSrcsetPipe, LocalizePipe, TranslatePipe, RouterLink],
  templateUrl: './navbar-search.html',
  styleUrl: './navbar-search.scss',
})
export class NavbarSearch {
  private router = inject(Router);
  private language = inject(LanguageService);
  private postService = inject(PostService);
  private catalog = inject(CatalogService);
  private features = inject(FeatureService);
  private elementRef = inject(ElementRef);
  private destroyRef = inject(DestroyRef);

  searchQuery = signal('');
  searchResults = signal<Post[]>([]);
  fishResults = signal<Species[]>([]);
  plantResults = signal<Plant[]>([]);
  hasResults = computed(() => this.searchResults().length + this.fishResults().length + this.plantResults().length > 0);
  isLoading = signal(false);
  isSearchOpen = signal(false);

  private searchSubject = new Subject<string>();

  constructor() {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap((term) => {
          if (term.trim().length >= 2) {
            this.isLoading.set(true);
          } else {
            this.clearResults();
            this.isLoading.set(false);
          }
        }),
        switchMap((term) => {
          const trimmed = term.trim();
          if (trimmed.length < 2) {
            return of(NONE);
          }
          return this.suggest(trimmed);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (found) => {
          this.searchResults.set(found.posts);
          this.fishResults.set(found.fish);
          this.plantResults.set(found.plants);
          this.isLoading.set(false);
        },
        error: () => {
          this.clearResults();
          this.isLoading.set(false);
        },
      });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.closeSearch();
    }
  }

  onSearchInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);

    if (value.trim().length >= 2) {
      this.isSearchOpen.set(true);
      this.searchSubject.next(value);
    } else {
      this.isSearchOpen.set(false);
      this.clearResults();
    }
  }

  onSearchFocus() {
    if (this.searchQuery().trim().length >= 2) {
      this.isSearchOpen.set(true);
    }
  }

  onSearchSubmit() {
    const query = this.searchQuery().trim();
    if (query) {
      this.closeSearch();
      this.router.navigate([this.language.localize('/search')], { queryParams: { q: query } });
    }
  }

  /** Artigos sempre; peixes e plantas só com o respectivo interruptor ligado. Uma falha num grupo não derruba os outros. */
  private suggest(term: string) {
    return forkJoin({
      posts: this.postService.searchPosts(term, ARTICLE_SUGGESTIONS).pipe(catchError(() => of([] as Post[]))),
      fish: this.features.isOn('catalog')
        ? this.catalog.listSpecies({ q: term, limit: CATALOG_SUGGESTIONS }).pipe(catchError(() => of([] as Species[])))
        : of([] as Species[]),
      plants: this.features.isOn('plants')
        ? this.catalog.listPlants({ q: term, limit: CATALOG_SUGGESTIONS }).pipe(catchError(() => of([] as Plant[])))
        : of([] as Plant[]),
    });
  }

  private clearResults() {
    this.searchResults.set([]);
    this.fishResults.set([]);
    this.plantResults.set([]);
  }

  closeSearch() {
    this.isSearchOpen.set(false);
  }
}
