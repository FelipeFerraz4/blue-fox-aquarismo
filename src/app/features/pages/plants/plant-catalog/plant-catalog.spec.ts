import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Plant } from '../../../../shared/model/types/aquarismo';
import { PlantCatalog } from './plant-catalog';

const anubias = {
  id: 'p1',
  slug: 'anubias-barteri-nana',
  scientificName: 'Anubias barteri var. nana',
  commonName: 'Anúbias-nana',
  growthForm: 'EPIPHYTE',
  placement: 'FOREGROUND',
  maxHeightCm: 12,
  tempMinC: 22,
  tempMaxC: 28,
  phMin: 6,
  phMax: 7.5,
  light: 'LOW',
  co2: 'NOT_NEEDED',
  difficulty: 'BEGINNER',
  imageUrl: 'assets/images/plants/anubias-barteri-nana.webp',
} as unknown as Plant;

describe('PlantCatalog', () => {
  let spectator: Spectator<PlantCatalog>;
  const listPlants = jest.fn();
  const query = { placement: null as string | null, growthForm: null as string | null };

  const createComponent = createComponentFactory({
    component: PlantCatalog,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { listPlants } },
      { provide: SeoService, useValue: { updateMetadata: jest.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: (k: string) => (query as Record<string, string | null>)[k] ?? null } } } },
    ],
    detectChanges: false,
  });

  const load = (plants: Plant[]) => {
    listPlants.mockReturnValue(of(plants));
    spectator = createComponent();
    spectator.detectChanges();
    jest.advanceTimersByTime(300);
    spectator.detectChanges();
  };

  beforeEach(() => {
    jest.useFakeTimers();
    listPlants.mockReset();
    query.placement = null;
    query.growthForm = null;
  });
  afterEach(() => jest.useRealTimers());

  it('lists the plants with their key data and a link to the profile', () => {
    load([anubias]);
    expect(listPlants).toHaveBeenCalledWith({
      q: undefined, placement: undefined, growthForm: undefined, difficulty: undefined, light: undefined, lowTech: undefined, temperature: undefined, ph: undefined,
    });
    expect(spectator.query('.card h2 a')).toHaveText('Anúbias-nana');
    expect(spectator.query('.card h2 a')?.getAttribute('href')).toBe('/plants/anubias-barteri-nana');
    expect(spectator.query('.card .facts')).toHaveText('12 cm');
    expect(spectator.query('.card .facts')).toHaveText('22–28 °C');
    expect(spectator.query('.card .badges')).toHaveText('CO₂: Não precisa');
    expect(spectator.query('.count')).toHaveText('1 planta(s)');
  });

  it('keeps position, type and difficulty in view and the rest under "More filters"', () => {
    load([]);
    expect(spectator.queryAll('.main-filters select').map((e) => e.id)).toEqual(['p-placement', 'p-form', 'p-difficulty']);
    expect(spectator.queryAll('details.more .extra-filters :is(input, select)').map((e) => e.id)).toEqual(['p-light', 'p-temperature', 'p-ph', 'p-lowtech']);
    spectator.component.form.patchValue({ lowTech: true, ph: '7', placement: 'BACKGROUND' });
    spectator.detectChanges();
    expect(spectator.component.activeExtraFilters).toBe(2);
    expect(spectator.query('.more-count')).toHaveText('2 ativo(s)');
  });

  it('turns the form into API filters, with the low tech box only when ticked', () => {
    load([]);
    spectator.component.form.patchValue({ q: ' anubias ', lowTech: true, light: 'MEDIUM', temperature: '25,5', ph: 'abc' });
    jest.advanceTimersByTime(300);
    expect(listPlants).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'anubias', lowTech: true, light: 'MEDIUM', temperature: 25.5, ph: undefined }));
  });

  it('starts with the filters of the URL and ignores values it does not know', () => {
    query.placement = 'BACKGROUND';
    query.growthForm = 'TREE';
    load([]);
    expect(spectator.component.form.getRawValue()).toMatchObject({ placement: 'BACKGROUND', growthForm: '' });
    expect(listPlants).toHaveBeenCalledWith(expect.objectContaining({ placement: 'BACKGROUND', growthForm: undefined }));
  });

  it('says so when nothing matches and when the API fails', () => {
    load([]);
    expect(spectator.query('.empty')).toHaveText('Nenhuma planta combina');
    listPlants.mockReturnValue(throwError(() => new Error('500')));
    spectator.component.form.patchValue({ q: 'x' });
    jest.advanceTimersByTime(300);
    spectator.detectChanges();
    expect(spectator.query('.count')).toHaveText('Não foi possível carregar');
    expect(spectator.query('.empty')).toBeNull();
  });
});
