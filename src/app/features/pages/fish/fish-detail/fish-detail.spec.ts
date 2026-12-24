import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { ReportService } from '../../../../core/services/report/report-service';
import { Species } from '../../../../shared/model/types/aquarismo';
import { PostService } from '../../../../core/services/post/post';
import { Post } from '../../../../shared/model/types/post';
import { careParagraphs } from './care-text';
import { FishDetail, sourceLabel } from './fish-detail';
import { relatedArticles } from './related-articles';
import { seeAlsoGroups } from './see-also';

const post = (slug: string) => ({ id: slug, slug, title: slug, description: slug, readingTime: '4 min' }) as Post;

const betta = {
  id: 's3',
  slug: 'betta-splendens',
  locale: 'pt-BR',
  scientificName: 'Betta splendens',
  commonName: 'Betta',
  otherNames: ['Peixe-de-briga'],
  region: 'Sudeste Asiático',
  description: 'Labirintídeo de nadadeiras longas.',
  careNotes: 'Mínimo de 15 litros.',
  adultSizeCm: 6,
  minVolumeL: 15,
  minTankLengthCm: 30,
  minGroupSize: 1,
  tempMinC: 24,
  tempMaxC: 28,
  phMin: 6,
  phMax: 7.5,
  ghMin: 2,
  ghMax: 12,
  temperament: 'SEMI_AGGRESSIVE',
  maleTemperament: 'AGGRESSIVE',
  longFinned: true,
  territorial: true,
  finNipper: false,
  jumps: true,
  needsPlants: false,
  needsHiding: false,
  eatsPlants: false,
  layers: ['SURFACE', 'MIDDLE'],
  difficulty: 'BEGINNER',
  diet: 'CARNIVORE',
  breeding: 'MODERATE',
  imageUrl: null,
  sources: ['https://www.fishbase.se/summary/Betta-splendens.html'],
  lastReviewedAt: '2026-11-19T00:00:00.000Z',
  family: { id: 'f3', slug: 'osphronemidae', scientificName: 'Osphronemidae', name: 'Osfronemídeos' },
  biomes: [{ id: 'b2', slug: 'sudeste-asiatico', name: 'Sudeste Asiático' }],
} as unknown as Species;

describe('FishDetail', () => {
  let spectator: Spectator<FishDetail>;
  const getSpecies = jest.fn();
  const updateMetadata = jest.fn();
  const fish = (slug: string) => ({ id: slug, slug, commonName: slug, scientificName: slug, imageUrl: null }) as unknown as Species;
  const listSpecies = jest.fn((f: { family?: string }) =>
    of((f.family ? ['betta-splendens', 'colisa', 'gourami-mel', 'gourami-perola'] : ['colisa', 'arlequim']).map(fish)),
  );
  const published = [post('aquarium-tpa-guide'), post('betta-fish-7-care-tips'), post('community-aquarium-guide')];

  const createComponent = createComponentFactory({
    component: FishDetail,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { getSpecies, listSpecies, incrementViews: () => of(undefined) } },
      { provide: PostService, useValue: { getPublishedPosts: () => of(published) } },
      { provide: SeoService, useValue: { updateMetadata } },
      { provide: ReportService, useValue: { contactEmail: 'x@y.z', mailtoLink: () => '' } },
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug: 'betta-splendens' })) } },
    ],
    detectChanges: false,
  });

  afterEach(() => {
    getSpecies.mockReset();
    updateMetadata.mockReset();
    document.getElementById('species-jsonld')?.remove();
  });

  it('shows the fact sheet, the male/female difference, the links and the sources', () => {
    getSpecies.mockReturnValue(of(betta));
    spectator = createComponent();
    spectator.detectChanges();

    expect(getSpecies).toHaveBeenCalledWith('betta-splendens');
    expect(spectator.query('h1')).toHaveText('Betta');
    expect(spectator.query('.crumbs [aria-current="page"]')).toHaveExactText('Betta', { trim: true });
    const rows = spectator.queryAll('tbody tr').map((r) => r.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows).toContain('Temperatura (°C)24 – 28 °C');
    expect(rows.find((r) => r?.startsWith('Temperamento'))).toContain('fêmea: Semiagressivo; macho: Agressivo');
    expect(spectator.query('.care')).toHaveText('Mínimo de 15 litros.');
    expect(spectator.query('.traits')).toHaveText('É um peixe que salta, por isso mantenha o aquário sempre tampado.');
    expect(spectator.queryAll('.traits p')).toHaveLength(2);
    const hrefs = spectator.queryAll('.see-group a').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/fish?family=osphronemidae',
      '/fish/colisa',
      '/fish/gourami-mel',
      '/fish?biome=sudeste-asiatico',
      '/fish/arlequim',
    ]);
    expect(spectator.queryAll('.related-posts h3 a').map((a) => a.getAttribute('href'))).toEqual([
      '/articles/betta-fish-7-care-tips',
      '/articles/community-aquarium-guide',
      '/articles/aquarium-tpa-guide',
    ]);
    const source = spectator.query('.sources a');
    expect(source?.getAttribute('rel')).toContain('noopener');
    expect(source).toHaveText('FishBase');
    expect(source?.getAttribute('title')).toBe('https://www.fishbase.se/summary/Betta-splendens.html');
    expect(spectator.query('.meta')).toHaveText('revisada em');
    expect(spectator.query('app-report-error')).toExist();
  });

  it('sets the page metadata and the schema.org Taxon, then removes it on destroy', () => {
    getSpecies.mockReturnValue(of(betta));
    spectator = createComponent();
    spectator.detectChanges();

    expect(updateMetadata).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'https://bluefoxaquarismo.space/fish/betta-splendens', title: expect.stringContaining('Betta splendens') }),
    );
    const ld = JSON.parse(document.getElementById('species-jsonld')!.textContent!);
    expect(ld['@type']).toBe('Taxon');
    expect(ld.name).toBe('Betta splendens');
    expect(ld.parentTaxon.name).toBe('Osphronemidae');

    spectator.fixture.destroy();
    expect(document.getElementById('species-jsonld')).toBeNull();
  });

  it('shows a not-found message when the species is not published', () => {
    getSpecies.mockReturnValue(throwError(() => new Error('404')));
    spectator = createComponent();
    spectator.detectChanges();

    expect(spectator.query('h1')).toHaveText('Peixe não encontrado');
    expect(spectator.query('table')).toBeNull();
    expect(document.getElementById('species-jsonld')).toBeNull();
  });
});

describe('sourceLabel', () => {
  it('shows a known name, otherwise the domain without www, otherwise the raw text', () => {
    expect(sourceLabel('https://www.seriouslyfish.com/species/betta-splendens/')).toBe('Seriously Fish');
    expect(sourceLabel('https://www.fishbase.se/summary/Betta-splendens.html')).toBe('FishBase');
    expect(sourceLabel('https://www.example.org/fish')).toBe('example.org');
    expect(sourceLabel('não é url')).toBe('não é url');
  });
});

describe('relatedArticles', () => {
  const routes = ['betta-fish-7-care-tips', 'southeast-asia-biome-aquarium', 'aquarium-cycling-guide'];

  it('keeps only published articles that have a page, most specific first, up to the limit', () => {
    const all = ['aquarium-cycling-guide', 'southeast-asia-biome-aquarium', 'betta-fish-7-care-tips', 'sem-rota'].map(post);
    expect(relatedArticles(betta, all, routes).map((p) => p.slug)).toEqual([
      'betta-fish-7-care-tips',
      'southeast-asia-biome-aquarium',
      'aquarium-cycling-guide',
    ]);
    expect(relatedArticles(betta, all, routes, 1)).toHaveLength(1);
    expect(relatedArticles(betta, [], routes)).toEqual([]);
  });
});

describe('seeAlsoGroups', () => {
  const fish = (slug: string) => ({ id: slug, slug }) as unknown as Species;

  it('hides a group that has no other published fish', () => {
    expect(seeAlsoGroups(betta, [fish('betta-splendens')], [])).toEqual([]);
    const groups = seeAlsoGroups(betta, [], [fish('arlequim')]);
    expect(groups.map((g) => g.kind)).toEqual(['biome']);
  });
});

describe('careParagraphs', () => {
  const keys = (s: Partial<Species>) => careParagraphs({ ...betta, ...s }).map((p) => p.map((x) => x.key.replace('FISH.CARE_TEXT.', '')));

  it('uses the stronger temperament and mentions the difference between sexes', () => {
    expect(keys({})[0]).toEqual(['TEMPERAMENT.AGGRESSIVE', 'SEXES', 'ALONE', 'TERRITORIAL', 'LONG_FINNED']);
  });

  it('tells a school from a small group', () => {
    expect(keys({ minGroupSize: 8 })[0]).toContain('SCHOOL');
    expect(keys({ minGroupSize: 2 })[0]).toContain('SMALL_GROUP');
  });
});
