import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { PostService } from '../../../../core/services/post/post';
import { Post } from '../../../../shared/model/types/post';
import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Equipment } from '../../../../shared/model/types/aquarismo';
import { EquipmentDetail } from './equipment-detail';

const heater = {
  id: 'e1', slug: 'aquecedor', locale: 'pt-BR', name: 'Aquecedor com termostato', description: 'Mantém a água na temperatura.', type: 'HEATER',
  sizingNote: 'De 0,5 a 1 W por litro.', imageUrl: null, techLevel: 'LOW', minVolumeL: 20, maxVolumeL: null,
  sizingUnit: 'WATTS_PER_LITER', sizingMin: 0.5, sizingMax: 1, guideSlug: 'aquarium-heater-guide',
  howItWorks: 'Tem uma resistência.\nO termostato liga e desliga.',
  types: 'Submerso: o mais comum.\nTermostato fixo: já vem ajustado.',
  howToUse: 'Calcule a potência.\nInstale perto do filtro.\nEspere 15 minutos.',
} as unknown as Equipment;
const filter = { id: 'e2', slug: 'filtro-interno', name: 'Filtro interno', type: 'FILTER', description: 'Limpa a água.', imageUrl: 'assets/images/equipment/internal-aquarium-filter1.webp' } as unknown as Equipment;

describe('EquipmentDetail', () => {
  let spectator: Spectator<EquipmentDetail>;
  const getEquipment = jest.fn();
  const incrementEquipmentViews = jest.fn(() => of(undefined));
  const listEquipment = jest.fn(() => of([heater, filter]));
  const getPublishedPosts = jest.fn(() => of([] as Post[]));
  const updateMetadata = jest.fn();

  const createComponent = createComponentFactory({
    component: EquipmentDetail,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { getEquipment, incrementEquipmentViews, listEquipment } },
      { provide: PostService, useValue: { getPublishedPosts } },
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
    expect(spectator.query('.guide a.guide-btn')?.getAttribute('href')).toBe('/articles/aquarium-heater-guide');
  });

  it('explains what it is, the types and the steps, one line per paragraph, item or step', () => {
    getEquipment.mockReturnValue(of(heater));
    spectator = createComponent();
    spectator.detectChanges();

    const h2 = spectator.queryAll('h2').map((h) => h.textContent?.trim());
    expect(h2).toEqual(expect.arrayContaining(['O que é e como funciona', 'Tipos e faixas que você encontra', 'Como usar, passo a passo']));
    expect(spectator.queryAll('.text-block p').map((p) => p.textContent?.trim())).toEqual(['Tem uma resistência.', 'O termostato liga e desliga.']);
    expect(spectator.queryAll('ul.bullets li')).toHaveLength(2);
    expect(spectator.queryAll('ol.steps li').map((li) => li.textContent?.trim())).toEqual(['Calcule a potência.', 'Instale perto do filtro.', 'Espere 15 minutos.']);
  });

  it('lists the other equipment, never the current one', () => {
    getEquipment.mockReturnValue(of(heater));
    spectator = createComponent();
    spectator.detectChanges();

    expect(spectator.queryAll('app-equipment-cards .card').map((c) => c.getAttribute('href'))).toEqual(['/equipment/filtro-interno']);
    expect(spectator.query('app-equipment-cards')).toHaveText('Filtro');
  });

  it('shows up to three published related articles, never the guide of the button nor a draft', () => {
    const post = (slug: string) => ({ id: slug, slug, title: `T ${slug}`, description: 'd', readingTime: '5 min', imageUrl: '' }) as unknown as Post;
    // o guia (botão) e o de seleção estão publicados; 'aquarium-shopping-list-by-size' é rascunho e não vem da API
    getPublishedPosts.mockReturnValue(of(['aquarium-heater-guide', 'aquarium-selection-guide', 'betta-fish-7-care-tips'].map(post)));
    getEquipment.mockReturnValue(of(heater));
    spectator = createComponent();
    spectator.detectChanges();

    const links = spectator.queryAll('.related-posts a').map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/articles/betta-fish-7-care-tips', '/articles/aquarium-selection-guide']);
  });

  it('hides the related articles when none is published', () => {
    getPublishedPosts.mockReturnValue(of([]));
    getEquipment.mockReturnValue(of(heater));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('.related-posts')).toBeNull();
  });

  it('hides the explanation sections when the texts are empty', () => {
    getEquipment.mockReturnValue(of({ ...heater, howItWorks: null, types: '', howToUse: null }));
    spectator = createComponent();
    spectator.detectChanges();
    const h2 = spectator.queryAll('h2').map((h) => h.textContent?.trim());
    expect(h2).not.toContain('O que é e como funciona');
    expect(h2).not.toContain('Como usar, passo a passo');
    expect(spectator.query('ol.steps')).toBeNull();
  });

  it('shows a not-found message when the equipment is not published', () => {
    getEquipment.mockReturnValue(throwError(() => new Error('404')));
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('h1')).toHaveText('Equipamento não encontrado');
  });
});
