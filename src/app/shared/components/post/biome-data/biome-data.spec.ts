import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { Biome } from '../../../model/types/aquarismo';
import { BiomeData } from './biome-data';

const biome = {
  id: 'b1',
  slug: 'amazonia',
  locale: 'pt-BR',
  name: 'Amazônia',
  tempMinC: 24,
  tempMaxC: 28,
  phMin: 5,
  phMax: 7,
  ghMin: 0,
  ghMax: 8,
  khMin: 3,
  khMax: 6,
  current: 'LOW',
  light: 'MEDIUM',
  techLevel: 'LOW',
  species: [{ id: 's1', slug: 'paracheirodon-innesi', scientificName: 'Paracheirodon innesi', commonName: 'Neon' }],
} as unknown as Biome;

describe('BiomeData', () => {
  let spectator: Spectator<BiomeData>;
  const getBiome = jest.fn();

  const createComponent = createComponentFactory({
    component: BiomeData,
    providers: [{ provide: CatalogService, useValue: { getBiome } }],
    detectChanges: false,
  });

  it('shows the parameters and species of a published biome', () => {
    getBiome.mockReturnValue(of(biome));
    spectator = createComponent({ props: {}, detectChanges: false });
    spectator.fixture.componentRef.setInput('slug', 'amazonia');
    spectator.detectChanges();

    expect(getBiome).toHaveBeenCalledWith('amazonia');
    expect(spectator.query('h3')).toHaveText('Amazônia');
    const cells = spectator.queryAll('tbody td').map((c) => c.textContent?.trim());
    expect(cells).toContain('24 – 28 °C');
    expect(cells).toContain('5 – 7');
    expect(cells).toContain('0 – 8 °dGH');
    expect(cells).toContain('3 – 6 °dKH');
    expect(spectator.query('.species-line')).toHaveText('Neon');
    expect(spectator.query('section')?.getAttribute('lang')).toBe('pt-BR');
  });

  it('renders nothing when the biome is not available (e.g. not published)', () => {
    getBiome.mockReturnValue(throwError(() => new Error('404')));
    spectator = createComponent({ detectChanges: false });
    spectator.fixture.componentRef.setInput('slug', 'x');
    spectator.detectChanges();
    expect(spectator.query('section')).toBeNull();
  });
});
