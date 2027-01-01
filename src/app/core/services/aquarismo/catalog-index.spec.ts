import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { Biome, Equipment, Plant, Species } from '../../../shared/model/types/aquarismo';
import { Post } from '../../../shared/model/types/post';
import { FeatureService } from '../feature/feature-service';
import { PostService } from '../post/post';
import { CatalogIndex } from './catalog-index';
import { CatalogService } from './catalog-service';

const betta = { slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', otherNames: [], family: null } as unknown as Species;
const anubias = { slug: 'anubias-barteri-nana', commonName: 'Anúbias-nana', scientificName: 'Anubias', otherNames: [], placement: 'FOREGROUND' } as unknown as Plant;
const amazonia = { slug: 'amazonia', name: 'Amazônia', region: null, description: '' } as unknown as Biome;
const heater = { slug: 'aquecedor', name: 'Aquecedor', description: '', type: 'HEATER' } as unknown as Equipment;
const guide = { slug: 'aquarium-size', title: 'Tamanho do aquário', description: '', categoryName: 'Aquários' } as unknown as Post;
const draft = { slug: 'not-a-page', title: 'Sem página', description: '', categoryName: 'X' } as unknown as Post;

describe('CatalogIndex', () => {
  const flags = { catalog: true, plants: true };
  const catalog = { listSpecies: jest.fn(), listPlants: jest.fn(), listBiomes: jest.fn(), listEquipment: jest.fn() };
  const posts = { getPublishedPosts: jest.fn() };

  const load = () => {
    let result: string[] = [];
    TestBed.inject(CatalogIndex).load().subscribe((entries) => (result = entries.map((e) => `${e.kind}:${e.slug}`)));
    return result;
  };

  beforeEach(() => {
    flags.catalog = true;
    flags.plants = true;
    catalog.listSpecies.mockReset().mockReturnValue(of([betta]));
    catalog.listPlants.mockReset().mockReturnValue(of([anubias]));
    catalog.listBiomes.mockReset().mockReturnValue(of([amazonia]));
    catalog.listEquipment.mockReset().mockReturnValue(of([heater]));
    posts.getPublishedPosts.mockReset().mockReturnValue(of([guide, draft]));
    TestBed.configureTestingModule({
      providers: [
        { provide: CatalogService, useValue: catalog },
        { provide: PostService, useValue: posts },
        { provide: FeatureService, useValue: { load: () => of({ ...flags }) } },
      ],
    });
  });

  it('joins fish, plants, biomes, equipment and the articles that have a page', () => {
    expect(load()).toEqual(['fish:betta-splendens', 'plant:anubias-barteri-nana', 'biome:amazonia', 'equipment:aquecedor', 'article:aquarium-size']);
  });

  it('leaves out each group whose switch is off, keeping the articles', () => {
    flags.plants = false;
    expect(load()).not.toContain('plant:anubias-barteri-nana');
    expect(catalog.listPlants).not.toHaveBeenCalled();

    flags.catalog = false;
    expect(load()).toEqual(['article:aquarium-size']);
  });

  it('survives a failing source', () => {
    catalog.listBiomes.mockReturnValue(throwError(() => new Error('500')));
    posts.getPublishedPosts.mockReturnValue(throwError(() => new Error('500')));
    expect(load()).toEqual(['fish:betta-splendens', 'plant:anubias-barteri-nana', 'equipment:aquecedor']);
  });
});
