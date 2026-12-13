// Rolagem horizontal e alvos de toque em 390 px, com fonte em 100% e 150%.
// Uso: node scripts/qa/mobile.mjs <pasta-de-saida>   (grava mobile.json)
// Pacotes (não são dependências do projeto): npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const OUT = process.argv[2];
const pages = ['/', '/articles', '/fish', '/fish/betta-splendens', '/builder', '/articles/aquarium-shopping-list-by-size', '/articles/livebearers-aquarium-guide', '/articles/cichlids-aquarium-guide', '/articles/aquarium-biomes-guide', '/articles/aquarium-stand-location-guide', '/en/builder', '/en/articles/aquarium-heater-guide', '/contact'];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const out = [];
for (const scale of ['', '1.5']) for (const p of pages) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.setRequestInterception(true);
  page.on('request', (req) => { const u = req.url(); if (u.startsWith('http://localhost:8080/')) { if (u.includes('/protocol/openid-connect/auth')) { const q = new URL(u).searchParams; return req.respond({ status: 302, headers: { Location: `${q.get('redirect_uri')}#error=login_required&state=${q.get('state')}` } }); } return req.respond({ status: 404, body: '' }); } req.continue(); });
  await page.evaluateOnNewDocument((sc) => { localStorage.setItem('bf-cookie-consent', 'accepted'); if (sc) localStorage.setItem('bf-font-scale', sc); }, scale);
  await page.goto('http://localhost:4000' + p, { waitUntil: 'networkidle0', timeout: 45000 });
  await new Promise((r) => setTimeout(r, 600));
  const m = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth; const sw = document.documentElement.scrollWidth;
    let culprit = null;
    if (sw > vw + 1) for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.right > vw + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed') { culprit = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + ' (' + Math.round(r.right) + 'px)'; break; } }
    const small = [...document.querySelectorAll('a,button,input,select,summary,[role=button]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24) && getComputedStyle(e).display !== 'inline'; }).length;
    return { vw, sw, overflow: sw > vw + 1, culprit, alvosPequenos: small };
  });
  out.push({ page: p, fonte: scale || '100%', ...m });
  if (p === '/builder' || p === '/articles/aquarium-shopping-list-by-size') await page.screenshot({ path: `${OUT}/m-${p.replace(/\//g, '_')}-${scale || '1'}.png`, fullPage: false });
  await page.close();
}
writeFileSync(`${OUT}/mobile.json`, JSON.stringify(out, null, 1));
await browser.close(); console.log('feito', out.length);
