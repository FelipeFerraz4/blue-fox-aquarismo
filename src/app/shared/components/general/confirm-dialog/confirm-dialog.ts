import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ConfirmService } from '../../../../core/services/confirm/confirm.service';

/** Modal de confirmação (elemento `<dialog>` nativo: foco preso, Esc cancela, fundo inerte). Com `askReason`, mostra um campo de motivo. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly reason = signal('');
  /** Sem campo de motivo, sempre pode confirmar; com ele, só depois do mínimo de caracteres. */
  protected readonly canConfirm = computed(() => {
    const r = this.confirm.request();
    return !r || r.minLength === undefined || this.reason().trim().length >= r.minLength;
  });

  constructor() {
    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el || typeof el.showModal !== 'function') return;
      if (this.confirm.request()) {
        if (!el.open) el.showModal();
      } else if (el.open) el.close();
    });
    // Cada pedido começa com o campo vazio.
    effect(() => {
      this.confirm.request();
      this.reason.set('');
    });
  }

  /** Esc fecha o `<dialog>` sozinho: conta como cancelar. */
  onCancel(event: Event): void {
    event.preventDefault();
    this.confirm.answer(false);
  }

  submit(): void {
    if (this.canConfirm()) this.confirm.answer(true, this.reason());
  }

  typed(event: Event): void {
    this.reason.set((event.target as HTMLTextAreaElement).value);
  }
}
