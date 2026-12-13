// Imagens quebradas e pesadas (> 150 KB) em todas as páginas.
// Uso: node scripts/qa/images-check.mjs
// Pacotes (não são dependências do projeto): npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
import puppeteer from 'puppeteer-core';
const posts = await (await fetch('http://localhost:8082/api/v1/posts', { headers: { 'X-Blog-ID': '77e2c400-28ab-4add-b219-112233445566' } })).json();
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const pages = ['/', '/articles', '/fish', '/fish/betta-splendens', '/builder', ...posts.map((p) => `/articles/${p.slug}`), ...posts.slice(0, 40).map((p) => `/en/articles/${p.slug}`)];
const srcs = new Map(); const stillBroken = [];
for (const p of pages) {
  const page = await browser.newPage(); await page.setViewport({ width: 1100, height: 900 });
  await page.setRequestInterception(true);
  page.on('request', (req) => { const u = req.url(); if (u.startsWith('http://localhost:8080/') || u.startsWith('https://sso.bluefoxglobalgroup.com/')) { if (u.includes('/protocol/openid-connect/auth')) { const q = new URL(u).searchParams; return req.respond({ status: 302, headers: { Location: `${q.get('redirect_uri')}#error=login_required&state=${q.get('state')}` } }); } return req.respond({ status: 404, body: '' }); } req.continue(); });
  await page.evaluateOnNewDocument(() => localStorage.setItem('bf-cookie-consent', 'accepted'));
  await page.goto('http://localhost:4000' + p, { waitUntil: 'networkidle0' });
  // força o carregamento das imagens lazy e espera decodificar
  const res = await page.evaluate(async () => { const out = []; for (const i of document.images) { i.loading = 'eager'; i.scrollIntoView(); try { await i.decode(); } catch { /* falha real abaixo */ } out.push({ src: i.getAttribute('src') || i.src, ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, h: i.naturalHeight }); } return out; });
  for (const r of res) { srcs.set(r.src, r); if (!r.ok) stillBroken.push(p + ' -> ' + r.src); }
  await page.close();
}
console.log('páginas:', pages.length, '| arquivos de imagem distintos:', srcs.size, '| ainda quebradas após forçar o carregamento:', stillBroken.length);
stillBroken.slice(0, 10).forEach((b) => console.log('  ', b));
// status HTTP de cada arquivo local e peso
let heavy = []; let notOk = [];
for (const [src] of srcs) { if (!src.startsWith('assets/') && !src.startsWith('/assets/') && !src.startsWith('http://localhost:4000/assets')) continue; const url = src.startsWith('http') ? src : 'http://localhost:4000/' + src.replace(/^\//, ''); const r = await fetch(url); const len = (await r.arrayBuffer()).byteLength; if (!r.ok) notOk.push(url + ' ' + r.status); if (len > 150000) heavy.push([Math.round(len / 1024), src]); }
console.log('imagens locais com HTTP diferente de 200:', notOk.length, notOk.slice(0, 5));
heavy.sort((a, b) => b[0] - a[0]); console.log('imagens acima de 150 KB:', heavy.length, '(maiores:', heavy.slice(0, 6).map((h) => `${h[1].split('/').pop()} ${h[0]}KB`).join(', ') + ')');
await browser.close();
