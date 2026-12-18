import { isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, PLATFORM_ID, inject, signal, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';

import { CONTENT_MANAGER_ROLES } from '../../../../core/auth/roles.constants';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { AuthService } from '../../../../core/services/auth/auth-service';

/**
 * Menu da conta de quem está logado: Perfil, Painel (editores) e Sair. No computador abre ao passar o mouse, no
 * clique ou pelo teclado; em telas de até 1200 px o botão vira um ícone e o mesmo painel desliza como barra lateral.
 */
@Component({
  selector: 'app-user-menu',
  imports: [LocalizePipe, TranslatePipe, RouterLink, RouterLinkActive],
  templateUrl: './user-menu.html',
  styleUrl: './user-menu.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close(true)',
    '(focusout)': 'onFocusOut($event)',
    '(pointerenter)': 'onHover($event, true)',
    '(pointerleave)': 'onHover($event, false)',
  },
})
export class UserMenu {
  protected readonly auth = inject(AuthService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  readonly open = signal(false);
  /** Aberto só pelo mouse: o primeiro clique no botão fixa o menu em vez de fechá-lo. */
  private openedByHover = false;

  protected readonly name = this.auth.getUserFullName() || this.auth.getUsername() || '';
  protected readonly canManageContent = this.auth.hasAnyRole(CONTENT_MANAGER_ROLES);

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        if (e instanceof NavigationStart) this.close();
      });
  }

  toggle(): void {
    const keep = this.openedByHover;
    this.openedByHover = false;
    this.open.set(keep || !this.open());
  }

  close(focusTrigger = false): void {
    if (!this.open()) return;
    this.open.set(false);
    this.openedByHover = false;
    if (focusTrigger) this.trigger().nativeElement.focus();
  }

  onHover(event: PointerEvent, inside: boolean): void {
    // Toque não tem "passar o mouse", e na barra lateral o passeio do cursor não deve abrir nem fechar nada.
    if (event.pointerType !== 'mouse' || !this.isWide()) return;
    if (!inside) this.close();
    else if (!this.open()) {
      this.open.set(true);
      this.openedByHover = true;
    }
  }

  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) this.close();
  }

  onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  logout(): void {
    this.close();
    this.auth.logout();
  }

  private isWide(): boolean {
    return this.isBrowser && window.matchMedia('(min-width: 1201px)').matches;
  }
}
