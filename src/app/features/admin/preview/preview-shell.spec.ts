import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { PreviewContext } from '../../../core/services/preview/preview-context';
import { PreviewShell } from './preview-shell';

@Component({ template: '<a href="/articles/other-draft">other</a> <a href="/en/fish?family=x">fish</a> <a href="/about">about</a>' })
class Page {}

describe('PreviewShell', () => {
  let spectator: Spectator<PreviewShell>;
  const listPosts = jest.fn();
  const getSpecies = jest.fn();
  const setPostPublished = jest.fn();
  const updateSpecies = jest.fn();
  const getBiome = jest.fn();
  const updateBiome = jest.fn();
  const getEquipment = jest.fn();
  const updateEquipment = jest.fn();

  const createComponent = createComponentFactory({
    component: PreviewShell,
    providers: [
      provideRouter([{ path: 'admin/preview/:kind/:slug', component: Page }, { path: 'admin/preview/:kind', component: Page }]),
      { provide: AdminApiService, useValue: { listPosts, getSpecies, setPostPublished, updateSpecies, getBiome, updateBiome, getEquipment, updateEquipment } },
    ],
    detectChanges: false,
  });

  beforeEach(() => {
    jest.resetAllMocks();
    listPosts.mockReturnValue(of([{ id: 'p1', slug: 'amazon-biome-aquarium', title: 'Aquário Amazônico', published: false }]));
  });

  async function open(url: string) {
    spectator = createComponent();
    await TestBed.inject(Router).navigateByUrl(url);
    spectator.detectChanges();
  }

  it('shows the draft with an approve button and turns the preview context on', async () => {
    await open('/admin/preview/articles/amazon-biome-aquarium');
    expect(TestBed.inject(PreviewContext).active()).toBe(true);
    expect(spectator.query('.item-title')).toHaveText('Aquário Amazônico');
    expect(spectator.query('.preview-bar .badge')).toHaveText('Rascunho');
    expect(spectator.query('.btn-primary')).toHaveText('Aprovar e publicar');
  });

  it('approves a post and then offers the public page', async () => {
    setPostPublished.mockReturnValue(of({}));
    await open('/admin/preview/articles/amazon-biome-aquarium');
    spectator.click('.btn-primary');
    spectator.detectChanges();
    expect(setPostPublished).toHaveBeenCalledWith('p1', true);
    expect(spectator.query('.btn-primary')).toBeNull();
    expect(spectator.query('.preview-status')).toHaveText('Publicado');
    expect(spectator.query('a[target="_blank"]')?.getAttribute('href')).toBe('/articles/amazon-biome-aquarium');
  });

  it('approves a species by setting its publication to PUBLISHED', async () => {
    getSpecies.mockReturnValue(of({ id: 's1', slug: 'danio-rerio', commonName: 'Danio-zebra', publication: 'REVIEWED' }));
    updateSpecies.mockReturnValue(of({}));
    await open('/admin/preview/fish/danio-rerio');
    spectator.click('.btn-primary');
    expect(updateSpecies).toHaveBeenCalledWith('s1', { publication: 'PUBLISHED' });
  });

  it('previews and approves a biome and an equipment, each by its own call', async () => {
    getBiome.mockReturnValue(of({ id: 'b1', slug: 'amazonia', name: 'Amazônia', publication: 'REVIEWED' }));
    updateBiome.mockReturnValue(of({}));
    await open('/admin/preview/biomes/amazonia');
    expect(spectator.query('.item-title')).toHaveText('Amazônia');
    spectator.click('.btn-primary');
    expect(updateBiome).toHaveBeenCalledWith('b1', { publication: 'PUBLISHED' });
    expect(spectator.query('a[target="_blank"]')?.getAttribute('href')).toBe('/biomes/amazonia');
    spectator.fixture.destroy();

    getEquipment.mockReturnValue(of({ id: 'e1', slug: 'aquecedor', name: 'Aquecedor', publication: 'DRAFT' }));
    updateEquipment.mockReturnValue(of({}));
    await open('/admin/preview/equipment/aquecedor');
    expect(spectator.query('.item-title')).toHaveText('Aquecedor');
    spectator.click('.btn-primary');
    expect(updateEquipment).toHaveBeenCalledWith('e1', { publication: 'PUBLISHED' });
    expect(spectator.query('.preview-bar a:not([target])')?.getAttribute('href')).toBe('/admin/catalog');
  });

  it('keeps links to articles and fish inside the preview, and leaves other links alone', async () => {
    await open('/admin/preview/articles/amazon-biome-aquarium');
    const router = TestBed.inject(Router);
    const navigate = jest.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const [article, fish, about] = Array.from(spectator.element.querySelectorAll<HTMLAnchorElement>('a[href]')).filter((a) => !a.classList.contains('btn'));
    const click = (a: HTMLAnchorElement) => {
      const e = new MouseEvent('click', { bubbles: true, cancelable: true });
      a.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(click(article)).toBe(true);
    expect(navigate).toHaveBeenLastCalledWith('/admin/preview/articles/other-draft');
    expect(click(fish)).toBe(true);
    expect(navigate).toHaveBeenLastCalledWith('/en/admin/preview/fish?family=x');
    navigate.mockClear();
    expect(click(about)).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('turns the preview context off when it closes', async () => {
    await open('/admin/preview/articles/amazon-biome-aquarium');
    spectator.fixture.destroy();
    expect(TestBed.inject(PreviewContext).active()).toBe(false);
  });
});
