import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  /** Pergunta mostrada no modal (já traduzida). */
  message: string;
  /** Texto do botão que confirma (já traduzido): diga a ação, não "OK". */
  confirmLabel: string;
  /** Ação que desfaz algo ou exclui: o botão de confirmar ganha o estilo de alerta. */
  danger?: boolean;
}

/** Pedido que exige um texto (um motivo): o modal mostra o campo e só confirma com o mínimo de caracteres. */
export interface ReasonRequest extends ConfirmRequest {
  /** Rótulo do campo (já traduzido). */
  reasonLabel: string;
  /** Dica sob o campo (já traduzida). */
  reasonHint?: string;
  minLength: number;
  maxLength?: number;
}

interface ConfirmResult {
  ok: boolean;
  reason: string;
}

type PendingRequest = ConfirmRequest & Partial<Pick<ReasonRequest, 'reasonLabel' | 'reasonHint' | 'minLength' | 'maxLength'>> & { resolve: (result: ConfirmResult) => void };

/**
 * Pede confirmação num modal (no lugar do `window.confirm`, que abre a janelinha do navegador).
 * `<app-confirm-dialog>` fica no `app.html` e mostra o pedido atual; a promessa resolve com a escolha.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<PendingRequest | null>(null);

  async ask(request: ConfirmRequest): Promise<boolean> {
    return (await this.open(request)).ok;
  }

  /** Pede um motivo junto da confirmação. Resolve com o texto (sem espaços nas pontas) ou `null` se cancelar. */
  async askReason(request: ReasonRequest): Promise<string | null> {
    const result = await this.open(request);
    return result.ok ? result.reason.trim() : null;
  }

  answer(ok: boolean, reason = ''): void {
    const current = this.request();
    this.request.set(null);
    current?.resolve({ ok, reason });
  }

  private open(request: ConfirmRequest | ReasonRequest): Promise<ConfirmResult> {
    // Um pedido novo cancela o que ainda estiver aberto.
    this.request()?.resolve({ ok: false, reason: '' });
    return new Promise<ConfirmResult>((resolve) => this.request.set({ ...request, resolve }));
  }
}
