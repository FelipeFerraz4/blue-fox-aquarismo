import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of } from 'rxjs';

import { CatalogIndex } from '../../../../core/services/aquarismo/catalog-index';
import { CatalogEntry } from '../../../model/catalog-entries';
import { HomeContent } from './home-content';

const entry = (kind: CatalogEntry['kind'], slug: string, title: string, over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  kind, slug, title, subtitle: null, imageUrl: null, link: `/${kind}/${slug}`, meta: null, views: 0, date: null, search: title.toLowerCase(), ...over,
});
const fish = (n: number) => Array.from({ length: n }, (_, i) => entry('fish', `f${i}`, `Peixe ${i}`, { views: n - i }));
const load = jest.fn();

describe('HomeContent', () => {
  let spectator: Spectator<HomeContent>;
  const createComponent = createComponentFactory({
    component: HomeContent,
    providers: [provideRouter([]), { provide: CatalogIndex, useValue: { load } }],
    detectChanges: false,
  });
  const open = (entries: CatalogEntry[]) => {
    load.mockReturnValue(of(entries));
    spectator = createComponent();
    spectator.detectChanges();
  };

  it('shows a subsection per kind with the most viewed items, and a link to that kind in the catalog', () => {
    open([...fish(6), entry('plant', 'anubias', 'Anúbias'), entry('biome', 'amazonia', 'Amazônia'), entry('article', 'guia', 'Guia')]);
    expect(spectator.queryAll('.row h3').map((h) => h.textContent?.trim())).toEqual(['Peixes', 'Plantas', 'Biomas']);
    const first = spectator.queryAll('.row')[0];
    expect([...first.querySelectorAll('.card strong')].map((s) => s.textContent?.trim())).toEqual(['Peixe 0', 'Peixe 1', 'Peixe 2', 'Peixe 3']);
    expect(first.querySelector('.see-all')?.getAttribute('href')).toBe('/catalog?type=fish');
  });

  it('does not show up when there is nothing published yet (articles do not count)', () => {
    open([entry('article', 'guia', 'Guia')]);
    expect(spectator.query('.home-content')).toBeNull();
  });

  it('suggests from 2 letters on, with the ones that start with the text first', () => {
    open([entry('fish', 'betta', 'Betta', { search: 'betta splendens' }), entry('plant', 'rotala', 'Rotala', { search: 'rotala' }), entry('article', 'guia', 'Guia do Betta', { search: 'guia do betta' })]);
    spectator.typeInElement('b', '#home-q');
    expect(spectator.query<HTMLElement>('#home-suggestions')?.hidden).toBe(true);

    spectator.typeInElement('bet', '#home-q');
    const links = spectator.queryAll('#home-suggestions a');
    expect(links.map((a) => a.querySelector('strong')?.textContent?.trim())).toEqual(['Betta', 'Guia do Betta']);
    expect(links[0].getAttribute('href')).toBe('/fish/betta');
    expect(links[0].querySelector('.kind')).toHaveText('Peixe');
    expect(spectator.query<HTMLElement>('#home-suggestions')?.hidden).toBe(false);
  });

  it('goes to the catalog with the search on submit, and closes the suggestions with Escape', () => {
    open(fish(2).concat(entry('plant', 'p', 'Planta')));
    const navigate = jest.spyOn(spectator.inject(Router), 'navigate').mockResolvedValue(true);
    spectator.typeInElement('peixe', '#home-q');
    spectator.dispatchKeyboardEvent('#home-q', 'keydown', 'Escape');
    expect(spectator.query<HTMLElement>('#home-suggestions')?.hidden).toBe(true);

    spectator.dispatchFakeEvent('form.search', 'submit');
    expect(navigate).toHaveBeenCalledWith(['/catalog'], { queryParams: { q: 'peixe' } });

    spectator.typeInElement('  ', '#home-q');
    spectator.dispatchFakeEvent('form.search', 'submit');
    expect(navigate).toHaveBeenLastCalledWith(['/catalog'], { queryParams: {} });
  });
});
