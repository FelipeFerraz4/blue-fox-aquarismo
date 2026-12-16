import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';

import { FeatureService } from '../../../../core/services/feature/feature-service';
import { PostService } from '../../../../core/services/post/post';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Post } from '../../../../shared/model/types/post';
import { ArticlesIndex, group } from './articles-index';

const post = (slug: string, categoryName: string): Post =>
  ({ id: slug, slug, title: `Título ${slug}`, description: `Descrição ${slug}`, readingTime: '4 min', categoryName }) as Post;

describe('group', () => {
  it('groups by category keeping the API order', () => {
    const groups = group([post('a', 'Biomas'), post('b', 'Guias'), post('c', 'Biomas')]);
    expect(groups.map((g) => g.category)).toEqual(['Biomas', 'Guias']);
    expect(groups[0].posts.map((p) => p.slug)).toEqual(['a', 'c']);
  });
});

describe('ArticlesIndex', () => {
  let spectator: Spectator<ArticlesIndex>;
  const getPublishedPosts = jest.fn();
  const catalog = signal<Record<string, boolean>>({});

  const createComponent = createComponentFactory({
    component: ArticlesIndex,
    providers: [
      provideRouter([]),
      { provide: PostService, useValue: { getPublishedPosts } },
      { provide: SeoService, useValue: { updateMetadata: jest.fn() } },
      { provide: FeatureService, useValue: { flags: catalog, load: () => of({}), isOn: (k: string) => catalog()[k] === true } },
    ],
    detectChanges: false,
  });

  beforeEach(() => {
    catalog.set({});
    getPublishedPosts.mockReset();
  });

  it('lists the published articles that have a route, grouped by category, with localized links', () => {
    getPublishedPosts.mockReturnValue(of([post('aquarium-size', 'Itens'), post('tetra-fish-guide', 'Peixes'), post('no-route-yet', 'Peixes')]));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.queryAll('h2').map((h) => h.textContent?.trim())).toEqual(['Itens', 'Peixes']);
    expect(spectator.queryAll('.list h3 a').map((a) => a.getAttribute('href'))).toEqual(['/articles/aquarium-size', '/articles/tetra-fish-guide']);
    expect(spectator.query('.state')?.textContent?.trim()).toBe('');
  });

  it('shows the catalogue link only when the catalogue is live', () => {
    getPublishedPosts.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('.catalog-link')).toBeNull();
    catalog.set({ catalog: true });
    spectator.detectChanges();
    expect(spectator.query('.catalog-link a')?.getAttribute('href')).toBe('/fish');
  });

  it('shows an empty state and an error message', () => {
    getPublishedPosts.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('.state')).toHaveText('Nenhum artigo publicado');

    getPublishedPosts.mockReturnValue(throwError(() => new Error('down')));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('.state')).toHaveText('Não foi possível carregar');
  });
});
