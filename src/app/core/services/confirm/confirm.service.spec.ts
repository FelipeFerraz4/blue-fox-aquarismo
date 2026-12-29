import { ConfirmService } from './confirm.service';

describe('ConfirmService', () => {
  it('resolves with the answer and clears the request', async () => {
    const service = new ConfirmService();
    const asked = service.ask({ message: 'Publicar?', confirmLabel: 'Publicar' });
    expect(service.request()?.message).toBe('Publicar?');
    service.answer(true);
    expect(await asked).toBe(true);
    expect(service.request()).toBeNull();
  });

  it('cancels the pending request when a new one arrives', async () => {
    const service = new ConfirmService();
    const first = service.ask({ message: 'A', confirmLabel: 'a' });
    const second = service.ask({ message: 'B', confirmLabel: 'b', danger: true });
    expect(await first).toBe(false);
    service.answer(false);
    expect(await second).toBe(false);
  });
});
