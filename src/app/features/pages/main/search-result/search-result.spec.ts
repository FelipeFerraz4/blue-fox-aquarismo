import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { SearchResult, matchBiomes } from './search-result';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { Biome, Plant, Species } from '../../../../shared/model/types/aquarismo';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { PostService } from '../../../../core/services/post/post';
import { Post } from '../../../../shared/model/types/post';

describe('SearchResult', () => {
  let spectator: Spectator<SearchResult>;

  const createComponent = createComponentFactory({
    component: SearchResult,
    imports: [RouterTestingModule],
    providers: [
      {
        provide: SeoService,
        useValue: { updateMetadata: jest.fn() },
      },
      {
        provide: PostService,
        useFactory: () => ({
          searchPosts: jest.fn().mockReturnValue(of([])),
        }),
      },
      {
        provide: CatalogService,
        useFactory: () => ({
          listSpecies: jest.fn().mockReturnValue(of([])),
          listBiomes: jest.fn().mockReturnValue(of([])),
          listPlants: jest.fn().mockReturnValue(of([])),
        }),
      },
      {
        provide: FeatureService,
        useFactory: () => ({ load: jest.fn().mockReturnValue(of({ catalog: true })) }),
      },
    ],
  });

  beforeEach(() => {
    spectator = createComponent();
  });

  it('should create the search result component', () => {
    expect(spectator.component).toBeTruthy();
  });

  it('should execute search and populate posts', () => {
    const postService = spectator.inject(PostService);
    const mockPosts = [
      {
        id: '1',
        title: 'Betta Fish Care',
        description: 'Complete guide',
        slug: 'betta-fish',
        readingTime: '5 min',
      } as unknown as Post,
    ];
    jest.spyOn(postService, 'searchPosts').mockReturnValue(of(mockPosts));

    spectator.component.executeSearch('betta');

    expect(spectator.component.posts()).toEqual(mockPosts);
    expect(spectator.component.isLoading()).toBe(false);
    expect(spectator.component.hasSearched()).toBe(true);
  });

  const betta = { id: 's1', slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', family: null, imageUrl: null } as unknown as Species;
  const amazonia = { id: 'b1', slug: 'amazonia', name: 'Amazônia', region: 'América do Sul', imageUrl: null, species: [] } as unknown as Biome;
  const asia = { id: 'b2', slug: 'sudeste-asiatico', name: 'Sudeste Asiático', region: 'Ásia', imageUrl: null, species: [] } as unknown as Biome;

  it('adds the published fish profiles and biomes to the results', () => {
    const catalog = spectator.inject(CatalogService);
    jest.spyOn(catalog, 'listSpecies').mockReturnValue(of([betta]));
    jest.spyOn(catalog, 'listBiomes').mockReturnValue(of([amazonia, asia]));

    spectator.component.executeSearch('amazonia');
    spectator.detectChanges();

    expect(catalog.listSpecies).toHaveBeenCalledWith({ q: 'amazonia' });
    expect(spectator.component.species()).toEqual([betta]);
    expect(spectator.component.biomes()).toEqual([amazonia]);
    expect(spectator.component.total()).toBe(2);
    expect(spectator.query('a[href="/fish/betta-splendens"]')).toBeTruthy();
    expect(spectator.query('a[href="/fish?biome=amazonia"]')).toBeTruthy();
    expect(spectator.query('.empty-state')).toBeNull();
  });

  it('adds the published plant profiles when the plants switch is on', () => {
    const catalog = spectator.inject(CatalogService);
    const anubias = { id: 'p1', slug: 'anubias-barteri-nana', commonName: 'Anúbias-nana', scientificName: 'Anubias barteri var. nana', placement: 'FOREGROUND', imageUrl: null } as unknown as Plant;
    jest.spyOn(spectator.inject(FeatureService), 'load').mockReturnValue(of({ catalog: true, plants: true }));
    jest.spyOn(catalog, 'listPlants').mockReturnValue(of([anubias]));

    spectator.component.executeSearch('anubias');
    spectator.detectChanges();

    expect(catalog.listPlants).toHaveBeenCalledWith({ q: 'anubias' });
    expect(spectator.component.plants()).toEqual([anubias]);
    expect(spectator.component.total()).toBe(1);
    expect(spectator.query('a[href="/plants/anubias-barteri-nana"]')).toBeTruthy();
    expect(spectator.query('#search-plants-title')).toHaveText('Fichas de plantas (1)');
  });

  it('keeps plants out of the search while their switch is off, even with the fish catalog on', () => {
    const catalog = spectator.inject(CatalogService);
    jest.spyOn(spectator.inject(FeatureService), 'load').mockReturnValue(of({ catalog: true, plants: false }));

    spectator.component.executeSearch('anubias');

    expect(catalog.listPlants).not.toHaveBeenCalled();
    expect(catalog.listSpecies).toHaveBeenCalled();
  });

  it('searches plants even when only the plants switch is on', () => {
    const catalog = spectator.inject(CatalogService);
    jest.spyOn(spectator.inject(FeatureService), 'load').mockReturnValue(of({ catalog: false, plants: true }));

    spectator.component.executeSearch('anubias');

    expect(catalog.listPlants).toHaveBeenCalledWith({ q: 'anubias' });
    expect(catalog.listSpecies).not.toHaveBeenCalled();
    expect(catalog.listBiomes).not.toHaveBeenCalled();
  });

  it('leaves the catalog out while the catalog feature is off', () => {
    const catalog = spectator.inject(CatalogService);
    jest.spyOn(spectator.inject(FeatureService), 'load').mockReturnValue(of({ catalog: false }));

    spectator.component.executeSearch('betta');

    expect(catalog.listSpecies).not.toHaveBeenCalled();
    expect(spectator.component.total()).toBe(0);
  });

  it('matches biomes by name or region, ignoring accents and case', () => {
    expect(matchBiomes([amazonia, asia], 'ASIA')).toEqual([asia]);
    expect(matchBiomes([amazonia, asia], 'américa')).toEqual([amazonia]);
    expect(matchBiomes([amazonia, asia], '  ')).toEqual([]);
  });
});
