# ===== BUILD =====
FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm install -g npm@11
RUN npm ci
RUN npm install -g @angular/cli@22

ARG CONFIGURATION=production

COPY . .

# A pré-renderização busca cada artigo na blog-api. Com vários workers em paralelo as requisições
# estouram o rate limit do nginx da API (10 req/s por IP), recebem 503 e o artigo sai sem cabeçalho.
ENV NG_BUILD_MAX_WORKERS=1
# Os 250 ms padrão por tentativa de conexão não bastam quando o IPv6 não responde (mesmo ajuste do CI).
ENV NODE_OPTIONS=--network-family-autoselection-attempt-timeout=2000

# Lista os artigos publicados na API: define quais dos que dependem de aprovação saem pré-renderizados
RUN node scripts/published-articles.mjs
RUN ng build --configuration=${CONFIGURATION}
# Falha o build (e o deploy, mantendo o site anterior no ar) se algum artigo saiu sem os dados da API
RUN node scripts/check-prerender.mjs

# ===== RUN SSR =====
FROM node:24-alpine

WORKDIR /app

COPY --from=build /app/dist ./dist
COPY package*.json ./

RUN npm install -g npm@11
RUN npm ci --omit=dev

# O SSR também chama a blog-api a cada pedido.
ENV NODE_OPTIONS=--network-family-autoselection-attempt-timeout=2000

EXPOSE 4000

CMD ["node", "dist/aquarismo-app/server/server.mjs"]
