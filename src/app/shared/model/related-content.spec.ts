import { Equipment } from './types/aquarismo';
import { Post } from './types/post';
import { EQUIPMENT_RELATED, biomeArticles, equipmentArticles, pickPublishedArticles, relatedEquipment } from './related-content';

const post = (slug: string) => ({ id: slug, slug }) as unknown as Post;
const eq = (slug: string, guideSlug: string | null = null) => ({ id: slug, slug, guideSlug }) as unknown as Equipment;

describe('related content', () => {
  it('keeps the order of the wish list, only what is published and has a page, up to three', () => {
    const published = ['c', 'a', 'd', 'b'].map(post);
    expect(pickPublishedArticles(['a', 'x', 'b', 'c', 'd'], published, ['a', 'b', 'c', 'd']).map((p) => p.slug)).toEqual(['a', 'b', 'c']);
    // 'a' está publicado, mas sem rota no site: não entra
    expect(pickPublishedArticles(['a', 'b'], published, ['b']).map((p) => p.slug)).toEqual(['b']);
  });

  it('shows no draft: an article that is not in the published list never appears', () => {
    const routes = ['aquarium-filtration-guide', 'aquarium-cycling-guide'];
    const published = [post('aquarium-cycling-guide')]; // a filtragem ainda é rascunho
    expect(equipmentArticles(eq('filtro-hang-on'), published, routes).map((p) => p.slug)).toEqual(['aquarium-cycling-guide']);
  });

  it('leaves the equipment guide out, because the page already has it as a button', () => {
    const slugs = ['aquarium-heater-guide', 'aquarium-selection-guide'];
    const out = equipmentArticles(eq('aquecedor', 'aquarium-heater-guide'), slugs.map(post), slugs);
    expect(out.map((p) => p.slug)).toEqual(['aquarium-selection-guide']);
  });

  it('uses the biome list, without its own guide, then the general articles', () => {
    const slugs = ['amazon-biome-aquarium', 'aquarium-biomes-guide', 'tetra-fish-guide'];
    expect(biomeArticles('amazonia', slugs.map(post), slugs, 'amazon-biome-aquarium').map((p) => p.slug)).toEqual(['aquarium-biomes-guide', 'tetra-fish-guide']);
    expect(biomeArticles('bioma-novo', ['aquarium-biomes-guide'].map(post), ['aquarium-biomes-guide'], null).map((p) => p.slug)).toEqual(['aquarium-biomes-guide']);
  });

  it('shows three related equipment, never the current one, completing with the others when some are missing', () => {
    const all = ['filtro-esponja', 'filtro-hang-on', 'filtro-interno', 'aquecedor', 'bomba-de-ar'].map((s) => eq(s));
    expect(relatedEquipment(eq('filtro-esponja'), all).map((e) => e.slug)).toEqual(['bomba-de-ar', 'filtro-interno', 'filtro-hang-on']);
    // bomba de ar não publicada: o preferido some e a vaga é preenchida
    const noPump = all.filter((e) => e.slug !== 'bomba-de-ar');
    expect(relatedEquipment(eq('filtro-esponja'), noPump).map((e) => e.slug)).toEqual(['filtro-interno', 'filtro-hang-on', 'aquecedor']);
    expect(relatedEquipment(eq('equipamento-novo'), all)).toHaveLength(3);
  });

  it('keeps the related lists consistent: three known slugs, never the equipment itself', () => {
    const known = Object.keys(EQUIPMENT_RELATED);
    for (const [slug, { equipment }] of Object.entries(EQUIPMENT_RELATED)) {
      expect(equipment).toHaveLength(3);
      expect(equipment).not.toContain(slug);
      expect(equipment.filter((e) => !known.includes(e))).toEqual([]);
    }
  });
});
