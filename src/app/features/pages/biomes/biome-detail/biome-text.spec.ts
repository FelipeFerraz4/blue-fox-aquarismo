import { Biome } from '../../../../shared/model/types/aquarismo';
import { biomeParagraphs, ghClass, phClass } from './biome-text';

const biome = (over: Partial<Biome> = {}) =>
  ({ tempMinC: 24, tempMaxC: 28, phMin: 5, phMax: 7, ghMin: 0, ghMax: 8, current: 'LOW', light: 'MEDIUM', techLevel: 'LOW', ...over }) as Biome;

describe('biome text', () => {
  it('classifies the pH by the middle of the range', () => {
    expect(phClass({ phMin: 5, phMax: 7 })).toBe('ACID');
    expect(phClass({ phMin: 6.5, phMax: 7.5 })).toBe('NEUTRAL');
    expect(phClass({ phMin: 7.5, phMax: 8.5 })).toBe('ALKALINE');
  });

  it('classifies the hardness and skips it when there is no data', () => {
    expect(ghClass({ ghMin: 0, ghMax: 8 })).toBe('SOFT');
    expect(ghClass({ ghMin: 5, ghMax: 12 })).toBe('MEDIUM');
    expect(ghClass({ ghMin: 12, ghMax: 20 })).toBe('HARD');
    expect(ghClass({ ghMin: null, ghMax: null })).toBeNull();
  });

  it('builds the water and the setup sentences from the biome data', () => {
    const { water, setup } = biomeParagraphs(biome());
    const keys = (paragraphs: { key: string }[][]) => paragraphs.map((p) => p.map((s) => s.key));
    expect(keys(water)).toEqual([['BIOME_TEXT.TEMP.TROPICAL'], ['BIOME_TEXT.PH.ACID', 'BIOME_TEXT.GH.SOFT']]);
    expect(water[0][0].params).toEqual({ min: 24, max: 28 });
    expect(keys(setup)).toEqual([['BIOME_TEXT.CURRENT.LOW', 'BIOME_TEXT.LIGHT.MEDIUM'], ['BIOME_TEXT.TECH.LOW']]);
  });

  it('adds the carbonate hardness sentence only when the biome has a KH range', () => {
    const keys = (b: Biome) => biomeParagraphs(b).water[1].map((s) => s.key);
    expect(keys(biome({ khMin: 6, khMax: 10 }))).toEqual(['BIOME_TEXT.PH.ACID', 'BIOME_TEXT.GH.SOFT', 'BIOME_TEXT.KH']);
    expect(biomeParagraphs(biome({ khMin: 6, khMax: 10 })).water[1][2].params).toEqual({ min: 6, max: 10 });
    expect(keys(biome({ khMin: null, khMax: null }))).toEqual(['BIOME_TEXT.PH.ACID', 'BIOME_TEXT.GH.SOFT']);
  });

  it('treats cold water as temperate and drops the hardness sentence without data', () => {
    const { water } = biomeParagraphs(biome({ tempMinC: 15, tempMaxC: 22, ghMin: null, ghMax: null }));
    expect(water.map((p) => p.map((s) => s.key))).toEqual([['BIOME_TEXT.TEMP.TEMPERATE'], ['BIOME_TEXT.PH.ACID']]);
  });
});
