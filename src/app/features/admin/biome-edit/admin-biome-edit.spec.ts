import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { Biome } from '../../../shared/model/types/aquarismo';
import { AdminBiomeEdit } from './admin-biome-edit';

const biome = (locale: string, name: string) =>
  ({ id: 'b1', slug: 'amazonia', locale, name, region: null, description: `Descrição ${name}`, substrate: null, hardscape: null, plants: null, imageUrl: null,
    publication: 'REVIEWED', tempMinC: 24, tempMaxC: 28, phMin: 5, phMax: 7, ghMin: null, ghMax: null, current: 'LOW', light: 'MEDIUM', techLevel: 'LOW', species: [] }) as unknown as Biome;

describe('AdminBiomeEdit', () => {
  let spectator: Spectator<AdminBiomeEdit>;
  const getBiome = jest.fn();
  const updateBiome = jest.fn();
  const createComponent = createComponentFactory({
    component: AdminBiomeEdit,
    providers: [
      provideRouter([]),
      { provide: AdminApiService, useValue: { getBiome, updateBiome } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ slug: 'amazonia' }) } } },
    ],
    detectChanges: false,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Inglês traduzido; espanhol sem tradução: a API devolve o português.
    getBiome.mockImplementation((_slug: string, lang: string) => of(lang === 'en' ? biome('en', 'Amazon') : biome('pt-BR', 'Amazônia')));
    updateBiome.mockReturnValue(of({ publication: 'PUBLISHED', imageUrl: 'assets/images/aquariums/aquarium5.webp' }));
    spectator = createComponent();
    spectator.detectChanges();
  });

  it('loads one text per language and leaves an untranslated one empty', () => {
    expect(getBiome).toHaveBeenCalledTimes(3);
    expect(spectator.query<HTMLInputElement>('#bi-name-pt-BR')?.value).toBe('Amazônia');
    expect(spectator.query<HTMLInputElement>('#bi-name-en')?.value).toBe('Amazon');
    expect(spectator.query<HTMLInputElement>('#bi-name-es')?.value).toBe('');
  });

  it('saves the changes, sending only the languages that were filled in', () => {
    spectator.typeInElement('assets/images/aquariums/aquarium5.webp', '#bi-image');
    spectator.selectOption('#bi-publication', 'PUBLISHED');
    spectator.dispatchFakeEvent('form', 'submit');

    const [id, changes] = updateBiome.mock.calls[0];
    expect(id).toBe('b1');
    expect(changes).toMatchObject({ publication: 'PUBLISHED', imageUrl: 'assets/images/aquariums/aquarium5.webp', ghMin: null, tempMinC: 24 });
    expect(changes.translations.map((t: { locale: string }) => t.locale)).toEqual(['pt-BR', 'en']);
    expect(spectator.query('.status-line')).toHaveText('Salvo (Publicado)');
    expect(spectator.query('img.preview')).toExist();
  });

  it('refuses to save when the minimum is above the maximum', () => {
    spectator.typeInElement('30', '#bi-tmin');
    spectator.dispatchFakeEvent('form', 'submit');
    expect(updateBiome).not.toHaveBeenCalled();
    expect(spectator.query('.status-line')).toHaveText('O mínimo não pode ser maior que o máximo');
  });
});
