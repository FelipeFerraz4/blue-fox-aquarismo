import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { AuthService } from './auth-service';

const kc = {
  init: jest.fn(),
  login: jest.fn(),
  logout: jest.fn(),
  token: 'fake-token',
  authenticated: true,
  tokenParsed: { preferred_username: 'test-user', given_name: 'user', family_name: 'test' },
};
const mockKeycloak = jest.fn(() => kc);
jest.mock('keycloak-js', () => ({ __esModule: true, default: mockKeycloak }));

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    jest.clearAllMocks();
    kc.init.mockResolvedValue(true);
    kc.authenticated = true;
    TestBed.configureTestingModule({
      providers: [AuthService, { provide: PLATFORM_ID, useValue: 'browser' }],
    });
    service = TestBed.inject(AuthService);
  });

  describe('visitante que nunca entrou', () => {
    it('não carrega o Keycloak ao abrir o site', async () => {
      expect(await service.init()).toBe(false);
      expect(mockKeycloak).not.toHaveBeenCalled();
      expect(service.isLoggedIn()).toBe(false);
      expect(service.getToken()).toBeUndefined();
    });

    it('carrega e abre o login ao clicar, voltando para a mesma página', async () => {
      const redirectUri = window.location.href;
      service.login();
      await flush();
      expect(kc.init).toHaveBeenCalledWith({ checkLoginIframe: false });
      expect(kc.login).toHaveBeenCalledWith({ redirectUri });
    });

    it('processa a volta do login e grava a dica', async () => {
      window.location.hash = '#state=abc&session_state=x&code=123';
      expect(await service.init()).toBe(true);
      expect(kc.init).toHaveBeenCalledWith({ checkLoginIframe: false });
      expect(localStorage.getItem('bf-auth-hint')).toBe('1');
    });
  });

  describe('quem já entrou neste navegador (bf-auth-hint)', () => {
    beforeEach(() => localStorage.setItem('bf-auth-hint', '1'));

    it('consulta a sessão no SSO e expõe os dados do token', async () => {
      expect(await service.init()).toBe(true);
      expect(kc.init).toHaveBeenCalledWith({ onLoad: 'check-sso', checkLoginIframe: false });
      expect(service.isLoggedIn()).toBe(true);
      expect(service.getToken()).toBe('fake-token');
      expect(service.getUsername()).toBe('test-user');
      expect(service.getFirstName()).toBe('user');
      expect(service.getLastName()).toBe('test');
      expect(service.getUserFullName()).toBe('user test');
    });

    it('apaga a dica quando a sessão acabou no SSO', async () => {
      kc.init.mockResolvedValue(false);
      kc.authenticated = false;
      expect(await service.init()).toBe(false);
      expect(localStorage.getItem('bf-auth-hint')).toBeNull();
    });

    it('não quebra o site se a consulta falhar', async () => {
      kc.init.mockRejectedValue(new Error('SSO fora do ar'));
      expect(await service.init()).toBe(false);
      expect(service.isLoggedIn()).toBe(false);
    });

    it('sai e apaga a dica', async () => {
      await service.init();
      service.logout();
      expect(kc.logout).toHaveBeenCalled();
      expect(localStorage.getItem('bf-auth-hint')).toBeNull();
    });
  });
});
