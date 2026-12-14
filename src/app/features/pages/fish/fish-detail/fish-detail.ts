import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, OnDestroy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';

import { LanguageService } from '../../../../core/i18n/language-service';
import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { ReportError } from '../../../../shared/components/general/report-error/report-error';
import { Species } from '../../../../shared/model/types/aquarismo';

/** Artigo de cada bioma do catálogo (slug do bioma → slug do artigo). */
const BIOME_ARTICLES: Record<string, string> = {
  amazonia: 'amazon-biome-aquarium',
  'sudeste-asiatico': 'southeast-asia-biome-aquarium',
  'lagos-africanos': 'african-lakes-biome-aquarium',
};

const JSON_LD_ID = 'species-jsonld';

/**
 * Ficha da espécie: parâmetros em tabela (vindos do catálogo, fonte única dos dados), cuidados,
 * ligação com família e bioma, fontes e data de revisão, e "relatar erro". Só espécies publicadas
 * respondem; as demais caem no estado "não encontrada".
 */
@Component({
  selector: 'app-fish-detail',
  imports: [ImageSrcsetPipe, RouterLink, LocalizePipe, LocalDatePipe, TranslatePipe, ReportError],
  templateUrl: './fish-detail.html',
  styleUrl: './fish-detail.scss',
})
export class FishDetail implements OnDestroy {
  private readonly catalog = inject(CatalogService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);

  readonly species = signal<Species | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((p) => p.get('slug') ?? ''),
        tap(() => {
          this.loading.set(true);
          this.notFound.set(false);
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
        if (s) this.applySeo(s);
        else this.removeJsonLd();
      });
  }

  ngOnDestroy(): void {
    this.removeJsonLd();
  }

  articleOf(biomeSlug: string): string | null {
    return BIOME_ARTICLES[biomeSlug] ?? null;
  }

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
