import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of, throwError } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { Plant } from '../../../shared/model/types/aquarismo';
import { AdminPlantEdit } from './admin-plant-edit';

const anubias = (locale: string, name: string) =>
  ({ id: 'pl1', slug: 'anubias-barteri-nana', locale, commonName: name, otherNames: [], region: 'África', description: `Descrição ${name}`, careNotes: 'Não enterre o rizoma.', botanicalFamily: 'Araceae',
    growthForm: 'EPIPHYTE', placement: 'FOREGROUND', maxHeightCm: 12, tempMinC: 22, tempMaxC: 28, phMin: 6, phMax: 7.5, ghMin: 3, ghMax: 15, light: 'LOW', co2: 'NOT_NEEDED', growthRate: 'LOW',
    difficulty: 'BEGINNER', rootFeeder: false, publication: 'REVIEWED', imageUrl: null, sources: ['https://en.wikipedia.org/wiki/Anubias_barteri'], scientificName: 'Anubias barteri var. nana' }) as unknown as Plant;

describe('AdminPlantEdit', () => {
  let spectator: Spectator<AdminPlantEdit>;
  const getPlant = jest.fn();
  const updatePlant = jest.fn();
  const createComponent = createComponentFactory({
    component: AdminPlantEdit,
    providers: [
      provideRouter([]),
      { provide: AdminApiService, useValue: { getPlant, updatePlant } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ slug: 'anubias-barteri-nana' }) } } },
    ],
    detectChanges: false,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    getPlant.mockImplementation((_slug: string, lang: string) => of(lang === 'es' ? anubias('es', 'Anubias enana') : anubias('pt-BR', 'Anúbias-nana')));
    updatePlant.mockReturnValue(of({ publication: 'PUBLISHED', imageUrl: null }));
    spectator = createComponent();
    spectator.detectChanges();
  });

  it('loads the data and one text per language, leaving a missing translation empty', () => {
    expect(spectator.query<HTMLInputElement>('#pl-name-pt-BR')?.value).toBe('Anúbias-nana');
    expect(spectator.query<HTMLInputElement>('#pl-name-es')?.value).toBe('Anubias enana');
    expect(spectator.query<HTMLInputElement>('#pl-name-en')?.value).toBe('');
    expect(spectator.query<HTMLInputElement>('#pl-family')?.value).toBe('Araceae');
    expect(spectator.query<HTMLTextAreaElement>('#pl-sources')?.value).toBe('https://en.wikipedia.org/wiki/Anubias_barteri');
  });

  it('saves the fields, the sources as a list and only the languages that have a name and description', () => {
    spectator.typeInElement('Anubias barteri\nhttps://example.org/a\n\n', '#pl-sources');
    spectator.selectOption('#pl-publication', 'PUBLISHED');
    spectator.click('.save-bar button');

    expect(updatePlant).toHaveBeenCalledTimes(1);
    const [id, body] = updatePlant.mock.calls[0];
    expect(id).toBe('pl1');
    expect(body).toMatchObject({ publication: 'PUBLISHED', growthForm: 'EPIPHYTE', placement: 'FOREGROUND', light: 'LOW', co2: 'NOT_NEEDED', maxHeightCm: 12, ghMin: 3, ghMax: 15, imageUrl: null, botanicalFamily: 'Araceae' });
    expect(body.sources).toEqual(['Anubias barteri', 'https://example.org/a']);
    expect(body.translations.map((t: { locale: string }) => t.locale)).toEqual(['pt-BR', 'es']);
    expect(body).not.toHaveProperty('lastReviewedAt');
    expect(spectator.query('.status-line')).toHaveText('Salvo (Publicado)');
  });

  it('stamps the review date only when "mark as reviewed" is ticked, and clears empty optional values', () => {
    spectator.click('input[formControlName="markReviewed"]');
    spectator.typeInElement('', '#pl-ghmin');
    spectator.typeInElement('', '#pl-family');
    spectator.click('.save-bar button');
    const body = updatePlant.mock.calls[0][1];
    expect(typeof body.lastReviewedAt).toBe('string');
    expect(body.ghMin).toBeNull();
    expect(body.botanicalFamily).toBeNull();
  });

  it('refuses inverted ranges without calling the API', () => {
    spectator.typeInElement('30', '#pl-tmin');
    spectator.click('.save-bar button');
    expect(updatePlant).not.toHaveBeenCalled();
    expect(spectator.query('.status-line .error-text')).toHaveText('O mínimo não pode ser maior que o máximo');
  });

  it('shows an error when the save fails and a message when the plant does not exist', () => {
    updatePlant.mockReturnValue(throwError(() => new Error('500')));
    spectator.click('.save-bar button');
    expect(spectator.query('.status-line .error-text')).toHaveText('Não foi possível salvar');

    getPlant.mockReturnValue(throwError(() => new Error('404')));
    const missing = createComponent();
    missing.detectChanges();
    expect(missing.query('[role="alert"]')).toHaveText('Planta não encontrada');
  });
});
