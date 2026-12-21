import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterLink, UrlTree } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { filter, map } from 'rxjs';

import { LanguageService } from '../../../../core/i18n/language-service';
import { SUPPORTED_LOCALES, SupportedLocale, localeInfo } from '../../../../core/i18n/locales';

/**
 * Seletor de idioma minimalista (navbar): botão compacto com o idioma atual (globo + sigla)
 * que abre um menu com todos os idiomas ativos. Cada item é um link para a MESMA página no outro
 * idioma (/about ↔ /en/about ↔ /es/about), com `hreflang` (buscadores) e `aria-current` no ativo.
 */
@Component({
  selector: 'app-language-switcher',
  imports: [TranslatePipe, RouterLink],
  templateUrl: './language-switcher.html',
  styleUrl: './language-switcher.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close(true)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class LanguageSwitcher {
  protected readonly language = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  protected readonly locales = SUPPORTED_LOCALES;
  protected readonly currentLocale = computed(() => localeInfo(this.language.current()));
  readonly open = signal(false);

  protected readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationStart) this.close();
    });
  }

  toggle(): void {
    this.open.update((v) => !v);
  }

  close(focusTrigger = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (focusTrigger) this.trigger().nativeElement.focus();
  }

  /** UrlTree (e não string) para manter a query, ex.: /search?q=betta → /es/search?q=betta. */
  hrefFor(code: SupportedLocale): UrlTree {
    return this.router.parseUrl(this.language.localize(this.url(), code));
  }

  /** O link já navega; aqui guardamos a preferência e fechamos o menu. */
  select(code: SupportedLocale): void {
    this.language.remember(code);
    this.close();
  }

  protected onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) this.close();
  }
}
