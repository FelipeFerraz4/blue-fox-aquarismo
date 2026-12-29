import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ConfirmService } from '../../../../core/services/confirm/confirm.service';

/** Modal de confirmação (elemento `<dialog>` nativo: foco preso, Esc cancela, fundo inerte). */
@Component({
  selector: 'app-confirm-dialog',
  imports: [TranslatePipe],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el || typeof el.showModal !== 'function') return;
      if (this.confirm.request()) {
        if (!el.open) el.showModal();
      } else if (el.open) el.close();
    });
  }

  /** Esc fecha o `<dialog>` sozinho: conta como cancelar. */
  onCancel(event: Event): void {
    event.preventDefault();
    this.confirm.answer(false);
  }
}
