import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { PostService } from '../../../../core/services/post/post';
import { SoutheastAsiaBiomeAquarium } from './southeast-asia-biome-aquarium';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';

describe('SoutheastAsiaBiomeAquarium', () => {
  let spectator: Spectator<SoutheastAsiaBiomeAquarium>;

  const createComponent = createComponentFactory({
    component: SoutheastAsiaBiomeAquarium,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { getBiome: jest.fn().mockReturnValue(throwError(() => new Error('not published'))) } },
      {
        provide: SeoService,
        useValue: { updateMetadata: jest.fn() }
      },
      {
        provide: PostService,
        useValue: {
          getPostBySlug: jest.fn().mockReturnValue(of({
            title: 'Test',
            description: 'Desc',
            imageUrl: 'img.png',
            slug: 'test',
            views: 0
          })),
          getRecommendedPosts: jest.fn().mockReturnValue(of([])),
          getNextPost: jest.fn().mockReturnValue(of([])),
          incrementViews: jest.fn().mockReturnValue(of(undefined))
        }
      }
    ]
  });

  beforeEach(() => {
    spectator = createComponent();
  });

  it('should create', () => {
    expect(spectator.component).toBeTruthy();
  });
});