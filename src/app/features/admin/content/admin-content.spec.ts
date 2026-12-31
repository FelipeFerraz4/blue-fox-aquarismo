import { Location } from '@angular/common';
import { provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of, throwError } from 'rxjs';

import { ConfirmService } from '../../../core/services/confirm/confirm.service';
import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { Biome, Equipment, Plant, Species } from '../../../shared/model/types/aquarismo';
import { Post } from '../../../shared/model/types/post';
import { AdminContent } from './admin-content';

const species = (slug: string, name: string, publication: string) =>
  ({ id: slug, slug, commonName: name, scientificName: `${name} sp.`, otherNames: [], publication, imageUrl: null, adultSizeCm: 5, minVolumeL: 20, tempMinC: 24, tempMaxC: 28, difficulty: 'BEGINNER', lastReviewedAt: null, views: 3, family: null }) as unknown as Species;
const biome = { id: 'b1', slug: 'amazonia', name: 'Amazônia', region: null, views: 9, publication: 'REVIEWED', imageUrl: null, description: '', tempMinC: 24, tempMaxC: 28, phMin: 6, phMax: 7, techLevel: 'LOW', species: [] } as unknown as Biome;
const heater = { id: 'e1', slug: 'aquecedor', name: 'Aquecedor', type: 'HEATER', publication: 'DRAFT', description: '', sizingNote: null, techLevel: 'LOW', minVolumeL: null, maxVolumeL: null, guideSlug: null } as unknown as Equipment;

const plant = { id: 'pl1', slug: 'anubias-barteri-nana', commonName: 'Anúbias-nana', scientificName: 'Anubias barteri var. nana', otherNames: [], botanicalFamily: 'Araceae', region: null, publication: 'REVIEWED', imageUrl: null, placement: 'FOREGROUND', maxHeightCm: 12, tempMinC: 22, tempMaxC: 28, light: 'LOW', difficulty: 'BEGINNER', lastReviewedAt: null, views: 2 } as unknown as Plant;

const post = (id: string, title: string, published: boolean, category = 'Peixes') =>
  ({ id, slug: id, title, description: '', imageUrl: '', readingTime: '6 min', published, views: 10, categoryId: category.toLowerCase(), categoryName: category, publishedAt: '2026-10-19T00:00:00.000Z' }) as unknown as Post;

describe('AdminContent', () => {
  let spectator: Spectator<AdminContent>;
  const api = {
    listPosts: jest.fn(),
    setPostPublished: jest.fn(),
    listSpecies: jest.fn(),
    listBiomes: jest.fn(),
    listEquipment: jest.fn(),
    listPlants: jest.fn(),
    updatePlant: jest.fn(),
    updateSpecies: jest.fn(),
    setBiomePublication: jest.fn(),
    setEquipmentPublication: jest.fn(),
    suspendCatalogItem: jest.fn(),
    reactivateCatalogItem: jest.fn(),
  };
  const ask = jest.fn();
  const askReason = jest.fn();
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    spectator.detectChanges();
  };
  const createComponent = createComponentFactory({
    component: AdminContent,
    providers: [provideRouter([]), { provide: AdminApiService, useValue: api }, { provide: ConfirmService, useValue: { ask, askReason } }],
    detectChanges: false,
  });
  const titles = () => spectator.queryAll('.item-card h2').map((h) => h.textContent?.trim());
  const buttons = (card: number) => spectator.queryAll('.item-card')[card].querySelectorAll('.actions .btn');

  beforeEach(() => {
    jest.clearAllMocks();
    ask.mockResolvedValue(true);
    api.listPosts.mockReturnValue(of([post('p2', 'Rascunho novo', false, 'Equipamentos'), post('p1', 'Guia do Betta', true)]));
    api.listSpecies.mockReturnValue(of([species('guppy', 'Guppy', 'PUBLISHED'), species('betta-splendens', 'Betta', 'REVIEWED')]));
    api.listBiomes.mockReturnValue(of([biome]));
    api.listEquipment.mockReturnValue(of([heater]));
    api.listPlants.mockReturnValue(of([]));
    spectator = createComponent();
    spectator.detectChanges();
  });

  it('shows articles, species, biomes and equipment together, with a count per type', () => {
    expect(titles()).toEqual(['Guia do Betta', 'Rascunho novo', 'Betta', 'Guppy', 'Amazônia', 'Aquecedor']);
    expect(spectator.queryAll('.chip .count').map((c) => c.textContent?.trim())).toEqual(['6', '2', '2', '0', '1', '1']);
  });

  it('filters by type and search, keeps them in the URL and clears them', () => {
    const replace = jest.spyOn(spectator.inject(Location), 'replaceState');
    spectator.click(spectator.queryAll('.chip')[4]);
    expect(titles()).toEqual(['Amazônia']);
    expect(replace).toHaveBeenLastCalledWith(expect.any(String), 'type=biome');

    spectator.click(spectator.queryAll('.chip')[0]);
    spectator.typeInElement('guppy', '#cat-q');
    expect(titles()).toEqual(['Guppy']);
    expect(replace).toHaveBeenLastCalledWith(expect.any(String), 'q=guppy');

    spectator.click('.summary .link');
    expect(titles()).toHaveLength(6);
  });

  it('offers edit, preview and the right publication action on every kind', () => {
    expect([...buttons(2)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Publicar', 'Suspender']);
    expect([...buttons(3)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Tirar do ar', 'Suspender']);
    expect([...buttons(4)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Publicar', 'Suspender']);
    expect([...buttons(5)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Marcar revisado', 'Publicar', 'Suspender']);
  });

  it('publishes after confirming in the modal and updates only the status on the card', async () => {
    api.updateSpecies.mockReturnValue(of({ publication: 'PUBLISHED', commonName: 'Betta (en)' }));
    ask.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    spectator.click(buttons(2)[2] as HTMLElement);
    await settle();
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ confirmLabel: 'Publicar' }));
    expect(api.updateSpecies).not.toHaveBeenCalled();

    spectator.click(buttons(2)[2] as HTMLElement);
    await settle();
    expect(api.updateSpecies).toHaveBeenCalledWith('betta-splendens', { publication: 'PUBLISHED' });
    expect(titles()[2]).toBe('Betta');
    expect(spectator.queryAll('.item-card')[2].querySelector('.state')).toHaveText('Publicado');
    expect(spectator.query('.status-line')).toHaveText('Publicado');
  });

  it('reports a failure and keeps the status', async () => {
    api.setEquipmentPublication.mockReturnValue(throwError(() => new Error('500')));
    spectator.click(buttons(5)[3] as HTMLElement);
    await settle();
    expect(api.setEquipmentPublication).toHaveBeenCalledWith('e1', 'PUBLISHED');
    expect(spectator.query('.status-line .error-text')).toHaveText('Não foi possível atualizar Aquecedor');
    expect(spectator.queryAll('.item-card')[5].querySelector('.state')).toHaveText('Rascunho');
  });

  it('shows an article card without edit, with its own publish and unpublish actions', () => {
    expect([...buttons(0)].map((b) => b.textContent?.trim())).toEqual(['Ver no site', 'Despublicar']);
    expect([...buttons(1)].map((b) => b.textContent?.trim())).toEqual(['Ver no site', 'Publicar']);
    expect(spectator.queryAll('.item-card')[0].querySelector('.meta')).toHaveText('Texto no código');
  });

  it('takes a published item offline only after the modal is confirmed, and marking reviewed does not ask', async () => {
    api.updateSpecies.mockReturnValue(of({ publication: 'REVIEWED' }));
    ask.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    spectator.click(buttons(3)[2] as HTMLElement); // Guppy, publicado: Tirar do ar
    await settle();
    expect(ask).toHaveBeenLastCalledWith(expect.objectContaining({ confirmLabel: 'Tirar do ar', danger: true }));
    expect(api.updateSpecies).not.toHaveBeenCalled();

    spectator.click(buttons(3)[2] as HTMLElement);
    await settle();
    expect(api.updateSpecies).toHaveBeenCalledWith('guppy', { publication: 'REVIEWED' });

    ask.mockClear();
    api.setEquipmentPublication.mockReturnValue(of({ publication: 'REVIEWED' }));
    spectator.click(buttons(5)[2] as HTMLElement); // Aquecedor, rascunho: Marcar revisado
    await settle();
    expect(ask).not.toHaveBeenCalled();
    expect(api.setEquipmentPublication).toHaveBeenCalledWith('e1', 'REVIEWED');
  });

  it('publishes and unpublishes an article through the posts API', async () => {
    api.setPostPublished.mockImplementation((id: string, published: boolean) => of({ id, published }));

    spectator.click(buttons(1)[1] as HTMLElement);
    await settle();
    expect(api.setPostPublished).toHaveBeenLastCalledWith('p2', true);
    expect(spectator.queryAll('.item-card')[1].querySelector('.state')).toHaveText('Publicado');

    spectator.click(buttons(0)[1] as HTMLElement);
    await settle();
    expect(api.setPostPublished).toHaveBeenLastCalledWith('p1', false);
    expect(spectator.queryAll('.item-card')[0].querySelector('.state')).toHaveText('Rascunho');
  });

  it('filters articles by category', () => {
    spectator.click(spectator.queryAll('.chip')[1]);
    spectator.selectOption('#cat-group', 'equipamentos');
    expect(titles()).toEqual(['Rascunho novo']);
  });

  it('shows the views on every kind of card and can sort by the most viewed', () => {
    expect(spectator.queryAll('.item-card')[4].querySelector('.meta')).toHaveText('Visualizações: 9');
    spectator.selectOption('#cat-sort', 'views');
    expect(titles()[0]).toBe('Guia do Betta');
    expect(titles()[1]).toBe('Rascunho novo');
    expect(spectator.inject(Location).path()).toContain('sort=views');
  });

  describe('suspension', () => {
    const suspendedBetta = { ...species('betta-splendens', 'Betta', 'PUBLISHED'), status: 'SUSPENDED', suspensionReason: 'Faixa de pH errada' } as unknown as Species;
    const withSuspended = () => {
      api.listSpecies.mockReturnValue(of([species('guppy', 'Guppy', 'PUBLISHED'), suspendedBetta]));
      spectator = createComponent();
      spectator.detectChanges();
    };

    it('hides suspended items by default, says how many are hidden and shows only them on request', () => {
      withSuspended();
      expect(titles()).not.toContain('Betta');
      expect(spectator.query('.summary')).toHaveText('Suspensos ocultos: 1');
      expect(spectator.queryAll('.chip .count')[0]).toHaveText('5');

      spectator.click('.summary .link:last-of-type');
      expect(titles()).toEqual(['Betta']);
      expect(spectator.queryAll('.item-card')[0].querySelector('.state')).toHaveText('Suspenso');
      expect(spectator.queryAll('.item-card')[0].querySelector('.suspension')).toHaveText('Faixa de pH errada');
      expect(spectator.inject(Location).path()).toContain('status=SUSPENDED');
      expect([...buttons(0)].map((b) => b.textContent?.trim())).toEqual(['Editar', 'Ver no site', 'Reativar']);
    });

    it('asks for a reason, suspends through the API and moves the card to the suspended list', async () => {
      askReason.mockResolvedValueOnce(null).mockResolvedValueOnce('Dados em revisão');
      api.suspendCatalogItem.mockReturnValue(of(undefined));

      spectator.click(buttons(3)[3] as HTMLElement); // Guppy
      await settle();
      expect(askReason).toHaveBeenCalledWith(expect.objectContaining({ confirmLabel: 'Suspender', danger: true, minLength: 5 }));
      expect(api.suspendCatalogItem).not.toHaveBeenCalled();

      spectator.click(buttons(3)[3] as HTMLElement);
      await settle();
      expect(api.suspendCatalogItem).toHaveBeenCalledWith('species', 'guppy', 'Dados em revisão');
      expect(titles()).not.toContain('Guppy');
      expect(spectator.query('.status-line')).toHaveText('Guppy: suspenso');
      expect(spectator.query('.summary')).toHaveText('Suspensos ocultos: 1');
    });

    it('reactivates after confirming and brings the card back to the normal list', async () => {
      withSuspended();
      api.reactivateCatalogItem.mockReturnValue(of(undefined));
      spectator.click('.summary .link:last-of-type');

      spectator.click(buttons(0)[2] as HTMLElement);
      await settle();
      expect(api.reactivateCatalogItem).toHaveBeenCalledWith('species', 'betta-splendens');
      expect(spectator.query('.empty')).toBeTruthy();
    });

    it('never offers suspension on articles', () => {
      expect([...buttons(0)].map((b) => b.textContent?.trim())).not.toContain('Suspender');
    });
  });

  describe('plants', () => {
    const withPlant = () => {
      api.listPlants.mockReturnValue(of([plant]));
      spectator = createComponent();
      spectator.detectChanges();
    };

    it('lists a plant between the species and the biomes, with its own edit and preview links', () => {
      withPlant();
      expect(titles()).toEqual(['Guia do Betta', 'Rascunho novo', 'Betta', 'Guppy', 'Anúbias-nana', 'Amazônia', 'Aquecedor']);
      const card = spectator.queryAll('.item-card')[4];
      expect(card.querySelector('.kind-tag')).toHaveText('Planta');
      expect(card.querySelector('.facts')).toHaveText('12 cm');
      expect(card.querySelector('.meta')).toHaveText('Sem revisão');
      const links = [...card.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(links).toEqual(['/admin/content/plants/anubias-barteri-nana', '/admin/preview/plants/anubias-barteri-nana']);
    });

    it('publishes a plant through the plant API', async () => {
      withPlant();
      api.updatePlant.mockReturnValue(of({ publication: 'PUBLISHED' }));
      spectator.click(buttons(4)[2] as HTMLElement);
      await settle();
      expect(api.updatePlant).toHaveBeenCalledWith('pl1', { publication: 'PUBLISHED' });
      expect(spectator.queryAll('.item-card')[4].querySelector('.state')).toHaveText('Publicado');
    });

    it('suspends a plant through the plants path of the API', async () => {
      withPlant();
      askReason.mockResolvedValueOnce('Dados em revisão');
      api.suspendCatalogItem.mockReturnValue(of(undefined));
      spectator.click(buttons(4)[3] as HTMLElement);
      await settle();
      expect(api.suspendCatalogItem).toHaveBeenCalledWith('plants', 'pl1', 'Dados em revisão');
      expect(titles()).not.toContain('Anúbias-nana');
    });
  });
});
