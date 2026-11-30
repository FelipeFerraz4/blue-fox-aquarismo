# Blue Fox Aquarismo - Contexto de Engenharia & IA

Este documento serve como guia de contexto para assistentes de IA. Ele descreve a arquitetura, as convenções e o domínio do projeto para garantir que as sugestões de código sejam precisas.

## 🌌 Visão Geral do Domínio
A **Blue Fox Aquarismo** é uma plataforma educacional técnica sobre aquarismo. 
- **Público-alvo:** Aquaristas iniciantes e avançados.
- **Diferencial:** Abordagem científica (física de fluidos, biologia, cálculos de engenharia para aquários).
- **Entidades principais:** Artigos (Post), Simuladores, Espécies, Parâmetros de Água.

## 🏗️ Arquitetura do Frontend (Angular 22)

### Estrutura de Pastas (Core-Feature-Shared)
O projeto segue o padrão modular para escalabilidade e SSR:
- `src/app/core`: Singletons e lógica global. Contém `SeoService` (essencial para SSR), `PostService`, `AuthService` e `ApiService`.
- `src/app/features`: Módulos de página e apps integrados.
  - `pages/main`: Página principal com conteúdo dinâmico.
  - `pages/articles`: Cada artigo técnico tem seu próprio componente para controle fino de SEO e interatividade.
  - `apps`: Aplicações integradas ao projeto.
- `src/app/shared`: Componentes reutilizáveis, modelos (Types/Interfaces) e mocks.

### Tech Stack & Padrões
- **Angular 22:** Priorizar o uso de **Signals** para reatividade e **Standalone Components**.
- **SSR (Server-Side Rendering):** Essencial para indexação de artigos técnicos. Evitar acesso direto ao `window` ou `document` sem checar o `isPlatformBrowser`.
- **I18n:** `@ngx-translate` com pt-BR (padrão) e en; ver regra 15 e a skill `bluefox-add-language`.
- **Estilização:** SCSS modular. Seguir o design system baseado no Angular Material.
- **Testes:** Priorizar Jest com Spectator.

## 🛠️ Regras de Desenvolvimento

1.  **SEO & Metadados:** Todo componente em `features/pages` deve injetar o `SeoService` e definir `title` e `meta tags` no `ngOnInit`.
2.  **Performance de Imagem:** Utilizar prioritariamente o formato `.webp` disponível em `assets/images`.
3.  **Traduções:** Nunca "hardcodar" texto de interface no HTML: use `{{ 'SECAO.CHAVE' | translate }}` (atributos: `[attr.aria-label]="'X' | translate"`; texto com `<strong>`: `[innerHTML]`; nunca ponha entrada do usuário em `innerHTML`). Chave nova vai em **todos** os `src/assets/i18n/*.json` (o `i18n-keys.spec.ts` falha se faltar).
4.  **Tipagem:** Proibido o uso de `any`. Definir interfaces em `shared/model/types/`.
5.  **Domínio:** o site é `https://bluefoxaquarismo.space`. Use sempre esse domínio nas URLs de SEO (canonical, `og:url`, sitemap).
6.  **Publicar um artigo:** só artigos publicados têm rota em produção (cada rota é pré-renderizada no build e, sem texto, viraria uma página vazia com status 200 indexável). Hoje os 26 artigos do blog (10 guias, 5 fundamentos, o hub de biomas, 3 biomas, o hub de famílias, o de compatibilidade e 5 guias de família) estão publicados em `publishedRoutes`. Para um **novo rascunho**: (1) crie o componente e escreva o texto no `<article class="content">`, em pt-BR e em inglês (regra 15); (2) registre a rota em `draftRoutes` de `features/pages/articles/articles.routing.ts`, que só existe em `ng serve` (no build de produção responde 404 e não é pré-renderizada); (3) para publicar, mova a rota para `publishedRoutes`, acrescente o caminho em `PAGES` de `scripts/sitemap.mjs` e rode `npm run sitemap`, e publique o post no backend (`PUT /api/v1/posts/:id` com `{"published": true}` e as `translations`, ou crie o post se ele ainda não existir). O build precisa de acesso à API de produção para pré-renderizar o cabeçalho do artigo; e na prévia local o cabeçalho só aparece se o seu backend local tiver o post publicado.

7.  **Change detection (Angular 22 = `OnPush` por padrão):** estado que muda depois de uma resposta HTTP ou de outro callback assíncrono deve ser um **signal** (`signal()` + `.set()`), e o template o lê com `()`. Atribuir um campo comum dentro de `subscribe` não redesenha o componente: no SSR o HTML sai vazio e no navegador só aparece depois de outro evento.
8.  **Pré-renderização e rate limit:** o build faz várias requisições à blog-api, que tem rate limit no nginx (10 req/s por IP). O Dockerfile usa `NG_BUILD_MAX_WORKERS=1` para não estourar o limite; sem isso, alguns artigos saem sem cabeçalho. Para buildar localmente com o mesmo comportamento: `NG_BUILD_MAX_WORKERS=1 npm run build:prod`.

9.  **Estilo dos artigos:** todos os artigos usam o padrão Blue Fox (`articles/articles-style-bluefox.scss` + classe `bf-article`; skill `bluefox-new-article`), carregado como estilo **global** pelo `angular.json` (não vai no `styleUrls` do artigo) e escopado por `.bf-article`. Ele acompanha o tema e o alto contraste. No `.scss` próprio de um artigo (encapsulado), regras por tema usam `:host-context(html[data-theme='light'])`, porque `html[...] .x` não casa.

10. **Tema claro/escuro:** `<html data-theme="light|dark">`, resolvido pelo script inline do `index.html` (sem piscar) e pelo `ThemeService` (`core/services/theme/`, preferência em `localStorage` `bf-theme`; ausente = seguir o sistema). Fundo, texto e borda **só com os tokens** do `styles.scss` (`--bg-page`, `--surface*`, `--text*`, `--accent`, `--link`, `--border`, `rgba(var(--tint-rgb|--accent-rgb|--surface-rgb), a)`, `--sea-*`). Ficam fixos de propósito: fundos de destaque (`#4fc3f7`, gradientes da marca), o texto sobre eles e tudo que fica sobre imagem (capa dos artigos, carrossel, destaque da home).

11. **Rotas e 404 no SSR:** `app.routes.server.ts` lista as rotas pré-renderizadas e termina com `**` em `RenderMode.Server` + `status: 404` (a `NotFound`). Ao criar uma rota de topo nova, inclua-a lá; senão ela responde 404 no SSR.

12. **Acessibilidade (WCAG AA):** barra flutuante `A11yToolbar` + `AccessibilityService` (skill `bluefox-accessibility`): `bf-font-scale` (A-/A+ escala o `font-size` do `<html>`, então **use `rem`**, não px), `bf-contrast` (`<html data-contrast="high">`, tokens redefinidos no `styles.scss`) e tema. Código novo: contraste ≥ 4,5:1 nos 4 modos (claro, escuro e alto contraste de cada), rótulo em todo campo e botão de ícone, sem `outline: none` sem substituto, alvos ≥ 24px, títulos sem pular nível e um só `h1` por página, animações respeitando `prefers-reduced-motion`. Confira com axe e Lighthouse (meta: 100).

13. **Painel `/admin` e autenticação:** papéis só pelas constantes de `core/auth/roles.constants.ts` (`KeycloakRole`, `CONTENT_MANAGER_ROLES`) e `roleGuard` com `data.roles`. O token do Keycloak **só** vai nas requisições marcadas com `withAuth()` (`core/interceptors/auth.interceptor.ts`); páginas públicas continuam anônimas mesmo com editor logado (sem rascunhos no site nem divergência com o HTML pré-renderizado). Rotas que exigem login são `RenderMode.Client` em `app.routes.server.ts`, ficam fora do sitemap, levam `noindex` e estão no `Disallow` do `robots.txt`. As chamadas do painel ficam em `core/services/admin/admin-api-service.ts`. `roleGuard` sem `data.roles` só exige login: é o caso de `/account` (perfil com idioma e tema; nome, e-mail e senha ficam no Keycloak, via `AuthService.manageAccount()`).

14. **Relatos de erro:** `<app-report-error>` (`shared/components/general/report-error/`) no fim de cada artigo e na página `/contact` (`mode="inline"`). Envia para `POST /api/v1/reports` (privado; só editores leem no painel). Sem `targetSlug`, usa o último trecho da URL. O e-mail de contato fica só em `environment.contactEmail`. Páginas novas com conteúdo factual (ficha de espécie, bioma, equipamento) devem incluir o componente com o `targetType` certo.

15. **Idiomas (i18n):** o idioma vem da **URL**: pt-BR na raiz (`/about`) e inglês sob `/en` (`/en/about`). As páginas ficam em `pageRoutes` (`app.routes.ts`), montadas nos dois lugares e pré-renderizadas nos dois idiomas (`app.routes.server.ts`, `withPrefix`). Idiomas ativos só em `core/i18n/locales.ts` (`SUPPORTED_LOCALES`); todos os JSON vão no bundle (`translate-loader.ts`). `LanguageService` aplica o idioma da URL (também no SSR) e o `<html lang>`; `switchTo` navega para a página equivalente e `bf-lang` só leva quem entra pela home ao idioma salvo. **Links internos sempre com o pipe `localize`** (`[routerLink]="'/x' | localize"`). Leituras da blog-api levam `?lang` (`langInterceptor`); o `SeoService` gera canonical, `og:locale` e hreflang. Datas com o pipe `localDate`, nunca `date` com locale fixo. **Artigos e textos legais têm as duas versões no template** (`@if (language.current() === 'en') {…} @else {…}` num contêiner com `[attr.lang]="language.current()"`); o cabeçalho do artigo recebe `[contentLang]="currentPost()?.locale"`. O painel `/admin` também é traduzido. Sitemap: `npm run sitemap` (`sitemap.spec.ts` confere). Para adicionar idioma, skill `bluefox-add-language`. Em testes com `TestBed` puro, use `provideTestTranslations()` (o Spectator já recebe pelo `setup-jest.ts`).

16. **Artigos de bioma e dados do catálogo:** artigo de bioma inclui `<app-biome-data slug="<slug-do-bioma>" />` (`shared/components/post/biome-data/`) dentro de uma seção com `h2`: o componente lê os parâmetros e as espécies do catálogo e **só aparece se o bioma estiver publicado** (`PUBLISHED`; os do seed nascem `REVIEWED`, então publique pelo painel `/admin/catalog` depois da revisão). O texto do artigo descreve o ambiente em palavras e **não repete os números**: eles ficam só no catálogo. Os slugs dos biomas vêm do seed do backend (`amazonia`, `sudeste-asiatico`, `lagos-africanos`).
17. **Catálogo de peixes (`/fish`, `/fish/:slug`):** `features/pages/fish/` (listagem com filtros que viram a query da API + ficha com tabela, `schema.org/Taxon`, fontes, data de revisão e `app-report-error` com `targetType="SPECIES"`). Rotas em `RenderMode.Server` (não prerender): os dados mudam quando um editor publica uma ficha, sem novo build. Só espécies `PUBLISHED` aparecem; o texto vem do catálogo, nunca duplicado nos artigos. Link do bioma da ficha usa o mapa `BIOME_ARTICLES` em `fish-detail.ts`: **bioma novo no seed = linha nova nesse mapa**. Fichas ainda sem `imageUrl` (sem foto com direito de uso). **Sitemap das fichas:** `npm run sitemap` busca na API as espécies `PUBLISHED` (`SITEMAP_API` troca a API; `--no-species` pula; sem resposta da API o script falha). Rode depois de publicar fichas, com o backend já em produção.

## 🧠 Lógica de Negócio Técnica (Contexto para Sugestões)
Ao sugerir cálculos ou simuladores, considere:
- **Cálculo de Vidro:** Considere o "Belly Effect" (deflexão) e fatores de segurança para pressão hidrostática.
- **Proporção Áurea:** Usada para design de hardscape (aquascaping).
- **Ciclagem:** Entender o ciclo do nitrogênio (Amônia -> Nitrito -> Nitrato).

## 🚀 Comandos Úteis
- Build: `npm run build:prod`
- Testes: `npm run test`
- Lint: `npm run lint`

## 🔄 CI/CD & Deploy na VPS
- **Workflow:** `.github/workflows/quality-gate.yml`
- **Quality Gate:** Roda em push/PR nas branches `develop` e `main` (Lint, Audit, Testes e Build de produção).
- **Deploy Automático:** Ao aprovar e mergear o PR para `main` (push na `main`), se o Quality Gate passar com sucesso, conecta via SSH na VPS e atualiza o container de produção via Docker Compose.
