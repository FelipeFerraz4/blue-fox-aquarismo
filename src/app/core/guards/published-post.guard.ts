import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { PostService } from '../services/post/post';

/**
 * Artigos que ainda dependem de aprovação: o texto vive no componente (vai no deploy), então a rota só casa
 * quando o post está publicado no backend. Rascunho = a rota não casa e o `**` mostra "não encontrado" (404 no
 * servidor) para o público, porque a API anônima só devolve publicados. O editor revisa em
 * `/admin/preview/articles/<slug>`. `canMatch`, e não redirect, pelo mesmo motivo do `featureGuard`.
 */
export const publishedPostGuard: CanMatchFn = (route) =>
  inject(PostService)
    .getPostBySlug(route.path ?? '')
    .pipe(
      map(() => true),
      catchError(() => of(false)),
    );
