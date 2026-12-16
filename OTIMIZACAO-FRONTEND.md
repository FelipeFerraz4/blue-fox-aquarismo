# Otimização do front-end: notas para a fase de desempenho

Anotado em 13/12/2026, ao fim da revisão de qualidade das fases 7 a 9 do plano do Aquarismo (`plano-aquarismo/12-revisao-qualidade.md`). A ideia é dedicar **uma fase só** a deixar o front mais leve e rápido. Este arquivo guarda o que foi medido, o que já foi feito, o que falta e como medir de novo para comparar.

**Importante:** as medições são de laboratório (localhost, Chrome headless, rede e CPU simuladas pelo Lighthouse) e incluem o redirecionamento ao SSO descrito no item 1. Servem para comparar **antes e depois** com o mesmo método, não como a nota que o visitante real vê. Medir em produção (com proxy, compressão e CDN) é o primeiro passo da fase.

## Resultado da fase (14/12/2026)

Build de produção, Lighthouse no celular simulado, mediana de 3 execuções, com gzip na frente do Node (como o nginx de produção faz). "Antes" já inclui a correção do SSO (commit `171a2ff`).

| Página (celular) | Desempenho | LCP | CLS | Baixado |
| :--- | :-: | :-: | :-: | :-: |
| `/` | 87 → **97-99** | 3,6 → **2,0 s** | 0 → 0 | 913 → **476-508 KB** |
| `/articles` | 92 → **92** | 3,0 → 3,0 s | 0,083 → **0** | 338 → **290 KB** |
| `/articles/aquarium-heater-guide` | 98 → **98** | 2,1 → **1,6 s** | 0,025 → **0** | 514 → **380 KB** |
| `/articles/tetra-fish-guide` | 91 → **97** | 2,2 → **1,9 s** | 0,024 → **0** | 505 → **406 KB** |
| `/fish` | 96 → **98** | 0,8 → 0,8 s | 0 → 0 | 351 → **303 KB** |
| `/fish/danio-rerio` | 98 → **99** | 1,7 → **1,4 s** | 0,006 → **0** | 401 → **352 KB** |
| `/builder` | 99 → **100** | 0,8 → 0,8 s | 0 → 0 | 360 → **338 KB** |

A nota varia uns 3 pontos entre execuções; LCP e KB são mais estáveis. As notas 48 a 65 da linha de base abaixo vinham sobretudo do redirecionamento ao SSO e da falta de gzip na medição local. Acessibilidade, boas práticas e SEO seguem em 100.

**Feito:**
- SSO só para quem já entrou (item 1) e `keycloak-js` (33 kB) baixado só no login ou por quem já entrou.
- Capa do artigo e slides da home como `<img>` com `fetchpriority` (antes, `background-image`); slides 2 e 3 só 3 s depois.
- Versão de 720 px das imagens + `srcset` (`scripts/image-variants.mjs`, pipe `imageSrcset`); `width`/`height` nos artigos.
- Inter e Outfit no próprio site, com fonte reserva de mesmas medidas; saíram o Google Fonts e a Material Icons (sem uso).
- Cores do tema escuro e do alto contraste no CSS crítico: a página não pisca mais clara ao abrir.
- Logo e favicon menores; removidos 19 MB de `assets/pages/home` (sem uso; continuam no histórico do Git).

**Avaliado e não feito:**
- **Bundle abaixo de 500 kB:** está em 559 kB (158 kB comprimidos). Angular, router, rxjs, zone.js e ngx-translate somam cerca de 490 kB, então a meta não é realista. O aviso do orçamento subiu para 575 kB, para voltar a indicar regressão.
- **Um idioma por vez** (cerca de 35 kB, 10 kB comprimidos): exigiria carregar traduções antes de cada navegação. Reavaliar ao chegar o 3º idioma.

**Falta:** medir em produção depois do deploy; cache curto para as páginas renderizadas no servidor (item 4), se o tempo de resposta real justificar; Lighthouse no CI (item 5).

## Linha de base (13/12/2026)

Build de produção, Lighthouse, celular com rede lenta simulada, exceto onde indicado.

| Página | Desempenho | LCP | TBT | CLS | Acessib. | Boas prát. | SEO |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| `/` (celular) | **48** | 11,7 s | 1.050 ms | 0,001 | 100 | 100 | 100 |
| `/articles` (celular) | **57** | 10,8 s | 520 ms | 0,001 | 100 | 100 | 100 |
| `/articles/aquarium-heater-guide` (celular) | **65** | 13,3 s | 230 ms | 0,027 | 100 | 100 | 100 |
| mesma página (desktop) | 83 | 2,9 s | 10 ms | 0,004 | 100 | 100 | 100 |
| `/fish` (celular) | 84 | 3,2 s | 170 ms | 0 | 100 | 100 | 100 |
| `/fish/betta-splendens` (celular) | 87 | 2,9 s | 220 ms | 0,027 | 100 | 100 | 100 |
| `/builder` (celular) | 84 | 2,9 s | 300 ms | 0,001 | 100 | 100 | 100 |
| `/builder` (desktop) | 99 | 0,8 s | 0 ms | 0,01 | 100 | 100 | 100 |
| `/en/builder` (celular) | 88 | 3,0 s | 140 ms | 0 | 100 | 100 | 100 |

Bundle inicial (build de produção): **584 kB** (164 kB comprimidos). Orçamento do projeto: aviso em 500 kB, erro em 1 MB. Já estava em 561 kB antes da fase 7; as fases 7 a 9 somaram cerca de 23 kB (6 kB comprimidos). Maior chunk lazy: assistente "Monte seu aquário", 41 kB.

Observação: as páginas de **artigo e home** são as piores (LCP de 11 a 13 s no celular simulado); catálogo e assistente ficam em 84 a 88. Boa parte dessa diferença pode ser o item 1 combinado com as imagens grandes de capa (item 2), mas **não foi separada**: isso é medição para a fase.

## Achados, por impacto provável

### 1. Redirecionamento ao SSO em toda visita (maior suspeito)
`AuthService.init` roda `keycloak.init({ onLoad: 'check-sso', checkLoginIframe: false })` sem `silentCheckSsoRedirectUri`. Isso faz **todo visitante, mesmo anônimo, ir ao Keycloak e voltar** antes de o app terminar de iniciar (a auditoria `redirects` do Lighthouse acusa). Efeitos:
- uma ida e volta extra de rede antes de qualquer conteúdo útil, e a página carrega duas vezes;
- **se o SSO cair, o site inteiro some** para quem usa navegador (visto na prática quando o Keycloak local devolveu 500). Os buscadores não são afetados, porque o servidor não executa o `check-sso`;
- o SSO está em outro domínio (`sso.bluefoxglobalgroup.com`), por isso o iframe silencioso sofreria com cookies de terceiros bloqueados.

Proposta: só rodar o `check-sso` quando existir uma "dica" de sessão no navegador (por exemplo `bf-auth-hint` em `localStorage`, gravada ao logar e removida ao sair). O botão "Login" continua levando ao SSO. **Precisa de teste com Keycloak real** e de cuidado com o retorno do login (o `redirect_uri` e o `state`). Não foi implementado porque mexe no fluxo de autenticação.

### 2. Imagens
- **Feito em 13/12/2026:** as 16 imagens acima de 150 KB foram recomprimidas (9,9 MB → 1,8 MB, **-82%**), a 100% sem diferença visível (commit `462fede`). Ficaram 2 um pouco acima: `ornamental_lake1.webp` (163 KB) e `aquarium-filter-types-comparison1.webp` (155 KB). Total da pasta de imagens: de ≈ 12,7 MB para 4,7 MB.
- **Falta:** as imagens **novas** (fichas e capas, ver `plano-aquarismo/07-imagens-pedido.md`) precisam entrar já comprimidas (≤ 150 KB, 1080 px de largura).
- **Falta:** `width` e `height` nos `<img>` (auditoria `unsized-images`, mantém o CLS baixo mesmo com imagem tardia). O CLS já está baixo (≤ 0,03).
- **Falta:** servir tamanhos diferentes por tela (`srcset`/`sizes`) em vez de 1080 px para todo mundo, e `fetchpriority="high"` na capa do artigo (é o LCP). Avaliar `NgOptimizedImage`.
- **Falta:** a capa do artigo é o elemento mais pesado acima da dobra; conferir se ela é carregada com prioridade e se o `loading="lazy"` não está atrasando-a.

### 3. JavaScript
- Bundle inicial de 584 kB: acima do orçamento de 500 kB (**antes das fases 7 a 9 já era 561 kB**). Auditar o que entra no bundle inicial: `main` 192 kB e dois chunks comuns de 219 kB e 119 kB. Candidatos a investigar: Angular Material, `keycloak-js` (carregado em toda página, mesmo para anônimos, ligado ao item 1), `ngx-translate` com **todos os JSON de idioma no bundle** (`translate-loader.ts`), `ReactiveFormsModule`, e componentes globais (barra de acessibilidade, banner de cookies, busca).
- Auditorias `unused-javascript` e `max-potential-fid` aparecem em todas as páginas.
- TBT alto na home (1.050 ms no celular simulado): trabalho de inicialização na thread principal.
- Ferramenta: `npx ng build --stats-json` e um analisador (`source-map-explorer` ou `esbuild-visualizer`) para ver o que pesa.

### 4. Servidor e entrega
- O servidor Node (`server.ts`) **não comprime** as respostas. Em produção isso depende do proxy; confirmar se há gzip ou brotli para HTML, JS e CSS. A auditoria `document-latency` (compressão, redirecionamentos, tempo de resposta do servidor) aparece em todas as páginas.
- Cache: arquivos estáticos já têm `maxAge` de 1 ano em produção; confirmar o `Cache-Control` do HTML.
- As páginas de catálogo (`/fish`), do assistente (`/builder`), de lista (`/articles`) e dos artigos ainda não aprovados são renderizadas **no servidor a cada pedido** (SSR sem cache); cada pedido faz chamadas à API. Avaliar cache curto em memória ou de borda para essas rotas.
- O build pré-renderiza os artigos já publicados e depende de acesso à API (limite de 10 req/s do nginx, ver `CLAUDE.md`, regras 6 e 8).

### 5. Outros itens de menor prioridade
- Fontes (Outfit e Inter): conferir se são auto-hospedadas, o `font-display` e o tamanho dos arquivos.
- Estilos de componente acima do orçamento de 4 kB: `navbar-search.scss` (4,44 kB) e `image-carousel.scss` (4,11 kB).
- Banner de cookies e barra de acessibilidade carregam em toda página: avaliar carregar sob demanda.
- Considerar um orçamento de desempenho no CI (Lighthouse CI) para a nota não regredir.

## Metas sugeridas para a fase

Definir com o mesmo método da linha de base, por exemplo: LCP abaixo de 4 s e desempenho acima de 80 no celular simulado para home e artigos; bundle inicial abaixo de 500 kB; nenhuma imagem acima de 150 KB; nenhum redirecionamento antes da primeira renderização para visitante anônimo.

## Ordem sugerida

1. **Medir em produção** (ou num ambiente com proxy e SSO reais) para separar o que é laboratório do que é real.
2. **Item 1** (SSO): maior ganho esperado e também o maior ganho de resiliência.
3. **Imagens** (item 2): atributos de tamanho, `srcset`, prioridade da capa; e comprimir as novas.
4. **JavaScript** (item 3): analisar o bundle e adiar o que não é necessário na primeira tela.
5. **Servidor e cache** (item 4).
6. Orçamento no CI para não regredir.

## Como medir de novo (mesmo método)

Os scripts usados estão em `scripts/qa/` (não fazem parte do build). Eles precisam de pacotes que **não** são dependências do projeto; instale só quando for usar:

```bash
npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
```

1. Faça um build (`npx ng build --configuration production`; para teste local, aponte `environment*.ts` para uma API de teste **temporariamente** e reverta depois) e suba o servidor: `ALLOWED_HOSTS=localhost,localhost:4000 PORT=4000 node dist/aquarismo-app/server/server.mjs`.
2. O app consulta o SSO ao abrir: os scripts interceptam `localhost:8081` e `sso.bluefoxglobalgroup.com` e respondem "ninguém logado", para não depender do Keycloak nem tocar a produção.
3. Scripts: `lighthouse.mjs` (notas e métricas), `axe-pages.mjs` (axe em todas as páginas e 4 modos de cor), `header-contrast.mjs` (contraste do texto sobre a capa dos artigos), `mobile.mjs` (rolagem horizontal em 390 px e fonte em 150%) e `images-check.mjs` (imagens quebradas e pesadas). Cada um explica seus argumentos no topo; vários esperam a API de teste em `localhost:8082` e o site em `localhost:4000`.
4. Compare com a tabela da linha de base acima.

Compressão de imagens (o que foi usado): `sharp`, WebP com `quality` de 76 a 88 e `effort: 6`, sem ampliar; fotos grandes reduzidas para 1080 px de largura; imagens com texto e "ampliar" mantêm a resolução. Gravar o buffer direto (usar `toFile` numa imagem já comprimida recodifica e perde qualidade à toa).
