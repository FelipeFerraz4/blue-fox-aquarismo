import { Biome, Equipment, Species } from '../../../shared/model/types/aquarismo';
import { Post } from '../../../shared/model/types/post';
import { EMPTY_FILTERS, articleItem, biomeItem, equipmentItem, filterItems, speciesItem } from './content-items';

const betta = {
  id: 's1', slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', otherNames: ['Peixe-de-briga'],
  region: 'Sudeste Asiático', publication: 'PUBLISHED', imageUrl: 'assets/images/fish/betta.webp', views: 7, adultSizeCm: 6, minVolumeL: 15,
  tempMinC: 24, tempMaxC: 28, difficulty: 'BEGINNER', lastReviewedAt: '2026-11-19T00:00:00.000Z', views: 7,
  family: { id: 'f1', slug: 'osphronemidae', scientificName: 'Osphronemidae', name: 'Osfronemídeos' },
} as unknown as Species;
const guppy = { ...betta, id: 's2', slug: 'guppy', commonName: 'Guppy', scientificName: 'Poecilia reticulata', otherNames: [], publication: 'DRAFT', family: { id: 'f2', slug: 'poeciliidae', scientificName: 'Poeciliidae', name: 'Poecilídeos' } } as unknown as Species;
const amazon = {
  id: 'b1', slug: 'amazonia', name: 'Amazônia', region: 'América do Sul', publication: 'REVIEWED', imageUrl: null, description: 'Água ácida e macia.',
  tempMinC: 24, tempMaxC: 28, phMin: 5.5, phMax: 7, techLevel: 'LOW', views: 12, species: [{ id: 's1' }, { id: 's2' }],
} as unknown as Biome;
const heater = {
  id: 'e1', slug: 'aquecedor', name: 'Aquecedor', type: 'HEATER', publication: 'PUBLISHED', description: 'Mantém a temperatura.', sizingNote: '1 W por litro',
  techLevel: 'LOW', minVolumeL: 20, maxVolumeL: 200, views: 4, guideSlug: 'aquarium-heater-guide', imageUrl: 'assets/images/equipment/aquecedor.webp',
} as unknown as Equipment;

describe('content items', () => {
  const all = [heater, amazon, guppy, betta].map((x) =>
    'adultSizeCm' in x ? speciesItem(x as Species) : 'type' in x ? equipmentItem(x as Equipment) : biomeItem(x as Biome),
  );

  it('maps each kind to the same card shape, with its edit and preview pages', () => {
    const [h, a, , b] = all;
    expect(b).toMatchObject({ kind: 'species', title: 'Betta', subtitle: 'Betta splendens', editLink: '/admin/content/species/betta-splendens', viewLink: '/admin/preview/fish/betta-splendens', views: 7 });
    expect(b.facts.map((f) => f.text ?? f.key)).toEqual(['Osphronemidae', '6 cm', '15 L', '24–28 °C', 'FISH.DIFFICULTY_VALUE.BEGINNER']);
    expect(a).toMatchObject({ kind: 'biome', views: 12, icon: '🌿', editLink: '/admin/content/biomes/amazonia', viewLink: '/admin/preview/biomes/amazonia' });
    expect(h).toMatchObject({ kind: 'equipment', views: 4, icon: '🔥', imageUrl: 'assets/images/equipment/aquecedor.webp', editLink: '/admin/content/equipment/aquecedor', viewLink: '/admin/preview/equipment/aquecedor' });
    expect(h.facts.map((f) => f.text ?? f.key)).toEqual(['EQUIPMENT_TYPE.HEATER', '1 W por litro', '20–200 L', 'BIOME_DATA.TECH_LEVEL.LOW']);
  });

  it('lists species first, then biomes and equipment, each by name', () => {
    expect(filterItems(all, EMPTY_FILTERS).map((i) => i.title)).toEqual(['Betta', 'Guppy', 'Amazônia', 'Aquecedor']);
  });

  it('can list the most viewed first, whatever the kind', () => {
    expect(filterItems(all, { ...EMPTY_FILTERS, sort: 'views' }).map((i) => `${i.title}:${i.views}`)).toEqual(['Amazônia:12', 'Betta:7', 'Guppy:7', 'Aquecedor:4']);
  });

  it('searches names, other names and regions, ignoring accents and case', () => {
    const titles = (q: string) => filterItems(all, { ...EMPTY_FILTERS, q }).map((i) => i.title);
    expect(titles('amazonia')).toEqual(['Amazônia']);
    expect(titles('PEIXE briga')).toEqual(['Betta']);
    expect(titles('sudeste')).toEqual(['Betta', 'Guppy']);
    expect(titles('xyz')).toEqual([]);
  });

  it('combines type, status, group and equipment type', () => {
    const titles = (f: Partial<typeof EMPTY_FILTERS>) => filterItems(all, { ...EMPTY_FILTERS, ...f }).map((i) => i.title);
    expect(titles({ kind: 'biome' })).toEqual(['Amazônia']);
    expect(titles({ status: 'PUBLISHED' })).toEqual(['Betta', 'Aquecedor']);
    expect(titles({ kind: 'species', group: 'poeciliidae' })).toEqual(['Guppy']);
    expect(titles({ kind: 'equipment', equipmentType: 'FILTER' })).toEqual([]);
  });
});

describe('article items', () => {
  const post = { id: 'p1', slug: 'betta-fish-7-care-tips', title: 'Peixe Betta: 7 cuidados', description: 'Como cuidar do betta.', imageUrl: 'assets/images/fish/betta-fish.webp', published: true, views: 42, readingTime: '10 min', categoryId: 'c1', categoryName: 'Cuidados com peixes', publishedAt: '2026-04-13T00:00:00.000Z' } as unknown as Post;

  it('maps a post to a card with preview but no edit screen', () => {
    expect(articleItem(post)).toMatchObject({
      kind: 'article', title: 'Peixe Betta: 7 cuidados', publication: 'PUBLISHED', views: 42, editLink: null,
      viewLink: '/admin/preview/articles/betta-fish-7-care-tips', groupName: 'Cuidados com peixes',
    });
    expect(articleItem(post).facts.map((f) => f.text)).toEqual(['Cuidados com peixes', '10 min', '13/04/2026']);
    expect(articleItem({ ...post, published: false } as Post).publication).toBe('DRAFT');
  });

  it('is found by the search and filtered by category, and comes before species', () => {
    const items = [speciesItem({ id: 's1', slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', otherNames: [], publication: 'PUBLISHED', family: null, adultSizeCm: 6, minVolumeL: 15, tempMinC: 24, tempMaxC: 28, difficulty: 'BEGINNER' } as unknown as Species), articleItem(post)];
    expect(filterItems(items, { ...EMPTY_FILTERS, q: 'betta' }).map((i) => i.kind)).toEqual(['article', 'species']);
    expect(filterItems(items, { ...EMPTY_FILTERS, kind: 'article', group: 'c1' })).toHaveLength(1);
    expect(filterItems(items, { ...EMPTY_FILTERS, group: 'outra' })).toHaveLength(0);
  });
});

describe('suspended items', () => {
  const suspended = { ...betta, status: 'SUSPENDED', suspensionReason: 'Faixa de pH errada' } as unknown as Species;
  const items = [speciesItem(suspended), speciesItem(guppy)];

  it('reads the status and the reason from the sheet', () => {
    expect(items[0]).toMatchObject({ suspended: true, suspensionReason: 'Faixa de pH errada' });
    expect(items[1]).toMatchObject({ suspended: false, suspensionReason: null });
  });

  it('leaves suspended items out unless the status filter is "SUSPENDED"', () => {
    expect(filterItems(items, EMPTY_FILTERS).map((i) => i.title)).toEqual(['Guppy']);
    expect(filterItems(items, { ...EMPTY_FILTERS, status: 'PUBLISHED' }).map((i) => i.title)).toEqual([]);
    expect(filterItems(items, { ...EMPTY_FILTERS, status: 'SUSPENDED' }).map((i) => i.title)).toEqual(['Betta']);
  });
});
