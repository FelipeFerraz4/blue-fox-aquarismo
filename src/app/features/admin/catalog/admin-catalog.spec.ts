import { Location } from '@angular/common';
import { provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of, throwError } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { Biome, Equipment, Species } from '../../../shared/model/types/aquarismo';
import { AdminCatalog } from './admin-catalog';

const species = (slug: string, name: string, publication: string) =>
  ({ id: slug, slug, commonName: name, scientificName: `${name} sp.`, otherNames: [], publication, imageUrl: null, adultSizeCm: 5, minVolumeL: 20, tempMinC: 24, tempMaxC: 28, difficulty: 'BEGINNER', lastReviewedAt: null, views: 3, family: null }) as unknown as Species;
const biome = { id: 'b1', slug: 'amazonia', name: 'Amazônia', region: null, publication: 'REVIEWED', imageUrl: null, description: '', tempMinC: 24, tempMaxC: 28, phMin: 6, phMax: 7, techLevel: 'LOW', species: [] } as unknown as Biome;
const heater = { id: 'e1', slug: 'aquecedor', name: 'Aquecedor', type: 'HEATER', publication: 'DRAFT', description: '', sizingNote: null, techLevel: 'LOW', minVolumeL: null, maxVolumeL: null, guideSlug: null } as unknown as Equipment;

describe('AdminCatalog', () => {
  let spectator: Spectator<AdminCatalog>;
  const api = {
    listSpecies: jest.fn(),
    listBiomes: jest.fn(),
    listEquipment: jest.fn(),
    updateSpecies: jest.fn(),
    setBiomePublication: jest.fn(),
    setEquipmentPublication: jest.fn(),
  };
  const createComponent = createComponentFactory({
    component: AdminCatalog,
    providers: [provideRouter([]), { provide: AdminApiService, useValue: api }],
    detectChanges: false,
  });
  const titles = () => spectator.queryAll('.item-card h2').map((h) => h.textContent?.trim());
  const buttons = (card: number) => spectator.queryAll('.item-card')[card].querySelectorAll('.actions .btn');

  beforeEach(() => {
    jest.clearAllMocks();
    api.listSpecies.mockReturnValue(of([species('guppy', 'Guppy', 'PUBLISHED'), species('betta-splendens', 'Betta', 'REVIEWED')]));
    api.listBiomes.mockReturnValue(of([biome]));
    api.listEquipment.mockReturnValue(of([heater]));
    spectator = createComponent();
    spectator.detectChanges();
  });

  it('shows species, biomes and equipment together, with a count per type', () => {
    expect(titles()).toEqual(['Betta', 'Guppy', 'Amazônia', 'Aquecedor']);
    expect(spectator.queryAll('.chip .count').map((c) => c.textContent?.trim())).toEqual(['4', '2', '1', '1']);
  });

  it('filters by type and search, keeps them in the URL and clears them', () => {
    const replace = jest.spyOn(spectator.inject(Location), 'replaceState');
    spectator.click(spectator.queryAll('.chip')[2]);
    expect(titles()).toEqual(['Amazônia']);
    expect(replace).toHaveBeenLastCalledWith(expect.any(String), 'type=biome');

    spectator.click(spectator.queryAll('.chip')[0]);
    spectator.typeInElement('guppy', '#cat-q');
    expect(titles()).toEqual(['Guppy']);
    expect(replace).toHaveBeenLastCalledWith(expect.any(String), 'q=guppy');

    spectator.click('.summary .link');
    expect(titles()).toHaveLength(4);
  });

  it('offers edit, preview and the right publication action on every kind', () => {
    expect([...buttons(0)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Publicar']);
    expect([...buttons(1)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Tirar do ar']);
    expect([...buttons(2)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Publicar']);
    expect([...buttons(3)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Marcar revisado', 'Publicar']);
  });

  it('publishes after confirming and updates only the status on the card', () => {
    api.updateSpecies.mockReturnValue(of({ publication: 'PUBLISHED', commonName: 'Betta (en)' }));
    jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);

    spectator.click(buttons(0)[2] as HTMLElement);
    expect(api.updateSpecies).not.toHaveBeenCalled();

    spectator.click(buttons(0)[2] as HTMLElement);
    expect(api.updateSpecies).toHaveBeenCalledWith('betta-splendens', { publication: 'PUBLISHED' });
    expect(titles()[0]).toBe('Betta');
    expect(spectator.queryAll('.item-card')[0].querySelector('.state')).toHaveText('Publicado');
    expect(spectator.query('.status-line')).toHaveText('Publicado');
  });

  it('reports a failure and keeps the status', () => {
    api.setEquipmentPublication.mockReturnValue(throwError(() => new Error('500')));
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    spectator.click(buttons(3)[3] as HTMLElement);
    expect(api.setEquipmentPublication).toHaveBeenCalledWith('e1', 'PUBLISHED');
    expect(spectator.query('.status-line .error-text')).toHaveText('Não foi possível atualizar Aquecedor');
    expect(spectator.queryAll('.item-card')[3].querySelector('.state')).toHaveText('Rascunho');
  });
});
