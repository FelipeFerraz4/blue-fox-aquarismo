import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * Marca uma requisição que deve levar o token do Keycloak (ex.: chamadas do painel /admin e a prévia de editor).
 * Só as marcadas recebem o token: as páginas públicas continuam anônimas mesmo com um editor logado, para não
 * mostrar rascunhos no site nem divergir do HTML pré-renderizado.
 *
 *   this.http.get(url, { context: withAuth() })
 *
 * Fica separado do `authInterceptor` para serviços de leitura poderem importar sem puxar o `keycloak-js`.
 */
export const WITH_AUTH = new HttpContextToken<boolean>(() => false);

export const withAuth = (): HttpContext => new HttpContext().set(WITH_AUTH, true);
