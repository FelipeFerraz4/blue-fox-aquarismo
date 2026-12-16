import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { provideTestTranslations } from '../../i18n/testing';
import { WITH_AUTH } from '../../interceptors/with-auth';
import { CatalogService } from '../aquarismo/catalog-service';
import { PreviewContext } from '../preview/preview-context';
import { PostService } from './post';

describe('reading services in editor preview', () => {
  let http: HttpTestingController;
  let preview: PreviewContext;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTestTranslations()] });
    http = TestBed.inject(HttpTestingController);
    preview = TestBed.inject(PreviewContext);
  });
  afterEach(() => http.verify());

  it('reads posts anonymously on the public site', () => {
    TestBed.inject(PostService).getPostBySlug('x').subscribe();
    expect(http.expectOne((r) => r.url.endsWith('/slug/x')).request.context.get(WITH_AUTH)).toBe(false);
  });

  it('sends the token when reading a post in preview, and does not count the view', () => {
    preview.active.set(true);
    const posts = TestBed.inject(PostService);
    posts.getPostBySlug('x').subscribe();
    expect(http.expectOne((r) => r.url.endsWith('/slug/x')).request.context.get(WITH_AUTH)).toBe(true);
    let done = false;
    posts.incrementViews('x').subscribe(() => (done = true));
    http.expectNone((r) => r.url.includes('/views/'));
    expect(done).toBe(true);
  });

  it('counts the view normally outside preview', () => {
    TestBed.inject(PostService).incrementViews('x').subscribe();
    expect(http.expectOne((r) => r.url.endsWith('/views/x')).request.method).toBe('PATCH');
  });

  it('reads the catalogue with the token only in preview', () => {
    const catalog = TestBed.inject(CatalogService);
    catalog.getSpecies('betta-splendens').subscribe();
    expect(http.expectOne((r) => r.url.includes('/species/slug/')).request.context.get(WITH_AUTH)).toBe(false);
    preview.active.set(true);
    catalog.listSpecies().subscribe();
    expect(http.expectOne((r) => r.url.endsWith('/species')).request.context.get(WITH_AUTH)).toBe(true);
  });
});
