import { TestBed } from '@angular/core/testing';

import { BUILDER_STEPS, BuilderStore } from './builder-store';

describe('BuilderStore', () => {
  let store: BuilderStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [BuilderStore] });
    store = TestBed.inject(BuilderStore);
  });

  it('only lets the reader advance when the step is complete', () => {
    expect(store.blocker()).toBe('MODE');
    expect(store.canAdvance()).toBe(false);
    store.chooseMode('biome');
    expect(store.blocker()).toBe('BIOME');
    store.chooseBiome('amazonia');
    expect(store.canAdvance()).toBe(true);
    store.next();
    expect(BUILDER_STEPS[store.step()]).toBe('fish');
    expect(store.blocker()).toBe('FISH');
    store.next();
    expect(store.step()).toBe(1);
    store.togglePick('paracheirodon-innesi', 6);
    expect(store.canAdvance()).toBe(true);
  });

  it('starts a new pick at the species minimum group and keeps counts within 1 to 200', () => {
    store.togglePick('danio-rerio', 6);
    expect(store.picks()).toEqual([{ slug: 'danio-rerio', count: 6 }]);
    store.setCount('danio-rerio', 0);
    expect(store.picks()[0].count).toBe(1);
    store.setCount('danio-rerio', 999);
    expect(store.picks()[0].count).toBe(200);
    store.setCount('danio-rerio', Number.NaN);
    expect(store.picks()[0].count).toBe(1);
    store.togglePick('danio-rerio', 6);
    expect(store.picks()).toEqual([]);
  });

  it('keeps the sex only while it is set (the betta case)', () => {
    store.togglePick('betta-splendens', 1);
    store.setSex('betta-splendens', 'female');
    expect(store.picks()[0]).toEqual({ slug: 'betta-splendens', count: 1, sex: 'female' });
    store.setSex('betta-splendens', null);
    expect(store.picks()[0]).toEqual({ slug: 'betta-splendens', count: 1 });
  });

  it('clears the fish when the biome changes, and the biome when the reader chooses fish first', () => {
    store.chooseMode('biome');
    store.chooseBiome('amazonia');
    store.togglePick('paracheirodon-innesi', 6);
    store.chooseBiome('amazonia');
    expect(store.picks()).toHaveLength(1);
    store.chooseBiome('sudeste-asiatico');
    expect(store.picks()).toEqual([]);
    store.chooseMode('fish');
    expect(store.biomeSlug()).toBeNull();
  });

  it('builds the review input with only valid numbers, and the biome only in biome mode', () => {
    store.chooseMode('biome');
    store.chooseBiome('amazonia');
    store.togglePick('paracheirodon-innesi', 10);
    store.volumeL.set(100);
    store.lengthCm.set(0);
    store.widthCm.set(40);
    store.planted.set(false);
    expect(store.input()).toEqual({ species: [{ slug: 'paracheirodon-innesi', count: 10 }], volumeL: 100, widthCm: 40, planted: false, biomeSlug: 'amazonia' });
    store.chooseMode('fish');
    expect(store.input().biomeSlug).toBeUndefined();
  });

  it('saves progress and restores it in a fresh session', () => {
    store.chooseMode('fish');
    store.togglePick('corydoras-aeneus', 6);
    store.volumeL.set(120);
    store.planted.set(false);
    store.go(3);
    store.save();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [BuilderStore] });
    const again = TestBed.inject(BuilderStore);
    expect(again.restore()).toBe(true);
    expect(again.step()).toBe(3);
    expect(again.mode()).toBe('fish');
    expect(again.picks()).toEqual([{ slug: 'corydoras-aeneus', count: 6 }]);
    expect(again.volumeL()).toBe(120);
    expect(again.planted()).toBe(false);
  });

  it('remembers which metrics were already sent, so a reload does not count twice, and forgets them on reset', () => {
    store.chooseMode('fish');
    store.startedSent.set(true);
    store.completedSent.set(true);
    store.save();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [BuilderStore] });
    const again = TestBed.inject(BuilderStore);
    again.restore();
    expect(again.startedSent()).toBe(true);
    expect(again.completedSent()).toBe(true);
    again.reset();
    expect(again.startedSent()).toBe(false);
    expect(again.completedSent()).toBe(false);
  });

  it('ignores corrupted or foreign saved data', () => {
    localStorage.setItem('bf-builder', '{not json');
    expect(store.restore()).toBe(false);
    localStorage.setItem('bf-builder', JSON.stringify({ v: 99, picks: [{ slug: 'x', count: 3 }] }));
    expect(store.restore()).toBe(false);
    localStorage.setItem('bf-builder', JSON.stringify({ v: 1, step: 99, mode: 'evil', picks: [{ slug: '<script>', count: 3 }, { slug: 'ok-slug', count: -2 }, { slug: 'fine', count: 5, sex: 'x' }], volumeL: -5 }));
    expect(store.restore()).toBe(true);
    expect(store.mode()).toBeNull();
    expect(store.picks()).toEqual([{ slug: 'fine', count: 5 }]);
    expect(store.volumeL()).toBeNull();
    expect(store.step()).toBe(BUILDER_STEPS.length - 1);
  });

  it('resets everything, including what was saved', () => {
    store.chooseMode('fish');
    store.togglePick('danio-rerio', 6);
    store.save();
    store.reset();
    expect(store.hasProgress()).toBe(false);
    expect(store.step()).toBe(0);
    expect(localStorage.getItem('bf-builder')).toBeNull();
  });
});
