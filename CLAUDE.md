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
2.  **Performance de Imagem:** Utilizar prioritariamente o formato `.webp` disponível em `assets/images`, com até **150 KB** e 1080 px de largura (script `scripts/qa/compress-images.mjs`). Imagem nova em `aquariums/`, `equipment/` ou `fish/`: rode `node scripts/image-variants.mjs` (gera a versão de 720 px; um teste falha se faltar). Imagem vinda de dados usa `[srcset]="url | imageSrcset"` + `sizes` antes do `[src]`; a principal da primeira tela é `<img>` com `fetchpriority="high"`, nunca `background-image`; nos artigos, sempre `width` e `height`. Resultados e pendências: `OTIMIZACAO-FRONTEND.md`.
3.  **Traduções:** Nunca "hardcodar" texto de interface no HTML: use `{{ 'SECAO.CHAVE' | translate }}` (atributos: `[attr.aria-label]="'X' | translate"`; texto com `<strong>`: `[innerHTML]`; nunca ponha entrada do usuário em `innerHTML`). Chave nova vai em **todos** os `src/assets/i18n/*.json` (o `i18n-keys.spec.ts` falha se faltar).
4.  **Tipagem:** Proibido o uso de `any`. Definir interfaces em `shared/model/types/`.
5.  **Domínio:** o site é `https://bluefoxaquarismo.space`. Use sempre esse domínio nas URLs de SEO (canonical, `og:url`, sitemap).
6.  **Publicar um artigo (fluxo de aprovação):** o texto do artigo vive no componente, então vai no deploy junto com o código; quem decide quando ele aparece é o backend. (1) Crie o componente e escreva o texto no `<article class="content">`, em pt-BR e em inglês (regra 15); (2) registre a rota em `publishedRoutes` de `features/pages/articles/articles.routing.ts` e, se o artigo precisa de aprovação, acrescente o slug em `APPROVAL_ARTICLES` (o `publishedPostGuard` só abre a rota quando o post está publicado: rascunho = "não encontrado" com status 404 para o público); (3) crie o post no seed do backend com `published: false`; (4) nada a fazer no sitemap: `/sitemap.xml` é dinâmico (regra 19). **Aprovar:** o editor abre **/admin/posts**, clica em "Ver no site" (prévia em `/admin/preview/articles/<slug>`, só editores) e em "Aprovar e publicar" (também na faixa da própria prévia). Não precisa de novo deploy: artigos publicados depois do build são renderizados no servidor a cada pedido (`articles/:slug` com `getPrerenderParams` + `fallback: Server` em `app.routes.server.ts`); no próximo build já saem pré-renderizados (o build lê a lista de publicados da API). Rascunhos não entram no sitemap nem na lista `/articles`.

7.  **Change detection (Angular 22 = `OnPush` por padrão):** estado que muda depois de uma resposta HTTP ou de outro callback assíncrono deve ser um **signal** (`signal()` + `.set()`), e o template o lê com `()`. Atribuir um campo comum dentro de `subscribe` não redesenha o componente: no SSR o HTML sai vazio e no navegador só aparece depois de outro evento.
8.  **Pré-renderização e rate limit:** o build faz várias requisições à blog-api, que tem rate limit no nginx (10 req/s por IP). O Dockerfile usa `NG_BUILD_MAX_WORKERS=1` para não estourar o limite; sem isso, alguns artigos saem sem cabeçalho. Para buildar localmente com o mesmo comportamento: `NG_BUILD_MAX_WORKERS=1 npm run build:prod`.

9.  **Estilo dos artigos:** todos os artigos usam o padrão Blue Fox (`articles/articles-style-bluefox.scss` + classe `bf-article`; skill `bluefox-new-article`), carregado como estilo **global** pelo `angular.json` (não vai no `styleUrls` do artigo) e escopado por `.bf-article`. Ele acompanha o tema e o alto contraste. No `.scss` próprio de um artigo (encapsulado), regras por tema usam `:host-context(html[data-theme='light'])`, porque `html[...] .x` não casa.

10. **Tema claro/escuro:** os blocos de tokens do `styles.scss` usam `html:is([data-theme='dark'])` de propósito (senão saem do CSS crítico e a página pisca clara). Fontes ficam no `index.html`, servidas de `assets/fonts`. `<html data-theme="light|dark">`, resolvido pelo script inline do `index.html` (sem piscar) e pelo `ThemeService` (`core/services/theme/`, preferência em `localStorage` `bf-theme`; ausente = seguir o sistema). Fundo, texto e borda **só com os tokens** do `styles.scss` (`--bg-page`, `--surface*`, `--text*`, `--accent`, `--link`, `--border`, `rgba(var(--tint-rgb|--accent-rgb|--surface-rgb), a)`, `--sea-*`). Ficam fixos de propósito: fundos de destaque (`#4fc3f7`, gradientes da marca), o texto sobre eles e tudo que fica sobre imagem (capa dos artigos, carrossel, destaque da home).

11. **Rotas e 404 no SSR:** `app.routes.server.ts` lista as rotas pré-renderizadas e termina com `**` em `RenderMode.Server` + `status: 404` (a `NotFound`). Ao criar uma rota de topo nova, inclua-a lá; senão ela responde 404 no SSR.

12. **Acessibilidade (WCAG AA):** barra flutuante `A11yToolbar` + `AccessibilityService` (skill `bluefox-accessibility`): `bf-font-scale` (A-/A+ escala o `font-size` do `<html>`, então **use `rem`**, não px), `bf-contrast` (`<html data-contrast="high">`, tokens redefinidos no `styles.scss`) e tema. Código novo: contraste ≥ 4,5:1 nos 4 modos (claro, escuro e alto contraste de cada), rótulo em todo campo e botão de ícone, sem `outline: none` sem substituto, alvos ≥ 24px, títulos sem pular nível e um só `h1` por página, animações respeitando `prefers-reduced-motion`. Confira com axe e Lighthouse (meta: 100).

13. **Painel `/admin` e autenticação:** o app só consulta o SSO ao abrir (`check-sso`, que redireciona) se houver `bf-auth-hint` no `localStorage`, gravado ao logar e apagado ao sair ou quando a sessão acaba; visitante anônimo não é redirecionado, nem baixa o `keycloak-js`, e o site abre mesmo com o Keycloak fora do ar. Em dev, Keycloak na 8081 e blog-api na 8082. Papéis só pelas constantes de `core/auth/roles.constants.ts` (`KeycloakRole`, `CONTENT_MANAGER_ROLES`) e `roleGuard` com `data.roles`. O token do Keycloak **só** vai nas requisições marcadas com `withAuth()` (`core/interceptors/auth.interceptor.ts`); páginas públicas continuam anônimas mesmo com editor logado (sem rascunhos no site nem divergência com o HTML pré-renderizado). Rotas que exigem login são `RenderMode.Client` em `app.routes.server.ts`, ficam fora do sitemap, levam `noindex` e estão no `Disallow` do `robots.txt`. As chamadas do painel ficam em `core/services/admin/admin-api-service.ts`. `roleGuard` sem `data.roles` só exige login: é o caso de `/account` (perfil com idioma e tema; nome, e-mail e senha ficam no Keycloak, via `AuthService.manageAccount()`).

14. **Relatos de erro:** `<app-report-error>` (`shared/components/general/report-error/`) no fim de cada artigo e na página `/contact` (`mode="inline"`). Envia para `POST /api/v1/reports` (privado; só editores leem no painel). Sem `targetSlug`, usa o último trecho da URL. O e-mail de contato fica só em `environment.contactEmail`. Páginas novas com conteúdo factual (ficha de espécie, bioma, equipamento) devem incluir o componente com o `targetType` certo.

15. **Idiomas (i18n):** o idioma vem da **URL**: pt-BR na raiz (`/about`) e inglês sob `/en` (`/en/about`). As páginas ficam em `pageRoutes` (`app.routes.ts`), montadas nos dois lugares e pré-renderizadas nos dois idiomas (`app.routes.server.ts`, `withPrefix`). Idiomas ativos só em `core/i18n/locales.ts` (`SUPPORTED_LOCALES`); todos os JSON vão no bundle (`translate-loader.ts`). `LanguageService` aplica o idioma da URL (também no SSR) e o `<html lang>`; `switchTo` navega para a página equivalente e `bf-lang` só leva quem entra pela home ao idioma salvo. **Links internos sempre com o pipe `localize`** (`[routerLink]="'/x' | localize"`). Leituras da blog-api levam `?lang` (`langInterceptor`); o `SeoService` gera canonical, `og:locale` e hreflang. Datas com o pipe `localDate`, nunca `date` com locale fixo. **Artigos e textos legais têm as duas versões no template** (`@if (language.current() === 'en') {…} @else {…}` num contêiner com `[attr.lang]="language.current()"`); o cabeçalho do artigo recebe `[contentLang]="currentPost()?.locale"`. O painel `/admin` também é traduzido. Sitemap dinâmico (regra 19). Para adicionar idioma, skill `bluefox-add-language`. Em testes com `TestBed` puro, use `provideTestTranslations()` (o Spectator já recebe pelo `setup-jest.ts`).

16. **Artigos de bioma e dados do catálogo:** artigo de bioma inclui `<app-biome-data slug="<slug-do-bioma>" />` (`shared/components/post/biome-data/`) dentro de uma seção com `h2`: o componente lê os parâmetros e as espécies do catálogo e **só aparece se o bioma estiver publicado** (`PUBLISHED`; os do seed nascem `REVIEWED`, então publique pelo painel `/admin/catalog` depois da revisão). O texto do artigo descreve o ambiente em palavras e **não repete os números**: eles ficam só no catálogo. Os slugs dos biomas vêm do seed do backend (`amazonia`, `sudeste-asiatico`, `lagos-africanos`).
17. **Catálogo de peixes (`/fish`, `/fish/:slug`):** `features/pages/fish/` (listagem com filtros que viram a query da API + ficha com tabela, `schema.org/Taxon`, fontes, data de revisão e `app-report-error` com `targetType="SPECIES"`). Rotas em `RenderMode.Server` (não prerender): os dados mudam quando um editor publica uma ficha, sem novo build. Só espécies `PUBLISHED` aparecem; o texto vem do catálogo, nunca duplicado nos artigos. Link do bioma da ficha usa o mapa `BIOME_ARTICLES` em `fish-detail.ts`: **bioma novo no seed = linha nova nesse mapa**. Imagens das fichas em `assets/images/fish/<slug>.webp` (geradas, por isso a legenda "Imagem ilustrativa").

18. **Prévia de editor e "colocar no ar":** `/admin/preview/articles/<slug>` e `/admin/preview/fish/...` (`features/admin/preview/`) abrem a página real do site, mesmo em rascunho, com a faixa de aprovação. Só editores (roleGuard), só no navegador, `noindex`. Enquanto a prévia está aberta, `PreviewContext.active` faz `PostService` e `CatalogService` enviarem o token e não contarem visualização; links para `/articles` e `/fish` ficam dentro da prévia. **Funcionalidades** (hoje só `catalog`) têm um interruptor em **/admin/features** (`FeatureService`, backend `v1/features`): desligado, a rota some do site (`featureGuard` leva a "não encontrado") e o link do menu não aparece; a prévia continua funcionando. Funcionalidade nova = chave em `FEATURE_KEYS` (backend) e em `FeatureKey`/`FEATURES` (front), `canActivate: [featureGuard('chave')]` na rota e `@if (features.isOn('chave'))` no link. Sem escolha salva no painel, `catalog` vem ligado e `builder` desligado (`DEFAULT_FLAGS` no backend). Sem resposta da API, tudo conta como desligado. A página "não encontrado" responde 404 no servidor (`RESPONSE_INIT`).

19. **Sitemap dinâmico e lista de artigos:** `/sitemap.xml` não é um arquivo: o `server.ts` o monta a cada 10 min (cache em memória) a partir da blog-api (`core/seo/sitemap-source.ts` + `sitemap-builder.ts`): páginas fixas (`STATIC_PAGES`), artigos **publicados** que têm rota pública (`publicArticleSlugs()`, derivado das próprias rotas) e, com o catálogo ligado, `/fish` e as fichas publicadas; cada página nos dois idiomas, com hreflang e `lastmod`. Aprovar um artigo ou ligar uma funcionalidade o inclui sozinho, sem script nem commit. Se a API cair, serve a última versão; sem nenhuma, responde 503. Página fixa nova = linha em `STATIC_PAGES`. A página **`/articles`** (`articles-index/`, renderizada no servidor) lista os artigos aprovados por categoria. Não existe mais `public/sitemap.xml` nem `npm run sitemap`.

20. **Ferramenta "Monte seu aquário" (`/builder`):** `features/pages/builder/` (assistente de 6 passos: começar por bioma ou peixe → peixes → configuração → aquário → equipamentos → revisão com PDF). Escopo: água doce, baixa tecnologia, hobby (as demais opções aparecem desabilitadas, "em breve"). **Toda a regra vem da API** (`BuilderService` → `POST v1/aquarismo/assembly/review` e `/pdf`, ver o CLAUDE.md do backend): o front só coleta as escolhas (`BuilderStore`, Signals, progresso em `localStorage` `bf-builder`, validado ao restaurar) e mostra a revisão ao vivo. Acessibilidade: cada passo é `fieldset`+`legend` com controles nativos, o foco vai para o `h2` ao mudar de passo e uma região `aria-live` anuncia "Passo X de Y"; o botão "Próximo" não é desabilitado (mostra o motivo ao clicar); alertas têm o nível em texto. Fica atrás do interruptor **`builder`** (`canMatch: [featureGuard('builder')]`, link do menu e sitemap só com ele ligado; prévia em `/admin/preview/builder`). **Antes de ligar:** publique em `/admin/catalog` as espécies, os biomas e os equipamentos (a revisão só usa o que está publicado). O PDF vem do Gotenberg no backend (limite de 10 por IP a cada 10 min; 429 e 503 têm mensagem própria na tela). **Métricas** (painel `/admin`, seção "Monte seu aquário"): o assistente envia `STARTED` (ao escolher por onde começar) e `COMPLETED` (ao chegar à revisão), uma vez por projeto (flags persistidas no `bf-builder`), nunca na prévia de editor e sem dados pessoais; o PDF é contado pelo servidor.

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
