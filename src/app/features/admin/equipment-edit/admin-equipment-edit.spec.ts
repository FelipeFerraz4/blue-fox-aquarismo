import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { Equipment } from '../../../shared/model/types/aquarismo';
import { AdminEquipmentEdit } from './admin-equipment-edit';

const heater = (locale: string, name: string) =>
  ({ id: 'e1', slug: 'aquecedor', locale, name, description: `Descrição ${name}`, sizingNote: 'Regra', howItWorks: 'Como funciona', types: 'Tipo A\nTipo B', howToUse: 'Passo 1\nPasso 2', type: 'HEATER', techLevel: 'LOW', publication: 'DRAFT',
    minVolumeL: 20, maxVolumeL: 200, sizingUnit: 'WATTS_PER_LITER', sizingMin: 0.5, sizingMax: 1, guideSlug: 'aquarium-heater-guide', imageUrl: null }) as unknown as Equipment;

describe('AdminEquipmentEdit', () => {
  let spectator: Spectator<AdminEquipmentEdit>;
  const getEquipment = jest.fn();
  const updateEquipment = jest.fn();
  const createComponent = createComponentFactory({
    component: AdminEquipmentEdit,
    providers: [
      provideRouter([]),
      { provide: AdminApiService, useValue: { getEquipment, updateEquipment } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ slug: 'aquecedor' }) } } },
    ],
    detectChanges: false,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    getEquipment.mockImplementation((_slug: string, lang: string) => of(lang === 'es' ? heater('es', 'Calentador') : heater('pt-BR', 'Aquecedor')));
    updateEquipment.mockReturnValue(of({ publication: 'DRAFT', imageUrl: null }));
    spectator = createComponent();
    spectator.detectChanges();
  });

  it('loads the data and one text per language', () => {
    expect(spectator.query<HTMLInputElement>('#eq-name-pt-BR')?.value).toBe('Aquecedor');
    expect(spectator.query<HTMLInputElement>('#eq-name-es')?.value).toBe('Calentador');
    expect(spectator.query<HTMLInputElement>('#eq-name-en')?.value).toBe('');
    expect(spectator.query<HTMLInputElement>('#eq-guide')?.value).toBe('aquarium-heater-guide');
  });

  it('saves the image and clears an emptied guide', () => {
    spectator.typeInElement('assets/images/equipment/aquecedor.webp', '#eq-image');
    spectator.typeInElement('', '#eq-guide');
    spectator.dispatchFakeEvent('form', 'submit');

    const [id, changes] = updateEquipment.mock.calls[0];
    expect(id).toBe('e1');
    expect(changes).toMatchObject({ imageUrl: 'assets/images/equipment/aquecedor.webp', guideSlug: null, type: 'HEATER', minVolumeL: 20, sizingUnit: 'WATTS_PER_LITER' });
    expect(changes.translations.map((t: { locale: string }) => t.locale)).toEqual(['pt-BR', 'es']);
    expect(spectator.query('.status-line')).toHaveText('Salvo (Rascunho)');
  });

  it('loads and saves the explanation texts so that saving does not wipe them', () => {
    expect(spectator.query<HTMLTextAreaElement>('#eq-types-pt-BR')?.value).toBe('Tipo A\nTipo B');
    spectator.typeInElement('Passo 1\nPasso 2\nPasso 3', '#eq-use-pt-BR');
    spectator.dispatchFakeEvent('form', 'submit');

    const ptBr = updateEquipment.mock.calls[0][1].translations.find((t: { locale: string }) => t.locale === 'pt-BR');
    expect(ptBr).toMatchObject({ howItWorks: 'Como funciona', types: 'Tipo A\nTipo B', howToUse: 'Passo 1\nPasso 2\nPasso 3' });
  });

  it('refuses to save when the minimum volume is above the maximum', () => {
    spectator.typeInElement('500', '#eq-vmin');
    spectator.dispatchFakeEvent('form', 'submit');
    expect(updateEquipment).not.toHaveBeenCalled();
  });
});
