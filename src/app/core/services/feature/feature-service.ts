import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { FeatureFlags, FeatureKey } from '../../../shared/model/types/features';
import { withAuth } from '../../interceptors/with-auth';

/**
 * Interruptores das funcionalidades ("colocar no ar"). Leitura pública; escrita só pelo painel.
 * Sem resposta da API, tudo conta como desligado (o seguro: nada novo aparece por engano).
 */
@Injectable({ providedIn: 'root' })
export class FeatureService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.blogApi.urlBase}api/v1/features`;

  readonly flags = signal<Partial<FeatureFlags>>({});

  isOn(key: FeatureKey): boolean {
    return this.flags()[key] === true;
  }

  load(): Observable<Partial<FeatureFlags>> {
    return this.http.get<FeatureFlags>(this.url).pipe(
      catchError(() => of({} as Partial<FeatureFlags>)),
      tap((flags) => this.flags.set(flags)),
    );
  }

  /** Painel: liga ou desliga uma funcionalidade. */
  set(key: FeatureKey, enabled: boolean): Observable<Partial<FeatureFlags>> {
    return this.http.put<FeatureFlags>(`${this.url}/${key}`, { enabled }, { context: withAuth() }).pipe(
      tap((flags) => this.flags.set(flags)),
      map((flags) => flags),
    );
  }
}
