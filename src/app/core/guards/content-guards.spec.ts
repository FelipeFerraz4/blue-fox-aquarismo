import { TestBed } from '@angular/core/testing';
import { Route, UrlSegment } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { FeatureService } from '../services/feature/feature-service';
import { PostService } from '../services/post/post';
import { featureGuard } from './feature.guard';
import { publishedPostGuard } from './published-post.guard';

const run = (guard: (r: Route, s: UrlSegment[]) => unknown, route: Route = {}) =>
  TestBed.runInInjectionContext(() => guard(route, [])) as Observable<boolean>;

describe('featureGuard', () => {
  const load = jest.fn();

  beforeEach(() => TestBed.configureTestingModule({ providers: [{ provide: FeatureService, useValue: { load } }] }));

  it('lets the route match when the feature is on', (done) => {
    load.mockReturnValue(of({ catalog: true }));
    run(featureGuard('catalog')).subscribe((r) => {
      expect(r).toBe(true);
      done();
    });
  });

  it('does not match while the feature is off, so the public gets "not found" at the same URL', (done) => {
    load.mockReturnValue(of({ catalog: false }));
    run(featureGuard('catalog')).subscribe((r) => {
      expect(r).toBe(false);
      done();
    });
  });

  it('counts a missing flag (API down) as off', (done) => {
    load.mockReturnValue(of({}));
    run(featureGuard('catalog')).subscribe((r) => {
      expect(r).toBe(false);
      done();
    });
  });
});

describe('publishedPostGuard', () => {
  const getPostBySlug = jest.fn();

  beforeEach(() => {
    getPostBySlug.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: PostService, useValue: { getPostBySlug } }] });
  });

  it('matches when the post is published (the anonymous API returns it)', (done) => {
    getPostBySlug.mockReturnValue(of({ slug: 'amazon-biome-aquarium' }));
    run(publishedPostGuard, { path: 'amazon-biome-aquarium' }).subscribe((r) => {
      expect(getPostBySlug).toHaveBeenCalledWith('amazon-biome-aquarium');
      expect(r).toBe(true);
      done();
    });
  });

  it('does not match a draft (the anonymous API answers 404)', (done) => {
    getPostBySlug.mockReturnValue(throwError(() => new Error('404')));
    run(publishedPostGuard, { path: 'amazon-biome-aquarium' }).subscribe((r) => {
      expect(r).toBe(false);
      done();
    });
  });
});
