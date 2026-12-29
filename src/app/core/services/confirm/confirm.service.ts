import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  /** Pergunta mostrada no modal (já traduzida). */
  message: string;
  /** Texto do botão que confirma (já traduzido): diga a ação, não "OK". */
  confirmLabel: string;
  /** Ação que desfaz algo ou exclui: o botão de confirmar ganha o estilo de alerta. */
  danger?: boolean;
}

/**
 * Pede confirmação num modal (no lugar do `window.confirm`, que abre a janelinha do navegador).
 * `<app-confirm-dialog>` fica no `app.html` e mostra o pedido atual; a promessa resolve com a escolha.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<(ConfirmRequest & { resolve: (ok: boolean) => void }) | null>(null);

  ask(request: ConfirmRequest): Promise<boolean> {
    // Um pedido novo cancela o que ainda estiver aberto.
    this.request()?.resolve(false);
    return new Promise<boolean>((resolve) => this.request.set({ ...request, resolve }));
  }

  answer(ok: boolean): void {
    const current = this.request();
    this.request.set(null);
    current?.resolve(ok);
  }
}
