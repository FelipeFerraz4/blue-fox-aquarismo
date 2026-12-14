// Lighthouse (acessibilidade, SEO, boas práticas, desempenho) nas páginas principais, pelo puppeteer, simulando o SSO.
// Uso: node scripts/qa/lighthouse.mjs <pasta-de-saida>   (site em localhost:4000; grava lh.json)
// Pacotes (não são dependências do projeto): npm i --no-save puppeteer-core axe-core lighthouse pngjs sharp
import puppeteer from 'puppeteer-core';
import lighthouse from 'lighthouse';
import { writeFileSync } from 'node:fs';
const OUT = process.argv[2];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const targets = [
  ['/', 'mobile'], ['/articles', 'mobile'], ['/articles/aquarium-heater-guide', 'mobile'], ['/articles/aquarium-heater-guide', 'desktop'],
  ['/fish', 'mobile'], ['/fish/betta-splendens', 'mobile'], ['/builder', 'mobile'], ['/builder', 'desktop'], ['/en/builder', 'mobile'],
];
const out = [];
for (const [path, form] of targets) {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', (req) => { const u = req.url(); if ((u.startsWith('http://localhost:8081/') || u.startsWith('https://sso.bluefoxglobalgroup.com/'))) { if (u.includes('/protocol/openid-connect/auth')) { const q = new URL(u).searchParams; return req.respond({ status: 302, headers: { Location: `${q.get('redirect_uri')}#error=login_required&state=${q.get('state')}` } }); } return req.respond({ status: 404, body: '' }); } req.continue(); });
  await page.evaluateOnNewDocument(() => localStorage.setItem('bf-cookie-consent', 'accepted'));
  try {
    const flags = { output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'], formFactor: form, screenEmulation: form === 'mobile' ? { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false } : { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false } };
    const r = await lighthouse('http://localhost:4000' + path, flags, form === 'desktop' ? { extends: 'lighthouse:default', settings: { formFactor: 'desktop', throttlingMethod: 'simulate', throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 }, screenEmulation: flags.screenEmulation } } : undefined, page);
    const l = r.lhr; const c = l.categories; const a = l.audits;
    out.push({ path, form, perf: Math.round(c.performance.score * 100), a11y: Math.round(c.accessibility.score * 100), bp: Math.round(c['best-practices'].score * 100), seo: Math.round(c.seo.score * 100),
      lcp: a['largest-contentful-paint'].displayValue, cls: a['cumulative-layout-shift'].displayValue, tbt: a['total-blocking-time'].displayValue,
      falhas: Object.values(a).filter((x) => x.score !== null && x.score < 1 && x.scoreDisplayMode !== 'informative' && x.scoreDisplayMode !== 'notApplicable' && x.scoreDisplayMode !== 'manual').map((x) => `${x.id}(${Math.round(x.score * 100)})`) });
  } catch (e) { out.push({ path, form, erro: String(e.message).slice(0, 160) }); }
  await page.close();
  console.log('ok', path, form);
}
writeFileSync(OUT + '/lh.json', JSON.stringify(out, null, 1));
await browser.close();
