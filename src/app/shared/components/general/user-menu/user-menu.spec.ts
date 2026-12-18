import { Router, provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';

import { AuthService } from '../../../../core/services/auth/auth-service';
import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  let spectator: Spectator<UserMenu>;
  const auth = {
    getUserFullName: jest.fn().mockReturnValue('Maria Silva'),
    getUsername: jest.fn().mockReturnValue('maria'),
    hasAnyRole: jest.fn(),
    logout: jest.fn(),
  };

  const createComponent = createComponentFactory({
    component: UserMenu,
    providers: [provideRouter([{ path: '**', children: [] }]), { provide: AuthService, useValue: auth }],
    detectChanges: false,
  });

  const create = (editor = true) => {
    auth.hasAnyRole.mockReturnValue(editor);
    spectator = createComponent();
    spectator.detectChanges();
  };
  const trigger = () => spectator.query('button.trigger') as HTMLButtonElement;
  const links = () => spectator.queryAll('.panel a').map((a) => a.getAttribute('href'));

  beforeEach(() => jest.clearAllMocks());

  it('mostra perfil, painel e sair para editores', () => {
    create();
    expect(links()).toEqual(['/account', '/admin']);
    expect(spectator.query('.logout')).toBeTruthy();
  });

  it('esconde o painel de quem não é editor', () => {
    create(false);
    expect(links()).toEqual(['/account']);
  });

  it('abre e fecha no clique, informando o estado', () => {
    create();
    spectator.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    spectator.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('fecha com Esc, clique fora e ao navegar', async () => {
    create();
    spectator.component.toggle();
    spectator.dispatchKeyboardEvent(spectator.element, 'keydown', 'Escape');
    expect(spectator.component.open()).toBe(false);

    spectator.component.toggle();
    document.body.click();
    expect(spectator.component.open()).toBe(false);

    spectator.component.toggle();
    await spectator.inject(Router).navigateByUrl('/about');
    expect(spectator.component.open()).toBe(false);
  });

  it('sai da conta', () => {
    create();
    spectator.click('.logout');
    expect(auth.logout).toHaveBeenCalled();
  });
});
