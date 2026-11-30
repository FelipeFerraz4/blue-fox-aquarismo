import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
import { WITH_AUTH } from '../../interceptors/with-auth';
import { FeatureService } from './feature-service';

describe('FeatureService', () => {
  let service: FeatureService;
  let http: HttpTestingController;
  const url = `${environment.blogApi.urlBase}api/v1/features`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(FeatureService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('treats everything as off until the flags are loaded', () => {
    expect(service.isOn('catalog')).toBe(false);
  });

  it('loads the flags anonymously and exposes them', () => {
    service.load().subscribe();
    const req = http.expectOne(url);
    expect(req.request.context.get(WITH_AUTH)).toBe(false);
    req.flush({ catalog: true });
    expect(service.isOn('catalog')).toBe(true);
  });

  it('falls back to "all off" when the API does not answer', () => {
    let result: unknown;
    service.load().subscribe((r) => (result = r));
    http.expectOne(url).flush('x', { status: 500, statusText: 'err' });
    expect(result).toEqual({});
    expect(service.isOn('catalog')).toBe(false);
  });

  it('turns a feature on with the editor token and updates the flags', () => {
    service.set('catalog', true).subscribe();
    const req = http.expectOne(`${url}/catalog`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ enabled: true });
    expect(req.request.context.get(WITH_AUTH)).toBe(true);
    req.flush({ catalog: true });
    expect(service.isOn('catalog')).toBe(true);
  });
});
