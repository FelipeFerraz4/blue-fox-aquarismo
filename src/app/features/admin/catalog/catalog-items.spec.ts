import { Biome, Equipment, Species } from '../../../shared/model/types/aquarismo';
import { EMPTY_FILTERS, biomeItem, equipmentItem, filterItems, speciesItem } from './catalog-items';

const betta = {
  id: 's1', slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', otherNames: ['Peixe-de-briga'],
  region: 'Sudeste Asiático', publication: 'PUBLISHED', imageUrl: 'assets/images/fish/betta.webp', adultSizeCm: 6, minVolumeL: 15,
  tempMinC: 24, tempMaxC: 28, difficulty: 'BEGINNER', lastReviewedAt: '2026-11-19T00:00:00.000Z', views: 7,
  family: { id: 'f1', slug: 'osphronemidae', scientificName: 'Osphronemidae', name: 'Osfronemídeos' },
} as unknown as Species;
const guppy = { ...betta, id: 's2', slug: 'guppy', commonName: 'Guppy', scientificName: 'Poecilia reticulata', otherNames: [], publication: 'DRAFT', family: { id: 'f2', slug: 'poeciliidae', scientificName: 'Poeciliidae', name: 'Poecilídeos' } } as unknown as Species;
const amazon = {
  id: 'b1', slug: 'amazonia', name: 'Amazônia', region: 'América do Sul', publication: 'REVIEWED', imageUrl: null, description: 'Água ácida e macia.',
  tempMinC: 24, tempMaxC: 28, phMin: 5.5, phMax: 7, techLevel: 'LOW', species: [{ id: 's1' }, { id: 's2' }],
} as unknown as Biome;
const heater = {
  id: 'e1', slug: 'aquecedor', name: 'Aquecedor', type: 'HEATER', publication: 'PUBLISHED', description: 'Mantém a temperatura.', sizingNote: '1 W por litro',
  techLevel: 'LOW', minVolumeL: 20, maxVolumeL: 200, guideSlug: 'aquarium-heater-guide',
} as unknown as Equipment;

describe('catalog items', () => {
  const guides = ['southeast-asia-biome-aquarium', 'amazon-biome-aquarium', 'aquarium-heater-guide'];
  const all = [heater, amazon, guppy, betta].map((x) =>
    'adultSizeCm' in x ? speciesItem(x as Species) : 'type' in x ? equipmentItem(x as Equipment, guides) : biomeItem(x as Biome, guides),
  );

  it('maps each kind to the same card shape, with only the links that lead somewhere', () => {
    const [h, a, , b] = all;
    expect(b).toMatchObject({ kind: 'species', title: 'Betta', subtitle: 'Betta splendens', editLink: '/admin/catalog/species/betta-splendens', viewLink: '/admin/preview/fish/betta-splendens', views: 7 });
    expect(b.facts.map((f) => f.text ?? f.key)).toEqual(['Osphronemidae', '6 cm', '15 L', '24–28 °C', 'FISH.DIFFICULTY_VALUE.BEGINNER']);
    expect(a).toMatchObject({ kind: 'biome', icon: '🌿', editLink: null, viewLink: '/admin/preview/articles/amazon-biome-aquarium', viewIsGuide: true });
    expect(h).toMatchObject({ kind: 'equipment', icon: '🔥', viewLink: '/admin/preview/articles/aquarium-heater-guide' });
    expect(h.facts.map((f) => f.text ?? f.key)).toEqual(['ADMIN.CATALOG.EQUIPMENT_TYPE.HEATER', '1 W por litro', '20–200 L', 'BIOME_DATA.TECH_LEVEL.LOW']);
    expect(biomeItem(amazon, []).viewLink).toBeNull();
  });

  it('lists species first, then biomes and equipment, each by name', () => {
    expect(filterItems(all, EMPTY_FILTERS).map((i) => i.title)).toEqual(['Betta', 'Guppy', 'Amazônia', 'Aquecedor']);
  });

  it('searches names, other names and regions, ignoring accents and case', () => {
    const titles = (q: string) => filterItems(all, { ...EMPTY_FILTERS, q }).map((i) => i.title);
    expect(titles('amazonia')).toEqual(['Amazônia']);
    expect(titles('PEIXE briga')).toEqual(['Betta']);
    expect(titles('sudeste')).toEqual(['Betta', 'Guppy']);
    expect(titles('xyz')).toEqual([]);
  });

  it('combines type, status, family and equipment type', () => {
    const titles = (f: Partial<typeof EMPTY_FILTERS>) => filterItems(all, { ...EMPTY_FILTERS, ...f }).map((i) => i.title);
    expect(titles({ kind: 'biome' })).toEqual(['Amazônia']);
    expect(titles({ status: 'PUBLISHED' })).toEqual(['Betta', 'Aquecedor']);
    expect(titles({ kind: 'species', family: 'poeciliidae' })).toEqual(['Guppy']);
    expect(titles({ kind: 'equipment', equipmentType: 'FILTER' })).toEqual([]);
  });
});
