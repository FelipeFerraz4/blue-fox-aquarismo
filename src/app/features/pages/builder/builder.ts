import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, OnInit, PLATFORM_ID, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, of, switchMap, tap } from 'rxjs';

import { LanguageService } from '../../../core/i18n/language-service';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { BuilderService } from '../../../core/services/aquarismo/builder-service';
import { CatalogService } from '../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../core/services/feature/feature-service';
import { PreviewContext } from '../../../core/services/preview/preview-context';
import { SeoService } from '../../../core/services/seo/seo-service';
import { Biome, Species } from '../../../shared/model/types/aquarismo';
import { ReportError } from '../../../shared/components/general/report-error/report-error';
import { BuilderReview, FishSex } from '../../../shared/model/types/builder';
import { BUILDER_STEPS, BuilderStore } from './builder-store';

/**
 * "Monte seu aquário": assistente passo a passo (bioma ou peixe → peixes → configuração → aquário → equipamentos →
 * revisão com alertas e PDF). Escopo atual: água doce, baixa tecnologia, hobby. Toda a regra (compatibilidade,
 * volume, lotação, dimensionamento) vem da API: o front só coleta as escolhas e mostra a revisão.
 * Acessível: cada passo é um `fieldset` com `legend` e controles nativos; ao mudar de passo o foco vai para o título
 * e uma região `aria-live` anuncia "Passo X de Y"; avisos têm o nível em texto, não só em cor.
 */
@Component({
  selector: 'app-builder',
  imports: [TranslatePipe, LocalizePipe, RouterLink, ReportError],
  providers: [BuilderStore],
  templateUrl: './builder.html',
  styleUrl: './builder.scss',
})
export class Builder implements OnInit {
  protected readonly store = inject(BuilderStore);
  private readonly catalog = inject(CatalogService);
  private readonly api = inject(BuilderService);
  private readonly seo = inject(SeoService);
  private readonly language = inject(LanguageService);
  protected readonly preview = inject(PreviewContext);
  /** A ficha da planta só existe no site com o interruptor "plants" ligado (ou na prévia de editor). */
  protected readonly features = inject(FeatureService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly steps = BUILDER_STEPS;
  readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  readonly biomes = signal<Biome[]>([]);
  readonly species = signal<Species[]>([]);
  readonly search = signal('');
  readonly restored = signal(false);
  readonly announce = signal('');
  /** Mostra o motivo de não avançar só depois de tentar (o botão não fica desabilitado: leitor de tela precisa alcançá-lo). */
  readonly showBlock = signal(false);

  readonly review = signal<BuilderReview | null>(null);
  readonly reviewLoading = signal(false);
  readonly reviewFailed = signal(false);
  readonly pdfState = signal<'idle' | 'working' | 'limited' | 'unavailable' | 'error'>('idle');

  /** Peixes da lista do passo 2: do bioma escolhido (ou todos), filtrados pela busca. */
  readonly visibleSpecies = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.species().filter((s) => !q || s.commonName.toLowerCase().includes(q) || s.scientificName.toLowerCase().includes(q));
  });
  readonly stepKey = computed(() => BUILDER_STEPS[this.store.step()]);
  /** Alertas que dizem respeito ao tamanho do aquário (passo 4). */
  readonly tankAlerts = computed(() => (this.review()?.alerts ?? []).filter((a) => ['VOLUME_SMALL', 'LENGTH_SHORT', 'OVERSTOCKED', 'OVERSTOCKED_HIGH', 'VOLUME_ASSUMED'].includes(a.code)));
  private focusPending = false;

  constructor() {
    // Persistência do progresso no navegador.
    effect(() => {
      this.store.input();
      this.store.step();
      this.store.mode();
      this.store.biomeSlug();
      this.store.save();
    });

    // Foco no título do passo ao avançar/voltar (não na primeira renderização).
    effect(() => {
      const step = this.store.step();
      if (!this.isBrowser) return;
      this.announce.set(this.translate.instant('BUILDER.STEP_ANNOUNCE', { current: step + 1, total: BUILDER_STEPS.length, title: this.translate.instant('BUILDER.STEPS.' + BUILDER_STEPS[step]) }));
      if (this.focusPending) setTimeout(() => this.heading()?.nativeElement.focus());
      this.focusPending = true;
    });

    // Métricas de uso: início (escolheu por onde começar) e conclusão (chegou à revisão), uma vez por projeto.
    // Prévia de editor não conta. O PDF é contado pelo servidor.
    effect(() => {
      if (!this.isBrowser || this.preview.active() || !this.store.mode() || this.store.startedSent()) return;
      this.store.startedSent.set(true);
      this.api.event('STARTED').subscribe({ error: () => undefined });
    });
    effect(() => {
      const r = this.review();
      if (!this.isBrowser || this.preview.active() || this.stepKey() !== 'review' || !r || this.store.completedSent()) return;
      this.store.completedSent.set(true);
      this.api
        .event('COMPLETED', { ...(r.biome && { biomeSlug: r.biome.slug }), speciesSlugs: r.fish.map((f) => f.slug) })
        .subscribe({ error: () => undefined });
    });

    // Lista de peixes: recarrega quando o bioma muda.
    toObservable(computed(() => (this.store.mode() === 'biome' ? this.store.biomeSlug() : null)))
      .pipe(
        switchMap((biome) => this.catalog.listSpecies({ waterType: 'FRESH', ...(biome && { biome }) }).pipe(catchError(() => of([] as Species[])))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => this.species.set(list));

    // Revisão ao vivo: a cada mudança, depois de uma pausa, pede a revisão à API.
    toObservable(computed(() => (this.store.picks().length ? this.store.input() : null)))
      .pipe(
        debounceTime(350),
        tap((req) => {
          this.reviewLoading.set(!!req);
          this.reviewFailed.set(false);
        }),
        switchMap((req) =>
          req
            ? this.api.review(req).pipe(
                catchError(() => {
                  this.reviewFailed.set(true);
                  return of(null);
                }),
              )
            : of(null),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((review) => {
        this.review.set(review);
        this.reviewLoading.set(false);
      });
  }

  ngOnInit(): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.BUILDER_TITLE'),
      description: this.translate.instant('META.BUILDER_DESCRIPTION'),
      url: 'https://bluefoxaquarismo.space/builder',
      type: 'website',
    });
    this.catalog.listBiomes().pipe(catchError(() => of([] as Biome[]))).subscribe((b) => this.biomes.set(b));
    if (this.store.restore()) this.restored.set(true);
  }

  /** Número no idioma da interface (vírgula decimal e milhar em pt-BR). */
  n(value: number): string {
    return new Intl.NumberFormat(this.language.current(), { maximumFractionDigits: 2 }).format(value);
  }

  // --- navegação
  tryNext(): void {
    if (this.store.canAdvance()) {
      this.showBlock.set(false);
      this.store.next();
    } else {
      this.showBlock.set(true);
    }
  }
  back(): void {
    this.showBlock.set(false);
    this.store.back();
  }

  // --- ações dos controles
  num(event: Event): number | null {
    const v = (event.target as HTMLInputElement).value.replace(',', '.');
    return v.trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v);
  }
  onSex(slug: string, event: Event): void {
    const v = (event.target as HTMLSelectElement).value;
    this.store.setSex(slug, v === 'male' || v === 'female' ? (v as FishSex) : null);
  }
  pick(slug: string): number {
    return this.store.picks().find((p) => p.slug === slug)?.count ?? 1;
  }
  pickSex(slug: string): string {
    return this.store.picks().find((p) => p.slug === slug)?.sex ?? '';
  }
  /** Espécies cujo macho se comporta diferente da fêmea (ex.: Betta): pedem o sexo. */
  needsSex(s: Species): boolean {
    return !!s.maleTemperament && s.maleTemperament !== s.temperament;
  }
  useSuggestedVolume(): void {
    const r = this.review();
    if (r) this.store.volumeL.set(r.tank.suggestedVolumeL);
  }
  restart(): void {
    this.store.reset();
    this.review.set(null);
    this.restored.set(false);
    this.pdfState.set('idle');
  }

  /** Baixa a ficha técnica: pede o PDF à API e dispara o download no navegador. */
  downloadPdf(): void {
    if (!this.isBrowser || this.pdfState() === 'working') return;
    this.pdfState.set('working');
    this.api.pdf(this.store.input()).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = this.translate.instant('BUILDER.PDF_FILENAME');
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        this.pdfState.set('idle');
      },
      error: (e: HttpErrorResponse) => this.pdfState.set(e.status === 429 ? 'limited' : e.status === 503 ? 'unavailable' : 'error'),
    });
  }
}
