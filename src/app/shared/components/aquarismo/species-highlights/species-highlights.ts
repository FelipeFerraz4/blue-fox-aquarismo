import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, OnInit, PLATFORM_ID, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { ImageSrcsetPipe } from '../../../pipes/image-srcset.pipe';
import { BIOME_GUIDES, FAMILY_ARTICLES, SPECIES_ARTICLES } from '../../../model/article-species';
import { Species, SpeciesFilters } from '../../../model/types/aquarismo';

/** `recent` e `viewed`: listas do catálogo; `related`: fichas ligadas ao artigo aberto. */
export type HighlightRow = 'recent' | 'viewed' | 'related';

const TITLES: Record<HighlightRow, string> = {
  recent: 'FISH.HIGHLIGHT_RECENT',
  viewed: 'FISH.HIGHLIGHT_VIEWED',
  related: 'FISH.HIGHLIGHT_RELATED',
};

const LIMIT = 4;

/**
 * Linhas de fichas de peixes para a home e o fim dos artigos. Só busca no navegador (a home é pré-renderizada
 * e ficaria com a lista do dia do build) e só com o catálogo ligado; sem fichas, não aparece nada.
 */
@Component({
  selector: 'app-species-highlights',
  imports: [RouterLink, LocalizePipe, TranslatePipe, ImageSrcsetPipe],
  templateUrl: './species-highlights.html',
  styleUrl: './species-highlights.scss',
})
export class SpeciesHighlights implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly features = inject(FeatureService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly rows = input.required<HighlightRow[]>();
  /** Título da seção; sem ele, só os títulos das linhas. */
  readonly heading = input<string | null>(null);

  readonly lists = signal<{ row: HighlightRow; title: string; fish: Species[] }[]>([]);

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.features
      .load()
      .pipe(
        switchMap((flags) => (flags.catalog ? this.load() : of([]))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lists) => this.lists.set(lists));
  }

  private load() {
    const rows = this.rows();
    const slug = this.router.url.split(/[?#]/)[0].split('/').pop() ?? '';
    // Nos artigos, "últimas fichas" não repete as que já aparecem como relacionadas.
    const needsRelated = rows.includes('related') || rows.includes('recent');
    return forkJoin({
      related: needsRelated ? this.related(slug) : of([] as Species[]),
      recent: rows.includes('recent') || rows.includes('viewed') ? this.list({ sort: 'recent', limit: 2 * LIMIT }) : of([] as Species[]),
      viewed: rows.includes('viewed') ? this.list({ sort: 'views', limit: LIMIT }) : of([] as Species[]),
    }).pipe(
      map(({ related, recent, viewed }) => {
        const shown = new Set(related.map((f) => f.id));
        const latest = recent.filter((f) => !shown.has(f.id)).slice(0, LIMIT);
        const fish: Record<HighlightRow, Species[]> = {
          related: related.slice(0, LIMIT),
          recent: latest,
          // "Mais vistos" só conta fichas já lidas e some enquanto apenas repetiria a linha de cima.
          viewed: viewed.filter((f) => f.views > 0),
        };
        if (rows.includes('recent') && fish.viewed.every((f) => latest.some((l) => l.id === f.id))) fish.viewed = [];
        return rows.map((row) => ({ row, title: TITLES[row], fish: fish[row] })).filter((l) => l.fish.length);
      }),
    );
  }

  /** Fichas do assunto do artigo: a própria espécie, a família ou o bioma do guia. */
  private related(article: string): Observable<Species[]> {
    const keyOf = (map: Record<string, string>) => Object.keys(map).find((k) => map[k] === article);
    const species = keyOf(SPECIES_ARTICLES);
    if (species) {
      return this.catalog.getSpecies(species).pipe(
        map((s) => [s]),
        catchError(() => of([] as Species[])),
      );
    }
    const family = keyOf(FAMILY_ARTICLES);
    if (family) return this.list({ family });
    const biome = keyOf(BIOME_GUIDES);
    return biome ? this.list({ biome }) : of([]);
  }

  private list(filters: SpeciesFilters): Observable<Species[]> {
    return this.catalog.listSpecies(filters).pipe(catchError(() => of([] as Species[])));
  }
}
