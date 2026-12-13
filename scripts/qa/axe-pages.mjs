// axe-core (WCAG 2.2 A/AA) em todas as páginas e nos 4 modos de cor. Precisa do site em localhost:4000 e da API em localhost:8082.
// Uso: node scripts/qa/axe-pages.mjs <pasta-de-saida>   (grava axe-pages.json)
// Pacotes (não são dependências do projeto): npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = process.argv[2];
const BASE = 'http://localhost:4000';
const posts = await (await fetch('http://localhost:8082/api/v1/posts', { headers: { 'X-Blog-ID': '77e2c400-28ab-4add-b219-112233445566' } })).json();
const slugs = posts.map((p) => p.slug);
const pages = [
  '/', '/articles', '/fish', '/fish/betta-splendens', '/fish/paracheirodon-innesi', '/fish/pterophyllum-scalare', '/builder', '/about', '/contact', '/terms-of-use', '/privacy-policy', '/search',
  '/en', '/en/articles', '/en/fish', '/en/fish/danio-rerio', '/en/builder',
  ...slugs.map((s) => `/articles/${s}`),
  ...['fish-families-guide', 'aquarium-heater-guide', 'aquarium-shopping-list-by-size', 'cichlids-aquarium-guide', 'aquarium-biomes-guide', 'how-to-choose-compatible-fish'].map((s) => `/en/articles/${s}`),
];
const modes = [
  { name: 'claro', theme: 'light', contrast: '' },
  { name: 'escuro', theme: 'dark', contrast: '' },
  { name: 'claro+contraste', theme: 'light', contrast: 'high' },
  { name: 'escuro+contraste', theme: 'dark', contrast: 'high' },
];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });

async function open(mode, viewport = { width: 1100, height: 900 }, scale = '') {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (u.startsWith('http://localhost:8080/')) {
      if (u.includes('/protocol/openid-connect/auth')) {
        const q = new URL(u).searchParams;
        return req.respond({ status: 302, headers: { Location: `${q.get('redirect_uri')}#error=login_required&state=${q.get('state')}` } });
      }
      return req.respond({ status: 404, body: '' });
    }
    req.continue();
  });
  await page.evaluateOnNewDocument((m, sc) => {
    localStorage.setItem('bf-theme', m.theme);
    if (m.contrast) localStorage.setItem('bf-contrast', m.contrast); else localStorage.removeItem('bf-contrast');
    localStorage.setItem('bf-cookie-consent', 'accepted');
    if (sc) localStorage.setItem('bf-font-scale', sc);
  }, mode, scale);
  return page;
}
const results = [];
const queue = [];
for (const m of modes) for (const p of pages) queue.push({ m, p });
let done = 0;
async function worker() {
  while (queue.length) {
    const { m, p } = queue.shift();
    const page = await open(m);
    try {
      await page.goto(BASE + p, { waitUntil: 'networkidle0', timeout: 45000 });
      await new Promise((r) => setTimeout(r, 500));
      await page.evaluate(axeSource);
      const r = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] }));
      const notFound = await page.evaluate(() => !!document.querySelector('app-not-found'));
      results.push({ mode: m.name, page: p, notFound, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length, sample: v.nodes[0]?.target?.join(' '), html: (v.nodes[0]?.html || '').slice(0, 140), help: v.help })) });
    } catch (e) {
      results.push({ mode: m.name, page: p, error: String(e.message).slice(0, 120) });
    }
    await page.close();
    if (++done % 20 === 0) console.log(`${done}/${pages.length * modes.length}`);
  }
}
await Promise.all([worker(), worker(), worker()]);
writeFileSync(`${OUT}/axe-pages.json`, JSON.stringify({ pages: pages.length, modes: modes.length, results }, null, 1));
await browser.close();
console.log('feito', results.length);
