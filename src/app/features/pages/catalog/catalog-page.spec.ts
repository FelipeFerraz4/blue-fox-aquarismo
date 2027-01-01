import { Location } from '@angular/common';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of } from 'rxjs';

import { CatalogIndex } from '../../../core/services/aquarismo/catalog-index';
import { SeoService } from '../../../core/services/seo/seo-service';
import { CatalogEntry } from '../../../shared/model/catalog-entries';
import { CatalogPage } from './catalog-page';

const entry = (kind: CatalogEntry['kind'], slug: string, title: string, over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  kind, slug, title, subtitle: null, imageUrl: null, link: `/${kind}/${slug}`, meta: null, views: 0, date: null, search: title.toLowerCase(), ...over,
});
const entries = [
  entry('article', 'guia', 'Guia de filtros', { link: '/articles/guia', search: 'guia de filtros' }),
  entry('fish', 'betta', 'Betta', { subtitle: 'Betta splendens', link: '/fish/betta', search: 'betta splendens' }),
  entry('plant', 'anubias', 'Anúbias', { link: '/plants/anubias', search: 'anubias', meta: { key: 'PLANTS.PLACEMENT_VALUE.FOREGROUND' } }),
  entry('equipment', 'filtro', 'Filtro canister', { link: '/equipment/filtro', search: 'filtro canister', meta: { key: 'EQUIPMENT_TYPE.FILTER' } }),
];

describe('CatalogPage', () => {
  let spectator: Spectator<CatalogPage>;
  const query = { q: null as string | null, type: null as string | null };
  const createComponent = createComponentFactory({
    component: CatalogPage,
    providers: [
      provideRouter([]),
      { provide: CatalogIndex, useValue: { load: () => of(entries) } },
      { provide: SeoService, useValue: { updateMetadata: jest.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: (k: string) => (query as Record<string, string | null>)[k] ?? null } } } },
    ],
    detectChanges: false,
  });

  const open = () => {
    spectator = createComponent();
    spectator.detectChanges();
  };
  const tabs = () => spectator.queryAll('.kind').map((b) => b.textContent?.replace(/\s+/g, ' ').trim());
  const titles = () => spectator.queryAll('.card h3 a').map((a) => a.textContent?.trim());

  beforeEach(() => {
    query.q = null;
    query.type = null;
  });

  it('shows every kind in sections, with a tab and a count for each kind that exists', () => {
    open();
    expect(tabs()).toEqual(['Tudo 4', 'Peixes 1', 'Plantas 1', 'Equipamentos 1', 'Artigos 1']);
    expect(spectator.queryAll('section.group h2').map((h) => h.textContent?.trim())).toEqual(['Peixes (1)', 'Plantas (1)', 'Equipamentos (1)', 'Artigos (1)']);
    expect(titles()).toEqual(['Betta', 'Anúbias', 'Filtro canister', 'Guia de filtros']);
    expect(spectator.query('.card-link')?.getAttribute('href')).toBe('/fish/betta');
    expect(spectator.query('.count')).toHaveText('4 item(ns)');
  });

  it('filters by what is typed, updating the counts and the URL', () => {
    open();
    const replace = jest.spyOn(spectator.inject(Location), 'replaceState');
    spectator.typeInElement('filtr', '#c-q');
    expect(titles()).toEqual(['Filtro canister', 'Guia de filtros']);
    expect(tabs()).toEqual(['Tudo 2', 'Peixes 0', 'Plantas 0', 'Equipamentos 1', 'Artigos 1']);
    expect(replace).toHaveBeenLastCalledWith(expect.any(String), 'q=filtr');
  });

  it('narrows to one kind with its tab and links the advanced search of fish and plants', () => {
    open();
    spectator.click(spectator.queryAll('.kind')[1]);
    expect(titles()).toEqual(['Betta']);
    expect(spectator.query('.kind.on')).toHaveText('Peixes');
    expect(spectator.query('.group-head .see-all')?.getAttribute('href')).toBe('/fish');
    spectator.click(spectator.queryAll('.kind')[3]);
    expect(spectator.query('.group-head .see-all')).toBeNull();
    expect(spectator.inject(Location).path()).toContain('type=equipment');
  });

  it('opens already filtered by the URL, and ignores a kind it does not know', () => {
    query.q = 'betta';
    query.type = 'fish';
    open();
    expect(spectator.query<HTMLInputElement>('#c-q')?.value).toBe('betta');
    expect(titles()).toEqual(['Betta']);

    query.type = 'spaceship';
    open();
    expect(spectator.component.type()).toBe('');
  });

  it('says so when nothing matches and lets the reader clear the search', () => {
    query.q = 'zzz';
    open();
    expect(spectator.query('.empty')).toBeTruthy();
    spectator.click('.clear');
    expect(titles()).toHaveLength(4);
    expect(spectator.query('.empty')).toBeNull();
  });
});
