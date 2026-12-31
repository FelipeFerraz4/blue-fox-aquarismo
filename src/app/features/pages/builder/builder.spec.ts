import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { BuilderService } from '../../../core/services/aquarismo/builder-service';
import { CatalogService } from '../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../core/services/feature/feature-service';
import { PreviewContext } from '../../../core/services/preview/preview-context';
import { SeoService } from '../../../core/services/seo/seo-service';
import { ReportService } from '../../../core/services/report/report-service';
import { Biome, Species } from '../../../shared/model/types/aquarismo';
import { BuilderReview } from '../../../shared/model/types/builder';
import { Builder } from './builder';

const biome = { id: 'b1', slug: 'amazonia', name: 'Amazônia', description: 'Rios de água preta.' } as unknown as Biome;
const neon = { id: 's1', slug: 'paracheirodon-innesi', commonName: 'Tetra-neon', scientificName: 'Paracheirodon innesi', adultSizeCm: 4, minGroupSize: 6, temperament: 'PEACEFUL', maleTemperament: null } as unknown as Species;
const betta = { id: 's2', slug: 'betta-splendens', commonName: 'Betta', scientificName: 'Betta splendens', adultSizeCm: 6, minGroupSize: 1, temperament: 'SEMI_AGGRESSIVE', maleTemperament: 'AGGRESSIVE' } as unknown as Species;

const review = (over: Partial<BuilderReview> = {}): BuilderReview =>
  ({
    locale: 'pt-BR',
    status: 'ATTENTION',
    alerts: [{ level: 'ATTENTION', code: 'GROUP_SMALL', message: 'Tetra-neon vive em grupo.' }, { level: 'INFO', code: 'JUMPS', message: 'Mantenha tampado.' }],
    tank: { volumeL: 100, volumeAssumed: false, minVolumeL: 60, suggestedVolumeL: 60, lengthCm: null, widthCm: null, heightCm: null, minLengthCm: 60, volumeFromDimensionsL: null, weightKg: { min: 130, max: 150 } },
    stocking: { totalFish: 3, totalAdultCm: 12, cmPerLiter: 0.1, level: 'OK' },
    parameters: { ok: true, temperatureC: { min: 22, max: 26 }, ph: { min: 6, max: 7 }, gh: null, suggestedTemperatureC: 24 },
    fish: [{ slug: 'paracheirodon-innesi', commonName: 'Tetra-neon', scientificName: 'x', count: 3, sex: null, adultSizeCm: 4 }],
    biome: null,
    planted: true,
    plants: [],
    equipment: [{ type: 'HEATER', slug: 'aquecedor', name: 'Aquecedor', description: 'd', sizingNote: 'De 0,5 a 1 W por litro.', guideSlug: 'aquarium-heater-guide', recommended: { min: 50, max: 100, unit: 'W' } }],
    shoppingList: [{ key: 'tank', label: 'Aquário', detail: 'Mínimo de 100 L', guideSlug: null, optional: false }, { key: 'pump', label: 'Bomba', detail: null, guideSlug: null, optional: true }],
    schedule: [{ key: 'SETUP', when: 'Semana 0', title: 'Montagem', text: 'Monte.' }],
    articles: [{ slug: 'aquarium-cycling-guide', title: 'Ciclagem do aquário' }],
    compatibilityLevel: 'COMPATIBLE',
    ...over,
  }) as BuilderReview;

describe('Builder', () => {
  let spectator: Spectator<Builder>;
  const reviewFn = jest.fn();
  const pdfFn = jest.fn();
  const eventFn = jest.fn();
  const listSpecies = jest.fn();
  const flags = { plants: false };

  const createComponent = createComponentFactory({
    component: Builder,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { listSpecies, listBiomes: () => of([biome]) } },
      { provide: BuilderService, useValue: { review: reviewFn, pdf: pdfFn, event: eventFn } },
      { provide: FeatureService, useValue: { isOn: (key: string) => (flags as Record<string, boolean>)[key] === true } },
      { provide: SeoService, useValue: { updateMetadata: jest.fn() } },
      { provide: ReportService, useValue: { contactEmail: 'x@y.z', mailtoLink: () => '' } },
    ],
    detectChanges: false,
  });

  const click = (selector: string) => {
    spectator.click(selector);
    spectator.detectChanges();
  };
  const flush = () => {
    tick(400);
    spectator.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    flags.plants = false;
    jest.resetAllMocks();
    listSpecies.mockReturnValue(of([neon, betta]));
    reviewFn.mockReturnValue(of(review()));
    eventFn.mockReturnValue(of(undefined));
  });

  it('starts at step 1 with real radio buttons in a fieldset, and tells the reader why it cannot advance', fakeAsync(() => {
    spectator = createComponent();
    spectator.detectChanges();
    expect(spectator.query('h1')).toHaveText('Monte seu aquário');
    expect(spectator.query('h2')).toHaveText('Começar');
    expect(spectator.query('fieldset legend')).toHaveText('Por onde você quer começar?');
    expect(spectator.queryAll('input[type="radio"]')).toHaveLength(2);
    expect(spectator.query('.stepper li.current')?.getAttribute('aria-current')).toBe('step');

    click('.actions .btn-primary');
    expect(spectator.query('.status-line')).toHaveText('Escolha por onde começar');
    expect(spectator.query('h2')).toHaveText('Começar');
  }));

  it('shows the biomes after choosing that path, then moves to the fish list loaded for the biome', fakeAsync(() => {
    spectator = createComponent();
    spectator.detectChanges();
    click('#mode-biome');
    expect(spectator.query('#biome-amazonia')).toExist();
    click('.actions .btn-primary');
    expect(spectator.query('.status-line')?.textContent?.trim()).toBe('Escolha um bioma para continuar.');
    click('#biome-amazonia');
    click('.actions .btn-primary');
    expect(spectator.query('h2')).toHaveText('Peixes');
    expect(listSpecies).toHaveBeenLastCalledWith({ waterType: 'FRESH', biome: 'amazonia' });
    expect(spectator.queryAll('.species-row')).toHaveLength(2);
  }));

  it('adds a fish with its minimum group, asks for the sex only for the betta, and reviews live', fakeAsync(() => {
    spectator = createComponent();
    spectator.detectChanges();
    click('#mode-fish');
    click('.actions .btn-primary');
    click('#sp-paracheirodon-innesi');
    flush();
    expect((spectator.query('#cnt-paracheirodon-innesi') as HTMLInputElement).value).toBe('6');
    expect(spectator.query('#sex-paracheirodon-innesi')).toBeNull();
    expect(reviewFn).toHaveBeenCalledWith(expect.objectContaining({ species: [{ slug: 'paracheirodon-innesi', count: 6 }], planted: true }));
    expect(spectator.query('.panel')).toHaveText('Projeto com pontos de atenção');
    expect(spectator.queryAll('.panel .alerts li')).toHaveLength(1); // só os alertas de compatibilidade/grupo, não o INFO de saltos

    click('#sp-betta-splendens');
    expect(spectator.query('#sex-betta-splendens')).toExist();
  }));

  it('filters the species list by the search box', fakeAsync(() => {
    spectator = createComponent();
    spectator.detectChanges();
    click('#mode-fish');
    click('.actions .btn-primary');
    spectator.typeInElement('bett', '#fish-search');
    spectator.detectChanges();
    expect(spectator.queryAll('.species-row')).toHaveLength(1);
    expect(spectator.query('.species-row')).toHaveText('Betta');
  }));

  it('walks through config, tank and equipment to the review, with alerts as text', fakeAsync(() => {
    spectator = createComponent();
    spectator.detectChanges();
    click('#mode-fish');
    click('.actions .btn-primary');
    click('#sp-paracheirodon-innesi');
    flush();
    click('.actions .btn-primary'); // config
    expect(spectator.queryAll('input[type="radio"][disabled]').length).toBe(3); // salgada, high tech e criação: em breve
    click('#decor-decorative');
    click('.actions .btn-primary'); // tank
    expect(spectator.query('h2')).toHaveText('Aquário');
    spectator.typeInElement('100', '#tank-volume');
    spectator.dispatchFakeEvent('#tank-volume', 'change');
    flush();
    expect(reviewFn).toHaveBeenLastCalledWith(expect.objectContaining({ volumeL: 100, planted: false }));
    click('.actions .btn-primary'); // equipment
    expect(spectator.query('table tbody th')).toHaveText('Aquecedor');
    expect(spectator.query('table tbody td')).toHaveText('50 – 100 W');
    click('.actions .btn-primary'); // review
    expect(spectator.query('.status-banner')).toHaveText('Projeto com pontos de atenção');
    expect(spectator.queryAll('.alerts li .lvl').map((e) => e.textContent?.trim())).toEqual(['Atenção:', 'Nota:']);
    expect(spectator.query('.btn-primary:not(.actions .btn-primary)')).toBeNull();
    expect(spectator.queryAll('.actions .btn-primary').length).toBeGreaterThan(0);
  }));

  const anubiasPlant = { slug: 'anubias-barteri-nana', commonName: 'Anúbias-nana', scientificName: 'Anubias barteri var. nana', growthForm: 'EPIPHYTE', placement: 'FOREGROUND', maxHeightCm: 12, light: 'LOW', co2: 'NOT_NEEDED', difficulty: 'BEGINNER', rootFeeder: false, imageUrl: null };
  const openReviewWithPlants = () => {
    reviewFn.mockReturnValue(of(review({ plants: [anubiasPlant] })));
    localStorage.setItem('bf-builder', JSON.stringify({ v: 1, step: 5, mode: 'fish', biomeSlug: null, picks: [{ slug: 'paracheirodon-innesi', count: 6 }], planted: true, volumeL: 100, lengthCm: null, widthCm: null, heightCm: null }));
    spectator = createComponent();
    spectator.detectChanges();
    flush();
  };

  it('lists the suggested plants in the review, without a link while the plants catalog is off', fakeAsync(() => {
    openReviewWithPlants();
    expect(spectator.queryAll('h3').map((h) => h.textContent?.trim())).toContain('Plantas sugeridas');
    const item = spectator.query('h3 + p + ul.list li')!;
    expect(item).toHaveText('Anúbias-nana');
    expect(item).toHaveText('Primeiro plano, 12 cm, luz Fraca');
    expect(item.querySelector('a')).toBeNull();
  }));

  it('links each suggested plant to its sheet when the plants catalog is on', fakeAsync(() => {
    flags.plants = true;
    openReviewWithPlants();
    expect(spectator.query('h3 + p + ul.list li a')?.getAttribute('href')).toBe('/plants/anubias-barteri-nana');
  }));

  it('leaves out the plants section when the review has none', fakeAsync(() => {
    localStorage.setItem('bf-builder', JSON.stringify({ v: 1, step: 5, mode: 'fish', biomeSlug: null, picks: [{ slug: 'paracheirodon-innesi', count: 6 }], planted: false, volumeL: 100, lengthCm: null, widthCm: null, heightCm: null }));
    spectator = createComponent();
    spectator.detectChanges();
    flush();
    expect(spectator.queryAll('h3').map((h) => h.textContent?.trim())).not.toContain('Plantas sugeridas');
  }));

  it('downloads the PDF from the review, and explains the rate limit and an outage', fakeAsync(() => {
    spectator = createComponent();
    spectator.component['store'].mode.set('fish');
    spectator.component['store'].picks.set([{ slug: 'paracheirodon-innesi', count: 6 }]);
    spectator.component['store'].go(5);
    spectator.detectChanges();
    flush();
    const create = jest.fn().mockReturnValue('blob:x');
    const revoke = jest.fn();
    (URL as unknown as { createObjectURL: unknown }).createObjectURL = create;
    (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = revoke;
    const clicked = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    pdfFn.mockReturnValueOnce(of(new Blob(['%PDF'])));
    spectator.click('.actions .btn-primary');
    expect(pdfFn).toHaveBeenCalledWith(expect.objectContaining({ species: [{ slug: 'paracheirodon-innesi', count: 6 }] }));
    expect(create).toHaveBeenCalled();
    expect(clicked).toHaveBeenCalled();
    expect(revoke).toHaveBeenCalledWith('blob:x');

    pdfFn.mockReturnValueOnce(throwError(() => ({ status: 429 })));
    spectator.click('.actions .btn-primary');
    spectator.detectChanges();
    expect(spectator.query('.hint[role="status"]')).toHaveText('muitos PDFs');

    pdfFn.mockReturnValueOnce(throwError(() => ({ status: 503 })));
    spectator.click('.actions .btn-primary');
    spectator.detectChanges();
    expect(spectator.query('.hint[role="status"]')).toHaveText('fora do ar');
    clicked.mockRestore();
  }));

  it('counts a started project once, when the reader chooses where to start (not on page load)', fakeAsync(() => {
    spectator = createComponent();
    spectator.detectChanges();
    flush();
    expect(eventFn).not.toHaveBeenCalled();
    click('#mode-fish');
    flush();
    expect(eventFn).toHaveBeenCalledTimes(1);
    expect(eventFn).toHaveBeenCalledWith('STARTED');
    click('#mode-biome');
    click('#mode-fish');
    flush();
    expect(eventFn).toHaveBeenCalledTimes(1);
  }));

  it('counts a completed project once, with the biome and the species, when the review is reached', fakeAsync(() => {
    reviewFn.mockReturnValue(of(review({ biome: { slug: 'amazonia', name: 'Amazônia' } })));
    spectator = createComponent();
    spectator.component['store'].mode.set('biome');
    spectator.component['store'].biomeSlug.set('amazonia');
    spectator.component['store'].picks.set([{ slug: 'paracheirodon-innesi', count: 6 }]);
    spectator.detectChanges();
    flush();
    expect(eventFn).toHaveBeenCalledTimes(1); // STARTED (mode already chosen)
    expect(eventFn).not.toHaveBeenCalledWith('COMPLETED', expect.anything());
    spectator.component['store'].go(5);
    spectator.detectChanges();
    flush();
    expect(eventFn).toHaveBeenCalledWith('COMPLETED', { biomeSlug: 'amazonia', speciesSlugs: ['paracheirodon-innesi'] });
    spectator.component['store'].go(4);
    spectator.component['store'].go(5);
    spectator.detectChanges();
    flush();
    expect(eventFn.mock.calls.filter((c) => c[0] === 'COMPLETED')).toHaveLength(1);
  }));

  it('does not count again after a reload of a project whose events were already sent', fakeAsync(() => {
    localStorage.setItem('bf-builder', JSON.stringify({ v: 1, step: 5, mode: 'fish', biomeSlug: null, picks: [{ slug: 'paracheirodon-innesi', count: 6 }], planted: true, volumeL: null, lengthCm: null, widthCm: null, heightCm: null, startedSent: true, completedSent: true }));
    spectator = createComponent();
    spectator.detectChanges();
    flush();
    expect(eventFn).not.toHaveBeenCalled();
  }));

  it('never counts an editor preview', fakeAsync(() => {
    spectator = createComponent();
    spectator.inject(PreviewContext).active.set(true);
    spectator.detectChanges();
    click('#mode-fish');
    spectator.component['store'].picks.set([{ slug: 'paracheirodon-innesi', count: 6 }]);
    spectator.component['store'].go(5);
    spectator.detectChanges();
    flush();
    expect(eventFn).not.toHaveBeenCalled();
  }));

  it('does not let a failing metrics call disturb the reader', fakeAsync(() => {
    eventFn.mockReturnValue(throwError(() => new Error('offline')));
    spectator = createComponent();
    spectator.detectChanges();
    click('#mode-fish');
    flush();
    expect(spectator.query('h2')).toHaveText('Começar');
    expect(spectator.query('#mode-fish')).toExist();
  }));

  it('shows a clear message when the review fails, and resumes a saved project', fakeAsync(() => {
    localStorage.setItem('bf-builder', JSON.stringify({ v: 1, step: 1, mode: 'fish', biomeSlug: null, picks: [{ slug: 'paracheirodon-innesi', count: 8 }], planted: true, volumeL: null, lengthCm: null, widthCm: null, heightCm: null }));
    reviewFn.mockReturnValue(throwError(() => new Error('down')));
    spectator = createComponent();
    spectator.detectChanges();
    flush();
    expect(spectator.query('h2')).toHaveText('Peixes');
    expect(spectator.query('.panel[role="status"]')).toHaveText('Retomamos o projeto');
    expect(spectator.query('#live-title')?.closest('section')).toHaveText('Não foi possível calcular a revisão');
    click('.panel .btn');
    expect(spectator.query('h2')).toHaveText('Começar');
    expect(localStorage.getItem('bf-builder')).toBeNull();
  }));
});
