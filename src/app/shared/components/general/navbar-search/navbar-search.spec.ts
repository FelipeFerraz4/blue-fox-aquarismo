import { fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { PostService } from '../../../../core/services/post/post';
import { Plant, Species } from '../../../model/types/aquarismo';
import { Post } from '../../../model/types/post';
import { NavbarSearch } from './navbar-search';

describe('NavbarSearch', () => {
  let spectator: Spectator<NavbarSearch>;
  const posts = [{ id: '1', slug: 'tetra-fish-guide', title: 'Tetra', description: 'Guia' }] as Post[];
  const postService = { searchPosts: jest.fn().mockReturnValue(of(posts)) };
  const betta = { id: 's1', slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', imageUrl: null } as unknown as Species;
  const anubias = { id: 'p1', slug: 'anubias-barteri-nana', commonName: 'Anúbias-nana', scientificName: 'Anubias barteri var. nana', imageUrl: 'assets/images/plants/anubias-barteri-nana.webp' } as unknown as Plant;
  const catalog = { listSpecies: jest.fn(), listPlants: jest.fn() };
  const flags = { catalog: false, plants: false };
  const features = { isOn: (key: 'catalog' | 'plants') => flags[key] };

  const createComponent = createComponentFactory({
    component: NavbarSearch,
    imports: [RouterTestingModule],
    providers: [
      { provide: PostService, useValue: postService },
      { provide: CatalogService, useValue: catalog },
      { provide: FeatureService, useValue: features },
    ],
  });

  const type = (value: string) => spectator.typeInElement(value, 'input.search-input');

  beforeEach(() => {
    postService.searchPosts.mockClear();
    catalog.listSpecies.mockReset().mockReturnValue(of([betta]));
    catalog.listPlants.mockReset().mockReturnValue(of([anubias]));
    flags.catalog = false;
    flags.plants = false;
    spectator = createComponent();
  });

  it('does not search with less than 2 characters', fakeAsync(() => {
    type('a');
    tick(300);
    expect(postService.searchPosts).not.toHaveBeenCalled();
    expect(spectator.component.isSearchOpen()).toBe(false);
  }));

  it('searches after the debounce and shows the results', fakeAsync(() => {
    type('tetra');
    tick(300);
    spectator.detectChanges();
    expect(postService.searchPosts).toHaveBeenCalledWith('tetra', 4);
    expect(spectator.queryAll('.search-card-item')).toHaveLength(1);
  }));

  it('suggests only articles while the fish catalog and the plants are off', fakeAsync(() => {
    type('anubias');
    tick(300);
    spectator.detectChanges();
    expect(catalog.listSpecies).not.toHaveBeenCalled();
    expect(catalog.listPlants).not.toHaveBeenCalled();
    expect(spectator.queryAll('.search-card-item')).toHaveLength(1);
    expect(spectator.query('.search-group')).toBeNull();
  }));

  it('adds fish and plants to the suggestions, each group with its own switch', fakeAsync(() => {
    flags.catalog = true;
    flags.plants = true;
    type('anubias');
    tick(300);
    spectator.detectChanges();

    expect(catalog.listSpecies).toHaveBeenCalledWith({ q: 'anubias', limit: 3 });
    expect(catalog.listPlants).toHaveBeenCalledWith({ q: 'anubias', limit: 3 });
    expect(spectator.queryAll('.search-group').map((g) => g.textContent?.trim())).toEqual(['Artigos', 'Peixes', 'Plantas']);
    const hrefs = spectator.queryAll('.search-card-item').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/articles/tetra-fish-guide', '/fish/betta-splendens', '/plants/anubias-barteri-nana']);
  }));

  it('shows plants alone when only their switch is on, and survives a failing group', fakeAsync(() => {
    flags.plants = true;
    catalog.listPlants.mockReturnValue(throwError(() => new Error('500')));
    type('anubias');
    tick(300);
    spectator.detectChanges();
    expect(catalog.listSpecies).not.toHaveBeenCalled();
    expect(spectator.queryAll('.search-card-item')).toHaveLength(1);
  }));

  it('finds a plant even when there is no article for the term', fakeAsync(() => {
    flags.plants = true;
    postService.searchPosts.mockReturnValueOnce(of([]));
    type('anubias');
    tick(300);
    spectator.detectChanges();
    expect(spectator.queryAll('.search-card-item')).toHaveLength(1);
    expect(spectator.query('.search-empty')).toBeNull();
  }));

  it('navigates to the search page on submit', () => {
    const navigate = jest.spyOn(spectator.inject(Router), 'navigate').mockResolvedValue(true);
    spectator.component.searchQuery.set('  betta ');
    spectator.component.onSearchSubmit();
    expect(navigate).toHaveBeenCalledWith(['/search'], { queryParams: { q: 'betta' } });
    expect(spectator.component.isSearchOpen()).toBe(false);
  });

  it('closes when clicking outside', () => {
    spectator.component.isSearchOpen.set(true);
    document.body.click();
    expect(spectator.component.isSearchOpen()).toBe(false);
  });
});
