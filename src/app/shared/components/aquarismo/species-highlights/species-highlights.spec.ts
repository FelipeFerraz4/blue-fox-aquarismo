import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { Species } from '../../../model/types/aquarismo';
import { SpeciesHighlights } from './species-highlights';

const fish = (slug: string, views = 0) => ({ id: slug, slug, commonName: slug, scientificName: slug, imageUrl: null, views }) as unknown as Species;

describe('SpeciesHighlights', () => {
  let spectator: Spectator<SpeciesHighlights>;
  const load = jest.fn();
  const listSpecies = jest.fn();
  const getSpecies = jest.fn();

  const createComponent = createComponentFactory({
    component: SpeciesHighlights,
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: { listSpecies, getSpecies } },
      { provide: FeatureService, useValue: { load } },
    ],
    detectChanges: false,
  });

  const render = (rows: ('recent' | 'viewed' | 'related')[], url = '/') => {
    spectator = createComponent({ props: { rows } });
    jest.spyOn(spectator.inject(Router), 'url', 'get').mockReturnValue(url);
    spectator.detectChanges();
  };
  const titles = () => spectator.queryAll('h3').map((h) => h.textContent?.trim());
  const links = () => spectator.queryAll('.card').map((a) => a.getAttribute('href'));

  beforeEach(() => {
    jest.clearAllMocks();
    load.mockReturnValue(of({ catalog: true }));
    listSpecies.mockImplementation((f: { sort?: string }) =>
      of(f.sort === 'views' ? [fish('neon', 9), fish('guppy')] : [fish('betta-splendens'), fish('colisa')]),
    );
    getSpecies.mockReturnValue(of(fish('betta-splendens')));
  });

  it('shows the latest and the most viewed fish, ignoring fish nobody opened', () => {
    render(['recent', 'viewed']);
    expect(titles()).toEqual(['Adicionados recentemente', 'Mais vistos']);
    expect(links()).toEqual(['/fish/betta-splendens', '/fish/colisa', '/fish/neon']);
  });

  it('recommends the fish of the open article and does not repeat it below', () => {
    render(['related'], '/articles/betta-fish-7-care-tips?x=1');
    expect(getSpecies).toHaveBeenCalledWith('betta-splendens');
    expect(links()).toEqual(['/fish/betta-splendens']);

    render(['recent'], '/articles/betta-fish-7-care-tips');
    expect(spectator.queryAll('.card').map((a) => a.getAttribute('href'))).toContain('/fish/colisa');
    expect(spectator.element.textContent).not.toContain('betta-splendens');
  });

  it('shows nothing while the catalog is off or the API fails', () => {
    load.mockReturnValue(of({ catalog: false }));
    render(['recent']);
    expect(spectator.query('section')).toBeNull();
    expect(listSpecies).not.toHaveBeenCalled();

    load.mockReturnValue(of({ catalog: true }));
    listSpecies.mockReturnValue(throwError(() => new Error('500')));
    render(['recent']);
    expect(spectator.query('section')).toBeNull();
  });
});
