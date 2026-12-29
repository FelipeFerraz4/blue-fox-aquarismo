import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';

import { ConfirmService } from '../../../../core/services/confirm/confirm.service';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let spectator: Spectator<ConfirmDialog>;
  const createComponent = createComponentFactory(ConfirmDialog);

  beforeAll(() => {
    // O jsdom não implementa o <dialog> modal.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  });

  beforeEach(() => (spectator = createComponent()));

  it('shows the question with the action label and resolves on confirm', async () => {
    const service = spectator.inject(ConfirmService);
    const asked = service.ask({ message: 'Publicar “Betta”?', confirmLabel: 'Publicar' });
    spectator.detectChanges();
    expect(spectator.query('#confirm-message')).toHaveText('Publicar “Betta”?');
    expect(spectator.query('.btn-primary')).toHaveText('Publicar');
    expect(spectator.query('dialog')?.hasAttribute('open')).toBe(true);
    spectator.click('.btn-primary');
    expect(await asked).toBe(true);
    spectator.detectChanges();
    expect(spectator.query('dialog')?.hasAttribute('open')).toBe(false);
  });

  it('cancels with the button, and with Esc', async () => {
    const service = spectator.inject(ConfirmService);
    let asked = service.ask({ message: 'Tirar do ar?', confirmLabel: 'Tirar do ar', danger: true });
    spectator.detectChanges();
    expect(spectator.query('.btn-primary')).toHaveClass('danger');
    spectator.click(spectator.queryAll('.actions .btn')[0]);
    expect(await asked).toBe(false);

    asked = service.ask({ message: 'Outra?', confirmLabel: 'Ok' });
    spectator.detectChanges();
    spectator.dispatchFakeEvent('dialog', 'cancel');
    expect(await asked).toBe(false);
  });
});
