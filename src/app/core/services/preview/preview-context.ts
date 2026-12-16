import { Injectable, signal } from '@angular/core';

/**
 * Indica que a página aberta é uma prévia de editor (`/admin/preview/...`). Nesse modo os serviços de leitura
 * (artigos, catálogo) enviam o token, para enxergar rascunhos, e não contam visualização. Só a casca da prévia
 * liga e desliga; páginas públicas nunca ficam em prévia.
 */
@Injectable({ providedIn: 'root' })
export class PreviewContext {
  readonly active = signal(false);
}
