// Contraste do texto do cabeçalho dos artigos sobre a imagem de capa (o axe não consegue medir). Mede o pior pixel.
// Uso: node scripts/qa/header-contrast.mjs <pasta-de-saida>   (grava header-contrast.json)
// Pacotes (não são dependências do projeto): npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
import puppeteer from 'puppeteer-core';
import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
const posts = await (await fetch('http://localhost:8082/api/v1/posts', { headers: { 'X-Blog-ID': '77e2c400-28ab-4add-b219-112233445566' } })).json();
const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const out = [];
for (const lang of ['', '/en']) for (const p of posts) {
  const page = await browser.newPage(); await page.setViewport({ width: 1100, height: 900 });
  await page.setRequestInterception(true);
  page.on('request', (req) => { const u = req.url(); if (u.startsWith('http://localhost:8081/')) { if (u.includes('/protocol/openid-connect/auth')) { const q = new URL(u).searchParams; return req.respond({ status: 302, headers: { Location: `${q.get('redirect_uri')}#error=login_required&state=${q.get('state')}` } }); } return req.respond({ status: 404, body: '' }); } req.continue(); });
  await page.evaluateOnNewDocument(() => localStorage.setItem('bf-cookie-consent', 'accepted'));
  await page.goto(`http://localhost:4000${lang}/articles/${p.slug}`, { waitUntil: 'networkidle0' }); await new Promise((r) => setTimeout(r, 900));
  const els = await page.evaluate(() => {
    const host = document.querySelector('app-post-header-type1'); if (!host) return [];
    const res = [];
    for (const e of host.querySelectorAll('*')) {
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
      if (!own) continue;
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(e);
      res.push({ tag: e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''), text: own.slice(0, 30), x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height, color: cs.color, fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight) });
    }
    const st = document.createElement('style'); st.id = 'hide-text'; st.textContent = 'app-post-header-type1 * { color: transparent !important; text-shadow: none !important; }'; document.head.appendChild(st);
    return res;
  });
  for (const e of els) {
    const m = e.color.match(/[\d.]+/g).map(Number); const Lt = lum(m[0], m[1], m[2]);
    const buf = await page.screenshot({ clip: { x: Math.max(0, e.x), y: Math.max(0, e.y), width: Math.ceil(e.w), height: Math.ceil(e.h) }, captureBeyondViewport: true });
    const png = PNG.sync.read(buf); const ls = [];
    for (let i = 0; i < png.data.length; i += 4) ls.push(lum(png.data[i], png.data[i + 1], png.data[i + 2]));
    ls.sort((a, b) => a - b);
    const worst = ratio(Lt, Lt > 0.5 ? ls[0] : ls[ls.length - 1]);          // pior pixel
    const p99 = ratio(Lt, Lt > 0.5 ? ls[Math.floor(ls.length * 0.01)] : ls[Math.floor(ls.length * 0.99)]); // desconsidera 1% dos pixels
    const large = e.fs >= 24 || (e.fs >= 18.66 && e.fw >= 700);
    out.push({ page: `${lang}/articles/${p.slug}`, el: e.tag, text: e.text, large, need: large ? 3 : 4.5, worst: +worst.toFixed(2), p99: +p99.toFixed(2), textColor: e.color });
  }
  await page.close();
}
writeFileSync(process.argv[2] + '/header-contrast.json', JSON.stringify(out, null, 1));
await browser.close(); console.log('feito', out.length);
