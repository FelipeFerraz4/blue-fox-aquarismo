import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { LanguageService } from '../../core/i18n/language-service';
import { adminRoutes, legacyPostsRedirect } from './admin.routes';

describe('admin routes', () => {
  const redirect = (localize: (p: string) => string): string => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: LanguageService, useValue: { localize } }] });
    const tree = TestBed.runInInjectionContext(() => legacyPostsRedirect({} as never)) as UrlTree;
    return TestBed.inject(Router).serializeUrl(tree);
  };

  it('sends the old /admin/posts to the content list filtered by articles', () => {
    expect(redirect((p) => p)).toBe('/admin/content?type=article');
  });

  it('keeps the language prefix when redirecting', () => {
    expect(redirect((p) => `/en${p}`)).toBe('/en/admin/content?type=article');
  });

  it('keeps the old catalog addresses working, with the same slug', () => {
    const panel = adminRoutes.find((r) => r.path === '' && r.children)!.children!;
    expect(panel.find((r) => r.path === 'catalog')?.redirectTo).toBe('content');
    expect(panel.find((r) => r.path === 'catalog/:kind/:slug')?.redirectTo).toBe('content/:kind/:slug');
    expect(panel.some((r) => r.path === 'content')).toBe(true);
    expect(panel.some((r) => r.path === 'posts')).toBe(true);
  });
});
