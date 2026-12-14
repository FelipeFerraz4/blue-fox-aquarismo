import { Injectable, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Keycloak from 'keycloak-js';
import { environment } from '../../../../environments/environment';

/**
 * Marca (só "1", sem dado pessoal) de que alguém já entrou neste navegador. Sem ela, o app não
 * consulta o SSO ao abrir: visitante anônimo não é redirecionado nem depende do Keycloak no ar.
 */
const AUTH_HINT_KEY = 'bf-auth-hint';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private kc?: Keycloak;
  private isBrowser: boolean;
  private keycloakConfig = environment.keycloak;

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private ngZone: NgZone
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      this.kc = new Keycloak({
        url: this.keycloakConfig.url,
        realm: this.keycloakConfig.realm,
        clientId: this.keycloakConfig.clientId,
      });
    }
  }

  async init(): Promise<boolean> {
    if (!this.isBrowser || !this.kc) {
      return false;
    }

    try {
      const authenticated = await this.ngZone.runOutsideAngular(() =>
        this.kc!.init({
          // Sem onLoad, o init só processa a volta do login (code/state na URL), sem redirecionar.
          ...(this.hasAuthHint() ? { onLoad: 'check-sso' as const } : {}),
          checkLoginIframe: false,
        })
      );
      this.setAuthHint(authenticated);

      return authenticated;
    } catch {
      return false;
    }
  }

  private hasAuthHint(): boolean {
    try {
      return localStorage.getItem(AUTH_HINT_KEY) === '1';
    } catch {
      return false; // armazenamento bloqueado: segue como visitante
    }
  }

  private setAuthHint(loggedIn: boolean): void {
    try {
      if (loggedIn) localStorage.setItem(AUTH_HINT_KEY, '1');
      else localStorage.removeItem(AUTH_HINT_KEY);
    } catch {
      // armazenamento bloqueado: a pessoa só precisa clicar em "Login" a cada visita
    }
  }

  login() {
    this.kc?.login();
  }

  logout() {
    if (!this.kc || !this.isBrowser) return;

    this.setAuthHint(false);
    this.kc.logout({
      redirectUri: window.location.origin,
    });
  }

  getToken(): string | undefined {
    return this.kc?.token;
  }

  async getValidToken(): Promise<string | undefined> {
    if (!this.kc) return undefined;

    try {
      await this.kc.updateToken(30); // renova se faltar <30s
      return this.kc.token;
    } catch {
      this.login();
      return undefined;
    }
  }

  isLoggedIn(): boolean {
    return !!this.kc?.authenticated;
  }

  /** Token válido sem forçar login (para chamadas que podem seguir sem ele). */
  async getFreshToken(): Promise<string | undefined> {
    if (!this.kc?.authenticated) return undefined;
    try {
      await this.kc.updateToken(30);
      return this.kc.token;
    } catch {
      return undefined;
    }
  }

  /** Roles do realm no token (ex.: ROLE_AQUARIUM_EDITOR). */
  getRoles(): string[] {
    const access = this.kc?.tokenParsed?.['realm_access'] as { roles?: string[] } | undefined;
    return access?.roles ?? [];
  }

  /** Aceita a forma com e sem o prefixo ROLE_ (o backend também aceita as duas). */
  hasAnyRole(roles: readonly string[]): boolean {
    const mine = this.getRoles().map((r) => r.replace(/^ROLE_/, ''));
    return roles.some((r) => mine.includes(r.replace(/^ROLE_/, '')));
  }

  getUsername(): string | undefined {
    const claims = this.kc?.tokenParsed;
    return claims?.['preferred_username'] as string;
  }

  getEmail(): string | undefined {
    return this.kc?.tokenParsed?.['email'] as string | undefined;
  }

  /** Abre a conta no Keycloak (nome, e-mail, senha e sessões ficam no SSO). */
  manageAccount(): void {
    void this.kc?.accountManagement();
  }

  getFirstName(): string | undefined {
    const claims = this.kc?.tokenParsed;
    return claims?.['given_name'] as string;
  }

  getLastName(): string | undefined {
    const claims = this.kc?.tokenParsed;
    return claims?.['family_name'] as string;
  }

  getUserFullName(): string | undefined {
    const claims = this.kc?.tokenParsed;
    if (!claims) return undefined;

    const fn = (claims['given_name'] as string) || '';
    const ln = (claims['family_name'] as string) || '';

    const fullName = `${fn} ${ln}`.trim();
    return fullName || undefined;
  }
}