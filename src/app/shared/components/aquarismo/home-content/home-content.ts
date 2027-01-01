import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, ElementRef, HostListener, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageService } from '../../../../core/i18n/language-service';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { CatalogIndex } from '../../../../core/services/aquarismo/catalog-index';
import { CatalogEntry, EntryKind, fold, filterEntries, highlights, sortByKindAndName } from '../../../model/catalog-entries';
import { ImageSrcsetPipe } from '../../../pipes/image-srcset.pipe';

/** Tipos que ganham uma subseção na home (artigos já têm as suas seções). */
const SECTION_KINDS: EntryKind[] = ['fish', 'plant', 'biome', 'equipment'];
const CARDS = 4;
const SUGGESTIONS = 6;

/**
 * Seção "Conteúdo" da home: busca com sugestões enquanto digita (o botão leva ao catálogo geral, `/catalog?q=`) e
 * uma subseção por tipo (peixes, plantas, biomas e equipamentos) com os itens mais vistos. Só busca no navegador
 * (a home é pré-renderizada e ficaria com a lista do dia do build); sem nada publicado, não aparece.
 */
@Component({
  selector: 'app-home-content',
  imports: [RouterLink, LocalizePipe, TranslatePipe, ImageSrcsetPipe],
  templateUrl: './home-content.html',
  styleUrl: './home-content.scss',
})
export class HomeContent implements OnInit {
  private readonly index = inject(CatalogIndex);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly host = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly entries = signal<CatalogEntry[]>([]);
  readonly query = signal('');
  readonly open = signal(false);

  /** Subseções com itens, cada uma com os destaques do tipo. */
  readonly sections = computed(() =>
    SECTION_KINDS.map((kind) => ({ kind, items: highlights(this.entries().filter((e) => e.kind === kind), CARDS) })).filter((s) => s.items.length),
  );

  /** Sugestões a partir de 2 letras: as que começam pelo que foi digitado vêm primeiro, depois por tipo e nome. */
  readonly suggestions = computed(() => {
    const q = fold(this.query());
    if (q.length < 2) return [];
    const startsWith = (e: CatalogEntry) => (fold(e.title).startsWith(q) ? 0 : 1);
    return sortByKindAndName(filterEntries(this.entries(), q))
      .sort((a, b) => startsWith(a) - startsWith(b))
      .slice(0, SUGGESTIONS);
  });

  ngOnInit(): void {
    if (!this.isBrowser) return;
    this.index
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((entries) => this.entries.set(entries));
  }

  onInput(value: string): void {
    this.query.set(value);
    this.open.set(fold(value).length >= 2);
  }

  /** Enter ou o botão: vai para o catálogo geral com a busca (vazia, abre o catálogo inteiro). */
  search(): void {
    const q = this.query().trim();
    this.open.set(false);
    this.router.navigate([this.language.localize('/catalog')], { queryParams: q ? { q } : {} });
  }

  close(): void {
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target)) this.close();
  }
}
