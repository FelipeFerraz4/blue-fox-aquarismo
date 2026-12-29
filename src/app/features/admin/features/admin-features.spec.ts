import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';

import { ConfirmService } from '../../../core/services/confirm/confirm.service';
import { FeatureService } from '../../../core/services/feature/feature-service';
import { AdminFeatures } from './admin-features';

describe('AdminFeatures', () => {
  let spectator: Spectator<AdminFeatures>;
  const flags = signal<Record<string, boolean>>({ catalog: false });
  const set = jest.fn().mockImplementation((_k: string, enabled: boolean) => {
    flags.set({ catalog: enabled });
    return of({ catalog: enabled });
  });

  const ask = jest.fn();
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    spectator.detectChanges();
  };
  const createComponent = createComponentFactory({
    component: AdminFeatures,
    providers: [provideRouter([]), { provide: ConfirmService, useValue: { ask } }, { provide: FeatureService, useValue: { flags, load: () => of({}), set } }],
  });

  beforeEach(() => {
    set.mockClear();
    ask.mockReset();
    flags.set({ catalog: false });
    spectator = createComponent();
  });

  it('shows the feature as hidden, with a preview link', () => {
    expect(spectator.query('h2')).toHaveText('Catálogo de peixes');
    expect(spectator.query('.badge')).toHaveText('Escondida');
    expect(spectator.query('a.btn')?.getAttribute('href')).toBe('/admin/preview/fish');
  });

  it('asks for confirmation in the modal before putting it live, then turns it on', async () => {
    ask.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    spectator.click('.btn-primary');
    await settle();
    expect(set).not.toHaveBeenCalled();
    spectator.click('.btn-primary');
    await settle();
    spectator.detectChanges();
    expect(set).toHaveBeenCalledWith('catalog', true);
    expect(spectator.query('.badge')).toHaveText('No ar');
    expect(spectator.query('.status-line')).toHaveText('está no ar');
  });

  it('takes it offline without asking', () => {
    flags.set({ catalog: true });
    spectator.detectChanges();
    spectator.click('.btn-primary');
    expect(set).toHaveBeenCalledWith('catalog', false);
  });
});
