import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Post } from '../../../shared/model/types/post';
import { withAuth } from '../../interceptors/with-auth';
import { PreviewContext } from '../preview/preview-context';

@Injectable({
  providedIn: 'root',
})
export class PostService {
  private http = inject(HttpClient);
  private preview = inject(PreviewContext);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private postsApiUrl = `${environment.blogApi.urlBase}${environment.blogApi.request.post}`;
  private categoriesApiUrl = `${environment.blogApi.urlBase}${environment.blogApi.request.category}`;

  /**
   * Search for a specific post by its unique slug.
   */
  getPostBySlug(slug: string): Observable<Post> {
    // Em prévia de editor, leva o token para enxergar rascunhos (páginas públicas seguem anônimas).
    return this.http.get<Post>(`${this.postsApiUrl}/slug/${slug}`, this.preview.active() ? { context: withAuth() } : {});
  }

  /**
   * Todos os artigos publicados (a API anônima só devolve os aprovados), no idioma da interface.
   */
  getPublishedPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(this.postsApiUrl);
  }

  /** `fresh` ignora a resposta guardada no HTML pré-renderizado e pergunta à API. */
  private cache(fresh: boolean): { transferCache?: false } {
    return fresh ? { transferCache: false } : {};
  }

  /**
   * Search for the most relevant posts based on a specific criterion (e.g., views, likes, etc.).
   * @param limit The maximum number of relevant posts to retrieve. Default is 4.
   * @returns An Observable emitting an array of the most relevant posts.
   */
  getMostRelevancePost(limit: number = 4, fresh = false): Observable<Post[]> {
    const url = `${environment.blogApi.urlBase}${environment.blogApi.request.post}/most-relevance`;

    // Passa o limite como parâmetro de consulta (?limit=4)
    const params = new HttpParams().set('limit', limit.toString());

    return this.http.get<Post[]>(url, { params, ...this.cache(fresh) });
  }

  /**
   * Finds the most recently published post
   * @returns An Observable emitting the most recently published post.
   */
  getLastPost(): Observable<Post> {
    return this.http.get<Post>(`${this.postsApiUrl}/last-post`);
  }

  /**
   * Finds the latest posts, with an optional limit on the number of posts returned.
   * @param limit The maximum number of latest posts to retrieve. Default is 6.
   * @returns An Observable emitting an array of the latest posts.
   */
  getLatestPosts(limit: number = 6, fresh = false): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsApiUrl}/latest?limit=${limit}`, this.cache(fresh));
  }

  getRecommendedPosts(slug: string): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsApiUrl}/recommended-posts/${slug}`);
  }

  getNextPost(slug: string): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.postsApiUrl}/next-posts/${slug}`);
  }

  incrementViews(slug: string): Observable<void> {
    // Só conta leitura de gente: o pré-render do build e o SSR (inclusive para robôs) não somam visita.
    if (!this.isBrowser) return EMPTY;
    // Prévia de editor não conta como leitura.
    if (this.preview.active()) return of(undefined);
    return this.http.patch<void>(`${this.postsApiUrl}/views/${slug}`, {});
  }

  /**
   * Search posts by text query
   * @param query Search query text
   * @param limit Max number of results (default 5)
   */
  searchPosts(query: string, limit: number = 5): Observable<Post[]> {
    const trimmed = query ? query.trim() : '';
    if (!trimmed) {
      return of([]);
    }
    const params = new HttpParams().set('q', trimmed).set('limit', limit.toString());
    return this.http.get<Post[]>(`${this.postsApiUrl}/search`, { params });
  }
}