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

  it('only confirms a reason request after the minimum length, and resolves with the text', async () => {
    const service = spectator.inject(ConfirmService);
    const asked = service.askReason({ message: 'Suspender?', confirmLabel: 'Suspender', reasonLabel: 'Motivo', reasonHint: 'Mínimo de 5 caracteres', minLength: 5, maxLength: 500 });
    spectator.detectChanges();
    expect(spectator.query('label[for=confirm-reason]')).toHaveText('Motivo');
    expect(spectator.query('#confirm-reason-hint')).toHaveText('Mínimo de 5 caracteres');
    expect(spectator.query<HTMLButtonElement>('.btn-primary')?.disabled).toBe(true);

    spectator.typeInElement('abc', '#confirm-reason');
    expect(spectator.query<HTMLButtonElement>('.btn-primary')?.disabled).toBe(true);

    spectator.typeInElement('Dados em revisão', '#confirm-reason');
    expect(spectator.query<HTMLButtonElement>('.btn-primary')?.disabled).toBe(false);
    spectator.click('.btn-primary');
    expect(await asked).toBe('Dados em revisão');
  });

  it('starts every reason request with an empty field', async () => {
    const service = spectator.inject(ConfirmService);
    const base = { message: 'Suspender?', confirmLabel: 'Suspender', reasonLabel: 'Motivo', minLength: 5 };
    void service.askReason(base);
    spectator.detectChanges();
    spectator.typeInElement('Dados em revisão', '#confirm-reason');
    service.answer(false);
    void service.askReason(base);
    spectator.detectChanges();
    expect(spectator.query<HTMLTextAreaElement>('#confirm-reason')?.value).toBe('');
    service.answer(false);
  });
});
