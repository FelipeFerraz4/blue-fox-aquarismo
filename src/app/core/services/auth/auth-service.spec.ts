import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { AuthService } from './auth-service';

jest.mock('keycloak-js', () => {
  return jest.fn().mockImplementation(() => ({
    init: jest.fn().mockResolvedValue(true),
    login: jest.fn(),
    logout: jest.fn(),
    token: 'fake-token',
    authenticated: true,
    tokenParsed: { preferred_username: 'test-user', given_name: 'user', family_name: 'test' },
  }));
});

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize keycloak', async () => {
    const result = await service.init();
    expect(result).toBe(true);
  });

  it('should return token', () => {
    expect(service.getToken()).toBe('fake-token');
  });

  it('should return logged in status', () => {
    expect(service.isLoggedIn()).toBe(true);
  });

  it('should return username', () => {
    expect(service.getUsername()).toBe('test-user');
  });

  it('should return first name', () => {
    expect(service.getFirstName()).toBe('user');
  });

  it('should return last name', () => {
    expect(service.getLastName()).toBe('test');
  });

  it('should return full name', () => {
    expect(service.getUserFullName()).toBe('user test');
  });

  it('should call login', () => {
    const spy = jest.spyOn(service['kc'] as unknown as { login: () => void }, 'login');
    service.login();
    expect(spy).toHaveBeenCalled();
  });

  it('should call logout', () => {
    const spy = jest.spyOn(service['kc'] as unknown as { logout: () => void }, 'logout');
    service.logout();
    expect(spy).toHaveBeenCalled();
  });

  describe('dica de sessão (bf-auth-hint)', () => {
    const initMock = () => (service['kc'] as unknown as { init: jest.Mock }).init;

    it('visitante sem a dica não consulta o SSO', async () => {
      initMock().mockResolvedValue(false);
      await service.init();
      expect(initMock()).toHaveBeenCalledWith({ checkLoginIframe: false });
      expect(localStorage.getItem('bf-auth-hint')).toBeNull();
    });

    it('grava a dica ao logar e passa a usar check-sso', async () => {
      await service.init();
      expect(localStorage.getItem('bf-auth-hint')).toBe('1');
      await service.init();
      expect(initMock()).toHaveBeenLastCalledWith({ onLoad: 'check-sso', checkLoginIframe: false });
    });

    it('apaga a dica quando a sessão acabou no SSO', async () => {
      localStorage.setItem('bf-auth-hint', '1');
      initMock().mockResolvedValue(false);
      await service.init();
      expect(localStorage.getItem('bf-auth-hint')).toBeNull();
    });

    it('apaga a dica ao sair', () => {
      localStorage.setItem('bf-auth-hint', '1');
      service.logout();
      expect(localStorage.getItem('bf-auth-hint')).toBeNull();
    });
  });
});
