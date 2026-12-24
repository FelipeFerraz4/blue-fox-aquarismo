import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Species } from '../../../../shared/model/types/aquarismo';
import { FishCatalog } from './fish-catalog';

const neon = {
  id: 's1',
  slug: 'paracheirodon-innesi',
  scientificName: 'Paracheirodon innesi',
  commonName: 'Tetra-neon',
  adultSizeCm: 4,
  minVolumeL: 60,
  tempMinC: 20,
  tempMaxC: 26,
  phMin: 5.5,
  phMax: 7,
  temperament: 'PEACEFUL',
  difficulty: 'BEGINNER',
  imageUrl: 'assets/images/fish/paracheirodon-innesi.webp',
  family: { id: 'f1', slug: 'characidae', scientificName: 'Characidae', name: 'Caracídeos' },
} as unknown as Species;

describe('FishCatalog', () => {
  let spectator: Spectator<FishCatalog>;
  const listSpecies = jest.fn();
  const query = { family: null as string | null };

  const createComponent = createComponentFactory({
    component: FishCatalog,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { listSpecies, listFamilies: () => of([]), listBiomes: () => of([]) } },
      { provide: SeoService, useValue: { updateMetadata: jest.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: (k: string) => (k === 'family' ? query.family : null) } } } },
    ],
    detectChanges: false,
  });

  beforeEach(() => {
    jest.useFakeTimers();
    listSpecies.mockReset();
    query.family = null;
  });
  afterEach(() => jest.useRealTimers());

  it('lists the species with their key data and a link to the profile', () => {
    listSpecies.mockReturnValue(of([neon]));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);
    spectator.detectChanges();

    expect(listSpecies).toHaveBeenCalledWith({});
    expect(spectator.query('.card h2 a')).toHaveText('Tetra-neon');
    expect(spectator.query('.card h2 a')?.getAttribute('href')).toBe('/fish/paracheirodon-innesi');
    expect(spectator.query('.card .facts')).toHaveText('20–26 °C');
    expect(spectator.query('.count')).toHaveText('1 peixe(s)');
  });

  it('shows the photo in the card and makes the whole card a single link', () => {
    listSpecies.mockReturnValue(of([neon, { ...neon, id: 's2', slug: 'sem-foto', imageUrl: null }]));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);
    spectator.detectChanges();

    const [first, second] = spectator.queryAll('.card');
    const img = first.querySelector('.media img');
    expect(img?.getAttribute('src')).toBe('assets/images/fish/paracheirodon-innesi.webp');
    expect(img?.getAttribute('srcset')).toContain('720w');
    expect(img?.getAttribute('alt')).toBe('');
    expect(first.querySelectorAll('a')).toHaveLength(1);
    expect(first.querySelector('a')).toHaveClass('card-link');
    expect(second.querySelector('.media img')).toBeNull();
  });

  it('keeps search, family, biome and difficulty in view and the rest under "More filters"', () => {
    listSpecies.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);
    spectator.detectChanges();

    expect(spectator.queryAll('.main-filters select').map((e) => e.id)).toEqual(['f-family', 'f-biome', 'f-difficulty']);
    expect(spectator.queryAll('details.more .extra-filters :is(input, select)').map((e) => e.id)).toEqual(['f-temperament', 'f-layer', 'f-volume', 'f-temperature', 'f-ph']);
    expect(spectator.query('details.more')?.hasAttribute('open')).toBe(false);
    expect(spectator.query('.more-count')).toBeNull();

    spectator.component.form.patchValue({ ph: '7', layer: 'BOTTOM', family: 'characidae' });
    spectator.detectChanges();
    expect(spectator.component.activeExtraFilters).toBe(2);
    expect(spectator.query('.more-count')).toHaveText('2 ativo(s)');
  });

  it('turns the filter fields into API filters, ignoring empty and invalid numbers', () => {
    listSpecies.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);

    spectator.component.form.patchValue({ q: ' neon ', temperament: 'PEACEFUL', volume: '100', ph: '6,5', temperature: 'abc' });
    jest.advanceTimersByTime(300);

    expect(listSpecies).toHaveBeenLastCalledWith({ q: 'neon', temperament: 'PEACEFUL', volume: 100, ph: 6.5 });
  });

  it('starts with the family from the URL and can clear the filters', () => {
    query.family = 'characidae';
    listSpecies.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);
    expect(listSpecies).toHaveBeenLastCalledWith({ family: 'characidae' });

    spectator.detectChanges();
    spectator.click('.clear');
    jest.advanceTimersByTime(300);
    expect(listSpecies).toHaveBeenLastCalledWith({});
  });

  it('shows an empty state and an error message', () => {
    listSpecies.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);
    spectator.detectChanges();
    expect(spectator.query('.empty')).toExist();

    listSpecies.mockReturnValue(throwError(() => new Error('down')));
    spectator.component.form.patchValue({ q: 'x' });
    jest.advanceTimersByTime(300);
    spectator.detectChanges();
    expect(spectator.query('.count')).toHaveText('Não foi possível carregar');
    expect(spectator.query('.empty')).toBeNull();
  });
});
