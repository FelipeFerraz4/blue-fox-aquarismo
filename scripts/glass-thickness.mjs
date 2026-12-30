/**
 * Espessura do vidro do aquário: confere a tabela do guia "Como escolher o aquário" (aquarium-selection-guide).
 * Uso: node scripts/glass-thickness.mjs
 */
// Placa retangular (Kirchhoff) de vidro, carga hidrostática, solução de Lévy em série de senos ao longo do comprimento.
// x: comprimento L (bordas laterais apoiadas), y: altura h (fundo apoiado; topo apoiado = com travas, ou livre = rimless).
const E = 70e9, NU = 0.22, RHO_G = 9810;

function solve4(A, b) {
  const n = 4, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}

// Constrói Y(y), Y', Y'' para o modo m. Carga p(y) = a + b (h - y). Retorna funções.
function mode(m, L, h, t, topFree, a, b) {
  const al = (m * Math.PI) / L, D = (E * t ** 3) / (12 * (1 - NU ** 2));
  const k = 4 / (m * Math.PI * D * al ** 4);
  const Yp = (y) => k * (a + b * (h - y)), Ypp1 = () => -k * b;
  // base: g1=e^{-ay}, g2=y e^{-ay}, g3=e^{-a(h-y)}, g4=(h-y)e^{-a(h-y)}
  const e1 = (y) => Math.exp(-al * y), e3 = (y) => Math.exp(-al * (h - y));
  const G = [
    [(y) => e1(y), (y) => -al * e1(y), (y) => al ** 2 * e1(y), (y) => -(al ** 3) * e1(y)],
    [(y) => y * e1(y), (y) => e1(y) * (1 - al * y), (y) => e1(y) * (-2 * al + al ** 2 * y), (y) => e1(y) * (3 * al ** 2 - al ** 3 * y)],
    [(y) => e3(y), (y) => al * e3(y), (y) => al ** 2 * e3(y), (y) => al ** 3 * e3(y)],
    [(y) => (h - y) * e3(y), (y) => e3(y) * (-1 + al * (h - y)), (y) => e3(y) * (-2 * al + al ** 2 * (h - y)), (y) => e3(y) * (-3 * al ** 2 + al ** 3 * (h - y))],
  ];
  // linhas: Y(0)=0, Y''(0)=0, e topo: apoiado (Y=0, Y''=0) ou livre (Y''-nu a^2 Y=0, Y'''-(2-nu)a^2 Y'=0)
  const rows = [], rhs = [];
  rows.push(G.map((g) => g[0](0))); rhs.push(-Yp(0));
  rows.push(G.map((g) => g[2](0))); rhs.push(0);
  if (!topFree) {
    rows.push(G.map((g) => g[0](h))); rhs.push(-Yp(h));
    rows.push(G.map((g) => g[2](h))); rhs.push(0);
  } else {
    rows.push(G.map((g) => g[2](h) - NU * al ** 2 * g[0](h))); rhs.push(NU * al ** 2 * Yp(h));
    rows.push(G.map((g) => g[3](h) - (2 - NU) * al ** 2 * g[1](h))); rhs.push((2 - NU) * al ** 2 * Ypp1());
  }
  const c = solve4(rows, rhs);
  const sum = (d, y) => (d === 0 ? Yp(y) : d === 1 ? Ypp1() : 0) + c.reduce((s, ci, i) => s + ci * G[i][d](y), 0);
  return { al, D, Y: (y) => sum(0, y), Y1: (y) => sum(1, y), Y2: (y) => sum(2, y) };
}

function analyze(L, h, t, topFree, load = 'water', modes = 61) {
  const a = load === 'uniform' ? 1 : 0, b = load === 'uniform' ? 0 : RHO_G;
  const ms = []; for (let m = 1; m <= modes; m += 2) ms.push(mode(m, L, h, t, topFree, a, b));
  const f = 6 / t ** 2;
  let max = 0, wmax = 0, D = ms[0].D;
  for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
    const x = (L / 2) * (i / 40), y = h * (j / 40);
    let w = 0, wxx = 0, wyy = 0, wxy = 0;
    ms.forEach((md, idx) => {
      const m = 2 * idx + 1, s = Math.sin(md.al * x), c = Math.cos(md.al * x);
      w += md.Y(y) * s; wxx += -(md.al ** 2) * md.Y(y) * s; wyy += md.Y2(y) * s; wxy += md.al * md.Y1(y) * c;
    });
    const Mx = -D * (wxx + NU * wyy), My = -D * (wyy + NU * wxx), Mxy = -D * (1 - NU) * wxy;
    const sx = f * Mx, sy = f * My, tau = f * Mxy;
    const s1 = (sx + sy) / 2 + Math.sqrt(((sx - sy) / 2) ** 2 + tau ** 2);
    if (s1 > max) max = s1;
    if (Math.abs(w) > wmax) wmax = Math.abs(w);
  }
  return { sigma: max, wmax, D };
}

const SIGMA_RUPTURA = 19.3e6; // Pa, o mesmo valor citado no artigo sobre a barriga no vidro
const ESPESSURAS = [4, 5, 6, 8, 10, 12, 15, 19, 25]; // mm, medidas comerciais (nominais)
const ALTURAS = [30, 40, 50, 60, 70]; // cm
const COMPRIMENTOS = [60, 80, 100, 120, 150, 200]; // cm

const minima = (comp, alt, topoLivre, fs) =>
  ESPESSURAS.find((t) => SIGMA_RUPTURA / analyze(comp / 100, alt / 100, t / 1000, topoLivre).sigma >= fs) ?? '>25';

for (const [nome, topoLivre, fs] of [['Com travas (topo apoiado), fator de segurança 2,5', false, 2.5], ['Rimless (topo livre), fator de segurança 3,8', true, 3.8]]) {
  console.log(`\n${nome}\naltura \\ comprimento\t${COMPRIMENTOS.join('\t')}`);
  for (const alt of ALTURAS) console.log(`${alt} cm\t\t\t${COMPRIMENTOS.map((c) => minima(c, alt, topoLivre, fs)).join('\t')}`);
}
