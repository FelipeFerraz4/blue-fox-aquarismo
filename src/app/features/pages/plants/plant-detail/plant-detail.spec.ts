import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { PostService } from '../../../../core/services/post/post';
import { ReportService } from '../../../../core/services/report/report-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Plant } from '../../../../shared/model/types/aquarismo';
import { Post } from '../../../../shared/model/types/post';
import { PlantDetail } from './plant-detail';
import { isLowTech, plantArticles, plantTraits, plantsLike } from './plant-text';

const post = (slug: string) => ({ id: slug, slug, title: slug, description: slug, readingTime: '4 min' }) as Post;

const anubias = {
  id: 'p1',
  slug: 'anubias-barteri-nana',
  locale: 'pt-BR',
  scientificName: 'Anubias barteri var. nana',
  commonName: 'Anúbias-nana',
  otherNames: ['Anubias nana'],
  region: 'África Ocidental e Central',
  botanicalFamily: 'Araceae',
  description: 'Planta pequena e resistente.',
  careNotes: 'Não enterre o rizoma.',
  growthForm: 'EPIPHYTE',
  placement: 'FOREGROUND',
  maxHeightCm: 12,
  tempMinC: 22,
  tempMaxC: 28,
  phMin: 6,
  phMax: 7.5,
  ghMin: 3,
  ghMax: 15,
  light: 'LOW',
  co2: 'NOT_NEEDED',
  growthRate: 'LOW',
  difficulty: 'BEGINNER',
  rootFeeder: false,
  imageUrl: null,
  sources: ['https://en.wikipedia.org/wiki/Anubias_barteri'],
  lastReviewedAt: '2026-12-30T00:00:00.000Z',
} as unknown as Plant;
const rotala = { ...anubias, id: 'p2', slug: 'rotala-rotundifolia', growthForm: 'STEM', light: 'MEDIUM', co2: 'RECOMMENDED', difficulty: 'INTERMEDIATE', rootFeeder: true } as Plant;
const frogbit = { ...anubias, id: 'p3', slug: 'limnobium-laevigatum', growthForm: 'FLOATING', placement: 'SURFACE' } as Plant;

describe('plant text helpers', () => {
  it('treats a plant without CO2 and with up to medium light as low tech', () => {
    expect(isLowTech(anubias)).toBe(true);
    expect(isLowTech(rotala)).toBe(false);
    expect(isLowTech({ ...anubias, light: 'HIGH' })).toBe(false);
  });

  it('builds the summary from the catalog data', () => {
    expect(plantTraits(anubias)).toEqual(['PLANTS.TRAITS.LOW_TECH', 'PLANTS.TRAITS.EPIPHYTE']);
    expect(plantTraits(rotala)).toEqual(['PLANTS.TRAITS.HIGH_TECH', 'PLANTS.TRAITS.INTERMEDIATE', 'PLANTS.TRAITS.ROOT']);
    expect(plantTraits(frogbit)).toContain('PLANTS.TRAITS.FLOATING');
  });

  it('suggests other plants of the same position, never the plant itself', () => {
    const same = [anubias, rotala, frogbit, { ...anubias, id: 'x', slug: 'x' } as Plant, { ...anubias, id: 'y', slug: 'y' } as Plant];
    expect(plantsLike(anubias, same).map((p) => p.slug)).toEqual(['rotala-rotundifolia', 'limnobium-laevigatum', 'x']);
  });

  it('only suggests articles that are published and have a page', () => {
    const published = [post('aquatic-plants-guide'), post('low-tech-vs-high-tech-aquarium'), post('not-a-route')];
    const routes = ['aquatic-plants-guide', 'low-tech-vs-high-tech-aquarium'];
    expect(plantArticles(published, routes).map((p) => p.slug)).toEqual(['aquatic-plants-guide', 'low-tech-vs-high-tech-aquarium']);
    expect(plantArticles(published, ['aquatic-plants-guide'])).toHaveLength(1);
  });
});

describe('PlantDetail', () => {
  let spectator: Spectator<PlantDetail>;
  const getPlant = jest.fn();
  const incrementPlantViews = jest.fn(() => of(undefined));
  const updateMetadata = jest.fn();
  const listPlants = jest.fn(() => of([anubias, rotala, frogbit]));
  const published = [post('aquatic-plants-guide'), post('low-tech-vs-high-tech-aquarium')];

  const createComponent = createComponentFactory({
    component: PlantDetail,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { getPlant, listPlants, incrementPlantViews } },
      { provide: PostService, useValue: { getPublishedPosts: () => of(published) } },
      { provide: SeoService, useValue: { updateMetadata } },
      { provide: ReportService, useValue: { contactEmail: 'x@y.z', mailtoLink: () => '' } },
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug: 'anubias-barteri-nana' })) } },
    ],
    detectChanges: false,
  });

  afterEach(() => {
    getPlant.mockReset();
    updateMetadata.mockReset();
    incrementPlantViews.mockClear();
    document.getElementById('plant-jsonld')?.remove();
  });

  it('shows the fact sheet, the care, the summary, the sources and counts a view', () => {
    getPlant.mockReturnValue(of(anubias));
    spectator = createComponent();
    spectator.detectChanges();

    expect(getPlant).toHaveBeenCalledWith('anubias-barteri-nana');
    expect(spectator.query('h1')).toHaveText('Anúbias-nana');
    expect(spectator.query('.crumbs [aria-current="page"]')).toHaveExactText('Anúbias-nana', { trim: true });
    const rows = spectator.queryAll('tbody tr').map((r) => r.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows).toContain('Altura12 cm');
    expect(rows).toContain('Temperatura22 – 28 °C');
    expect(rows).toContain('CO₂Não precisa');
    expect(rows).toContain('Família botânicaAraceae');
    expect(rows).toContain('NutriçãoPelas folhas, direto da água');
    expect(spectator.query('.care')).toHaveText('Não enterre o rizoma.');
    expect(spectator.queryAll('.traits p')).toHaveLength(2);
    expect(spectator.query('.source')).toHaveText('en.wikipedia.org');
    expect(incrementPlantViews).toHaveBeenCalledWith('anubias-barteri-nana');
  });

  it('links to other plants of the same position and to the guides', () => {
    getPlant.mockReturnValue(of(anubias));
    spectator = createComponent();
    spectator.detectChanges();

    expect(listPlants).toHaveBeenCalledWith({ placement: 'FOREGROUND' });
    const hrefs = spectator.queryAll('.see-group a').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/plants?placement=FOREGROUND', '/plants/rotala-rotundifolia', '/plants/limnobium-laevigatum']);
    expect(spectator.queryAll('.related-posts h3 a').map((a) => a.getAttribute('href'))).toEqual([
      '/articles/aquatic-plants-guide',
      '/articles/low-tech-vs-high-tech-aquarium',
    ]);
  });

  it('sets the page title and the schema.org data, and removes it on destroy', () => {
    getPlant.mockReturnValue(of(anubias));
    spectator = createComponent();
    spectator.detectChanges();

    expect(updateMetadata).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://bluefoxaquarismo.space/plants/anubias-barteri-nana', type: 'article' }));
    const ld = JSON.parse(document.getElementById('plant-jsonld')!.textContent!);
    expect(ld).toMatchObject({ '@type': 'Taxon', name: 'Anubias barteri var. nana', parentTaxon: { name: 'Araceae' } });
    spectator.fixture.destroy();
    expect(document.getElementById('plant-jsonld')).toBeNull();
  });

  it('says the plant was not found, without counting a view', () => {
    getPlant.mockReturnValue(throwError(() => new Error('404')));
    spectator = createComponent();
    spectator.detectChanges();

    expect(spectator.query('h1')).toHaveText('Planta não encontrada');
    expect(incrementPlantViews).not.toHaveBeenCalled();
    expect(document.getElementById('plant-jsonld')).toBeNull();
  });
});
