import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { BuilderInput, BuilderReview } from '../../../shared/model/types/builder';
import { LanguageService } from '../../i18n/language-service';
import { withAuth } from '../../interceptors/with-auth';
import { PreviewContext } from '../preview/preview-context';

/**
 * Cliente da ferramenta "Monte seu aquário": revisão do projeto e PDF (blog-api, `v1/aquarismo/assembly`).
 * Anônimo no site público; na prévia de editor leva o token (para usar espécies ainda não publicadas).
 */
@Injectable({ providedIn: 'root' })
export class BuilderService {
  private http = inject(HttpClient);
  private language = inject(LanguageService);
  private preview = inject(PreviewContext);
  private baseUrl = `${environment.blogApi.urlBase}${environment.blogApi.request.aquarismo}/assembly`;

  review(input: BuilderInput): Observable<BuilderReview> {
    return this.http.post<BuilderReview>(`${this.baseUrl}/review`, input, this.options());
  }

  /** Ficha técnica em PDF (blob). Pode responder 429 (limite de uso) ou 503 (serviço de PDF fora do ar). */
  pdf(input: BuilderInput): Observable<Blob> {
    return this.http.post(`${this.baseUrl}/pdf`, input, { ...this.options(), responseType: 'blob' });
  }

  /**
   * Métrica de uso (sem dados pessoais): "STARTED" ao escolher por onde começar e "COMPLETED" ao chegar à revisão.
   * Dispara e esquece: falha de rede não pode atrapalhar o leitor. O PDF é contado pelo servidor.
   */
  event(type: 'STARTED' | 'COMPLETED', data: { biomeSlug?: string; speciesSlugs?: string[] } = {}): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/events`, { type, ...data });
  }

  private options(): { params: HttpParams; context?: HttpContext } {
    const params = new HttpParams().set('lang', this.language.current());
    return this.preview.active() ? { params, context: withAuth() } : { params };
  }
}
