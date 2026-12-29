import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { PostService } from '../../../../core/services/post/post';
import { Post } from '../../../../shared/model/types/post';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Biome } from '../../../../shared/model/types/aquarismo';
import { BiomeDetail } from './biome-detail';

const amazon = {
  id: 'b1', slug: 'amazonia', locale: 'pt-BR', name: 'Amazônia', region: 'América do Sul', description: 'Água ácida e macia.',
  substrate: 'Areia fina.', hardscape: null, plants: 'Plantas de folha larga.', imageUrl: 'assets/images/aquariums/aquarium5.webp',
  tempMinC: 24, tempMaxC: 28, phMin: 5, phMax: 7, ghMin: 0, ghMax: 8, khMin: 3, khMax: 6, current: 'LOW', light: 'MEDIUM', techLevel: 'LOW',
  species: [{ id: 's1', slug: 'paracheirodon-innesi', commonName: 'Tetra-neon', scientificName: 'Paracheirodon innesi', imageUrl: 'assets/images/fish/paracheirodon-innesi.webp', adultSizeCm: 4 }],
} as unknown as Biome;

describe('BiomeDetail', () => {
  let spectator: Spectator<BiomeDetail>;
  const getBiome = jest.fn();
  const listBiomes = jest.fn(() => of([] as Biome[]));
  const incrementBiomeViews = jest.fn(() => of(undefined));
  const updateMetadata = jest.fn();
  const getPublishedPosts = jest.fn(() => of([] as Post[]));

  const createComponent = createComponentFactory({
    component: BiomeDetail,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { getBiome, incrementBiomeViews, listBiomes } },
      { provide: PostService, useValue: { getPublishedPosts } },
      { provide: SeoService, useValue: { updateMetadata } },
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug: 'amazonia' })) } },
    ],
    detectChanges: false,
  });

  beforeEach(() => jest.clearAllMocks());

  it('shows the biome data, the filled sections only, the fish and the guide', () => {
    getBiome.mockReturnValue(of(amazon));
    spectator = createComponent();
    spectator.detectChanges();

    expect(getBiome).toHaveBeenCalledWith('amazonia');
    expect(incrementBiomeViews).toHaveBeenCalledWith('amazonia');
    expect(spectator.query('h1')).toHaveText('Amazônia');
    expect(spectator.queryAll('tbody tr').map((r) => r.textContent?.replace(/\s+/g, ' ').trim())).toContain('Temperatura24 – 28 °C');
    expect(spectator.queryAll('h2').map((h) => h.textContent?.trim())).toEqual([
      'Como é a água', 'Parâmetros de referência para o aquário', 'Correnteza, luz e montagem', 'Substrato', 'Plantas', 'Peixes deste bioma',
    ]);
    expect(spectator.queryAll('.text-block p')[1]).toHaveText('água ácida');
    expect(spectator.query('app-species-carousel .card')?.getAttribute('href')).toBe('/fish/paracheirodon-innesi');
    expect(spectator.query('.guide a.guide-btn')?.getAttribute('href')).toBe('/articles/amazon-biome-aquarium');
    expect(updateMetadata).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://bluefoxaquarismo.space/biomes/amazonia' }));
  });

  it('shows the published related articles, without the biome guide that is already a button', () => {
    const post = (slug: string) => ({ id: slug, slug, title: `T ${slug}`, description: 'd', readingTime: '5 min', imageUrl: '' }) as unknown as Post;
    getPublishedPosts.mockReturnValue(of(['amazon-biome-aquarium', 'aquarium-biomes-guide', 'tetra-fish-guide'].map(post)));
    getBiome.mockReturnValue(of(amazon));
    spectator = createComponent();
    spectator.detectChanges();

    expect(spectator.queryAll('.related-posts a').map((a) => a.getAttribute('href'))).toEqual(['/articles/aquarium-biomes-guide', '/articles/tetra-fish-guide']);
  });

  it('has no related articles section while no article is published', () => {
    getPublishedPosts.mockReturnValue(of([]));
    getBiome.mockReturnValue(of(amazon));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('.related-posts')).toBeNull();
  });

  it('lists the other published biomes to explore, never the current one, up to three', () => {
    const other = (slug: string) => ({ id: slug, slug, name: `Bioma ${slug}`, region: 'Região', description: 'Texto', imageUrl: null }) as unknown as Biome;
    listBiomes.mockReturnValue(of([amazon, other('a'), other('b'), other('c'), other('d')]));
    getBiome.mockReturnValue(of(amazon));
    spectator = createComponent();
    spectator.detectChanges();

    expect(spectator.queryAll('app-biome-cards .card').map((c) => c.getAttribute('href'))).toEqual(['/biomes/a', '/biomes/b', '/biomes/c']);
    expect(spectator.queryAll('h2').map((h) => h.textContent?.trim())).toContain('Explore outros biomas');
  });

  it('hides the other biomes section when there is no other published biome', () => {
    listBiomes.mockReturnValue(of([amazon]));
    getBiome.mockReturnValue(of(amazon));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('app-biome-cards')).toBeNull();
  });

  it('shows a not-found message when the biome is not published', () => {
    getBiome.mockReturnValue(throwError(() => new Error('404')));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('h1')).toHaveText('Bioma não encontrado');
    expect(spectator.query('table')).toBeNull();
  });
});
