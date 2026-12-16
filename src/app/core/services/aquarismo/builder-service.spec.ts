import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { provideTestTranslations } from '../../i18n/testing';
import { WITH_AUTH } from '../../interceptors/with-auth';
import { PreviewContext } from '../preview/preview-context';
import { BuilderService } from './builder-service';

describe('BuilderService', () => {
  let service: BuilderService;
  let http: HttpTestingController;
  const base = `${environment.blogApi.urlBase}${environment.blogApi.request.aquarismo}/assembly`;
  const input = { species: [{ slug: 'danio-rerio', count: 6 }], volumeL: 100 };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTestTranslations()] });
    service = TestBed.inject(BuilderService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('posts the project to the review with the interface language, anonymously', () => {
    service.review(input).subscribe();
    const req = http.expectOne((r) => r.url === `${base}/review`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(input);
    expect(req.request.params.get('lang')).toBe('pt-BR');
    expect(req.request.context.get(WITH_AUTH)).toBe(false);
    req.flush({});
  });

  it('asks for the PDF as a blob', () => {
    let result: Blob | undefined;
    service.pdf(input).subscribe((b) => (result = b));
    const req = http.expectOne((r) => r.url === `${base}/pdf`);
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']));
    expect(result?.size).toBe(4);
  });

  it('posts a metrics event without any personal data', () => {
    service.event('COMPLETED', { biomeSlug: 'amazonia', speciesSlugs: ['danio-rerio'] }).subscribe();
    const req = http.expectOne((r) => r.url === `${base}/events`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ type: 'COMPLETED', biomeSlug: 'amazonia', speciesSlugs: ['danio-rerio'] });
    expect(req.request.context.get(WITH_AUTH)).toBe(false);
    req.flush(null);
  });

  it('sends the editor token only in preview', () => {
    TestBed.inject(PreviewContext).active.set(true);
    service.review(input).subscribe();
    expect(http.expectOne((r) => r.url === `${base}/review`).request.context.get(WITH_AUTH)).toBe(true);
  });
});
