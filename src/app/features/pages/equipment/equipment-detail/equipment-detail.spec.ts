import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Equipment } from '../../../../shared/model/types/aquarismo';
import { EquipmentDetail } from './equipment-detail';

const heater = {
  id: 'e1', slug: 'aquecedor', locale: 'pt-BR', name: 'Aquecedor com termostato', description: 'Mantém a água na temperatura.', type: 'HEATER',
  sizingNote: 'De 0,5 a 1 W por litro.', imageUrl: null, techLevel: 'LOW', minVolumeL: 20, maxVolumeL: null,
  sizingUnit: 'WATTS_PER_LITER', sizingMin: 0.5, sizingMax: 1, guideSlug: 'aquarium-heater-guide',
} as unknown as Equipment;

describe('EquipmentDetail', () => {
  let spectator: Spectator<EquipmentDetail>;
  const getEquipment = jest.fn();
  const incrementEquipmentViews = jest.fn(() => of(undefined));
  const updateMetadata = jest.fn();

  const createComponent = createComponentFactory({
    component: EquipmentDetail,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { getEquipment, incrementEquipmentViews } },
      { provide: SeoService, useValue: { updateMetadata } },
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ slug: 'aquecedor' })) } },
    ],
    detectChanges: false,
  });

  beforeEach(() => jest.clearAllMocks());

  it('shows the type, the tank range, the sizing rule and the guide', () => {
    getEquipment.mockReturnValue(of(heater));
    spectator = createComponent();
    spectator.detectChanges();

    expect(incrementEquipmentViews).toHaveBeenCalledWith('aquecedor');
    expect(spectator.query('h1')).toHaveText('Aquecedor com termostato');
    expect(spectator.query('.subtitle')).toHaveText('Aquecedor');
    expect(spectator.query('.note')).toHaveText('De 0,5 a 1 W por litro.');
    const rows = spectator.queryAll('tbody tr').map((r) => r.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows).toContain('Aquário indicadoA partir de 20 litros');
    expect(rows).toContain('Regra de dimensionamento0.5 – 1 W por litro');
    expect(spectator.query('.figure')).toBeNull();
    expect(spectator.query('.guide a')?.getAttribute('href')).toBe('/articles/aquarium-heater-guide');
  });

  it('shows a not-found message when the equipment is not published', () => {
    getEquipment.mockReturnValue(throwError(() => new Error('404')));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('h1')).toHaveText('Equipamento não encontrado');
  });
});
