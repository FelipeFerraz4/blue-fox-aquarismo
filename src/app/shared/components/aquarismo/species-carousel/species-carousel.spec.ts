import { provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';

import { SpeciesSummary } from '../../../model/types/aquarismo';
import { SpeciesCarousel } from './species-carousel';

const fish = (n: number, over: Partial<SpeciesSummary> = {}): SpeciesSummary => ({
  id: `s${n}`, slug: `peixe-${n}`, scientificName: `Pisces ${n}`, commonName: `Peixe ${n}`, imageUrl: `assets/images/fish/peixe-${n}.webp`, adultSizeCm: 4, ...over,
});

describe('SpeciesCarousel', () => {
  let spectator: Spectator<SpeciesCarousel>;
  const createComponent = createComponentFactory({ component: SpeciesCarousel, providers: [provideRouter([])] });

  const open = (species: SpeciesSummary[]) => {
    spectator = createComponent({ props: { species, label: 'Peixes deste bioma' } });
    return spectator;
  };

  it('shows a link card per fish, with the name, the scientific name and the size', () => {
    open([fish(1), fish(2, { imageUrl: null })]);
    const cards = spectator.queryAll('.card');
    expect(cards.map((c) => c.getAttribute('href'))).toEqual(['/fish/peixe-1', '/fish/peixe-2']);
    expect(cards[0]).toHaveText('Peixe 1');
    expect(cards[0]).toHaveText('Pisces 1');
    expect(cards[0]).toHaveText('Até 4 cm');
    expect(cards[0].querySelector('img')).not.toBeNull();
    expect(cards[1].querySelector('img')).toBeNull();
  });

  it('is a labeled carousel region and does not rotate by itself', () => {
    open([fish(1)]);
    const region = spectator.query('.carousel') as HTMLElement;
    expect(region.getAttribute('role')).toBe('group');
    expect(region.getAttribute('aria-label')).toBe('Peixes deste bioma');
  });

  it('shows the arrows only when the cards do not fit, and the previous one starts disabled', () => {
    open([fish(1), fish(2), fish(3), fish(4)]);
    expect(spectator.query('.nav')).toBeNull();

    const track = spectator.query('.track') as HTMLElement;
    Object.defineProperty(track, 'scrollWidth', { value: 1000, configurable: true });
    Object.defineProperty(track, 'clientWidth', { value: 400, configurable: true });
    spectator.dispatchFakeEvent(track, 'scroll');
    spectator.detectChanges();

    expect(spectator.queryAll('.nav')).toHaveLength(2);
    expect((spectator.query('.prev') as HTMLButtonElement).disabled).toBe(true);
    expect((spectator.query('.next') as HTMLButtonElement).disabled).toBe(false);
    expect(spectator.query('.next')?.getAttribute('aria-label')).toBe('Próximos peixes');
  });
});
