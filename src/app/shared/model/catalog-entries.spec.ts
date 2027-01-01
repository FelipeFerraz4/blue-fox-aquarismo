import { CatalogEntry, articleEntry, biomeEntry, countByKind, equipmentEntry, filterEntries, fishEntry, fold, highlights, plantEntry, sortByKindAndName } from './catalog-entries';
import { Biome, Equipment, Plant, Species } from './types/aquarismo';
import { Post } from './types/post';

const betta = { slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', otherNames: ['Peixe-de-briga'], region: 'Sudeste Asiático', imageUrl: null, views: 7, createdAt: '2026-11-01', family: { name: 'Osfronemídeos' } } as unknown as Species;
const anubias = { slug: 'anubias-barteri-nana', commonName: 'Anúbias-nana', scientificName: 'Anubias barteri var. nana', otherNames: [], botanicalFamily: 'Araceae', region: 'África', placement: 'FOREGROUND', imageUrl: 'assets/images/plants/x.webp', views: 0, publishedAt: '2026-12-30' } as unknown as Plant;
const amazonia = { slug: 'amazonia', name: 'Amazônia', region: 'América do Sul', description: 'Água preta e ácida.', imageUrl: null, views: 3 } as unknown as Biome;
const filter = { slug: 'filtro-canister', name: 'Filtro externo (canister)', description: 'Filtro fechado para aquários grandes.', type: 'FILTER', imageUrl: null, views: 1 } as unknown as Equipment;
const guide = { slug: 'aquarium-filtration-guide', title: 'Guia de filtragem', description: 'Como filtrar a água', categoryName: 'Equipamentos', imageUrl: '', views: 10, publishedAt: '2026-10-01' } as unknown as Post;

const all: CatalogEntry[] = [betta, anubias, amazonia, filter, guide].map((x) =>
  'commonName' in x && 'family' in x ? fishEntry(x as Species) : 'commonName' in x ? plantEntry(x as Plant) : 'region' in x ? biomeEntry(x as Biome) : 'type' in x ? equipmentEntry(x as Equipment) : articleEntry(x as Post),
);

describe('catalog entries', () => {
  it('maps each kind to the same shape, with the public link of its page', () => {
    expect(all.map((e) => [e.kind, e.link])).toEqual([
      ['fish', '/fish/betta-splendens'],
      ['plant', '/plants/anubias-barteri-nana'],
      ['biome', '/biomes/amazonia'],
      ['equipment', '/equipment/filtro-canister'],
      ['article', '/articles/aquarium-filtration-guide'],
    ]);
    expect(all[0].meta).toEqual({ text: 'Osfronemídeos' });
    expect(all[1].meta).toEqual({ key: 'PLANTS.PLACEMENT_VALUE.FOREGROUND' });
    expect(all[3].meta).toEqual({ key: 'EQUIPMENT_TYPE.FILTER' });
    expect(all[4].imageUrl).toBeNull();
  });

  it('folds accents, case and hyphens', () => {
    expect(fold('  Anúbias-NANA ')).toBe('anubias nana');
  });

  it('finds by any word typed, in any order, ignoring accents', () => {
    expect(filterEntries(all, 'anubias').map((e) => e.slug)).toEqual(['anubias-barteri-nana']);
    expect(filterEntries(all, 'peixe de briga').map((e) => e.slug)).toEqual(['betta-splendens']);
    expect(filterEntries(all, 'agua acida').map((e) => e.slug)).toEqual(['amazonia']);
    expect(filterEntries(all, 'filtro grande').map((e) => e.slug)).toEqual(['filtro-canister']);
    expect(filterEntries(all, 'xyz')).toEqual([]);
    expect(filterEntries(all, '  ')).toHaveLength(5);
  });

  it('narrows by kind and counts each kind for the same search', () => {
    expect(filterEntries(all, '', 'fish')).toHaveLength(1);
    expect(countByKind(all, '')).toEqual({ all: 5, fish: 1, plant: 1, biome: 1, equipment: 1, article: 1 });
    expect(countByKind(all, 'filtr')).toMatchObject({ all: 2, equipment: 1, article: 1 });
  });

  it('orders by kind and then by name, and picks the highlights by views then recency', () => {
    expect(sortByKindAndName([...all].reverse()).map((e) => e.kind)).toEqual(['fish', 'plant', 'biome', 'equipment', 'article']);
    expect(highlights(all, 3).map((e) => e.slug)).toEqual(['aquarium-filtration-guide', 'betta-splendens', 'amazonia']);
  });
});
