import { provideRouter } from '@angular/router';
import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { of } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { DashboardStats, ViewKind } from '../../../shared/model/types/dashboard';
import { AdminDashboard } from './admin-dashboard';

const row = (published: number, reviewed: number, draft: number) => ({ PUBLISHED: published, REVIEWED: reviewed, DRAFT: draft });
const page = (kind: ViewKind, slug: string, title: string, views: number, group: string | null = null) => ({ kind, slug, title, group, views });

const items = [
  page('article', 'betta-fish-7-care-tips', 'Peixe Betta: 7 cuidados', 120, 'Cuidados com peixes'),
  page('species', 'betta-splendens', 'Betta', 80, 'Osphronemidae'),
  page('article', 'aquarium-size', 'Tamanho do aquário', 60, 'Fundamentos'),
  page('biome', 'amazonia', 'Amazônia', 30),
  page('equipment', 'aquecedor', 'Aquecedor', 10),
  ...Array.from({ length: 12 }, (_, i) => page('species', `peixe-${i}`, `Peixe número ${i}`, 5)),
];

const stats = {
  generatedAt: '2026-12-26T12:00:00.000Z',
  posts: { total: 5, published: 2, drafts: 3, byCategory: [{ categoryId: 'c1', category: 'Cuidados com peixes', slug: 'cuidados', published: 1, drafts: 2, views: 120 }] },
  content: { article: row(2, 0, 3), species: row(13, 4, 1), plant: row(0, 0, 0), biome: row(1, 2, 0), equipment: row(1, 0, 7) },
  views: {
    total: 380, pages: 17, average: 22.4, topAverage: 60, topAverageSize: 5,
    byKind: [
      { kind: 'article', pages: 2, views: 180, average: 90 },
      { kind: 'species', pages: 13, views: 140, average: 10.8 },
      { kind: 'biome', pages: 1, views: 30, average: 30 },
      { kind: 'equipment', pages: 1, views: 10, average: 10 },
    ],
    items,
  },
  species: {
    byPublication: row(13, 4, 1),
    byFamily: [{ slug: 'osphronemidae', name: 'Osfronemídeos', count: 1, views: 80 }],
    byBiome: [{ slug: 'amazonia', name: 'Amazônia', count: 2, views: 15 }],
    staleReviewMonths: 6,
    needsReview: [{ id: 's9', slug: 'guppy', name: 'Guppy', lastReviewedAt: null }],
  },
  builder: { periodDays: 30, last30: { started: 0, completed: 0, pdfs: 0 }, total: { started: 0, completed: 0, pdfs: 0 }, completionRate: null, topBiomes: [], topSpecies: [] },
  reports: { byStatus: { NEW: 3, IN_REVIEW: 1, FIXED: 0, REJECTED: 0 }, pending: 4, latest: [] },
} as unknown as DashboardStats;

describe('AdminDashboard', () => {
  let spectator: Spectator<AdminDashboard>;
  const createComponent = createComponentFactory({
    component: AdminDashboard,
    providers: [provideRouter([]), { provide: AdminApiService, useValue: { stats: () => of(stats) } }],
    detectChanges: false,
  });
  const text = (selector: string) => spectator.queryAll(selector).map((e) => e.textContent?.replace(/\s+/g, ' ').trim());
  /** Linhas de tabela com as células separadas por espaço. */
  const cells = (selector: string) =>
    spectator.queryAll(selector).map((tr) => Array.from(tr.querySelectorAll('th, td')).map((c) => c.textContent?.trim()).join(' '));
  const rows = () => spectator.queryAll('section[aria-labelledby="h-ranking"] tbody tr');

  beforeEach(() => {
    spectator = createComponent();
    spectator.detectChanges();
  });

  it('opens with what needs attention, each with a button to the right place', () => {
    const cards = spectator.queryAll('section[aria-labelledby="h-attention"] .card');
    expect(cards.map((c) => c.querySelector('.kpi-value')?.textContent?.trim())).toEqual(['4', '3', '6', '1']);
    expect(cards[0].querySelector('.btn-primary')).toHaveText('Ver relatos');
    expect(cards[1].querySelector('a')?.getAttribute('href')).toBe('/admin/content?type=article&status=DRAFT');
    expect(cards[2].querySelector('a')?.getAttribute('href')).toBe('/admin/content?status=REVIEWED');
  });

  it('explains each attention card in an info tooltip that opens on focus and closes with Escape', () => {
    const cards = spectator.queryAll('section[aria-labelledby="h-attention"] .card');
    expect(cards.every((c) => c.querySelector('.hint-btn')?.getAttribute('aria-label') === 'Mais informações')).toBe(true);
    const tip = cards[0].querySelector('.hint-text') as HTMLElement;
    expect(tip.getAttribute('role')).toBe('tooltip');
    expect(tip).toHaveText('Leitores avisando que algo está errado numa página.');
    expect(tip).not.toHaveClass('open');
    const btn = cards[0].querySelector('.hint-btn') as HTMLButtonElement;
    expect(btn.getAttribute('aria-describedby')).toBe(tip.id);
    spectator.dispatchFakeEvent(btn, 'focus');
    expect(tip).toHaveClass('open');
    spectator.dispatchKeyboardEvent(btn, 'keydown', 'Escape');
    expect(tip).not.toHaveClass('open');
  });

  it('shows the total, the average per page and the average of the 5 best', () => {
    const kpis = spectator.queryAll('section[aria-labelledby="h-views"] .kpis .card').map((c) => c.querySelector('.kpi-value')?.textContent?.trim());
    expect(kpis).toEqual(['380', '22.4', '60']);
    expect(text('section[aria-labelledby="h-views"] .kpis .kpi-label')[2]).toBe('média das 5 páginas mais vistas');
    expect(cells('section[aria-labelledby="h-views"] tbody tr')).toContain('Artigos 2 180 90 ');
  });

  it('ranks the pages by views, 10 at a time, with a link to the preview of each', () => {
    expect(rows()).toHaveLength(10);
    expect(rows()[0].querySelector('a')?.getAttribute('href')).toBe('/admin/preview/articles/betta-fish-7-care-tips');
    expect(rows()[1].querySelector('a')?.getAttribute('href')).toBe('/admin/preview/fish/betta-splendens');
    expect(spectator.query('section[aria-labelledby="h-ranking"] .muted[aria-live]')).toHaveText('Mostrando 10 de 17 páginas');

    spectator.click('section[aria-labelledby="h-ranking"] p .btn');
    expect(rows()).toHaveLength(17);
    expect(spectator.query('section[aria-labelledby="h-ranking"] p .btn')).toBeNull();
  });

  it('searches the ranking by title or group, ignoring accents, and filters by type', () => {
    spectator.typeInElement('amazonia', '#rk-q');
    expect(rows().map((r) => r.querySelector('a')?.textContent?.trim())).toEqual(['Amazônia']);

    spectator.typeInElement('cuidados', '#rk-q');
    expect(rows().map((r) => r.querySelector('a')?.textContent?.trim())).toEqual(['Peixe Betta: 7 cuidados']);

    spectator.typeInElement('', '#rk-q');
    spectator.selectOption('#rk-kind', 'equipment');
    expect(rows().map((r) => r.querySelector('a')?.textContent?.trim())).toEqual(['Aquecedor']);

    spectator.typeInElement('zzz', '#rk-q');
    expect(rows()[0]).toHaveText('Nenhuma página encontrada.');
  });

  it('puts every kind of content side by side by situation, linking each number to the list', () => {
    const matrix = cells('section[aria-labelledby="h-situation"] tbody tr');
    expect(matrix[0]).toBe('Artigos 2 — 3 5');
    expect(matrix[1]).toBe('Espécies 13 4 1 18');
    const link = spectator.queryAll('section[aria-labelledby="h-situation"] tbody tr')[1].querySelector('a');
    expect(link?.getAttribute('href')).toBe('/admin/content?type=species&status=PUBLISHED');
  });

  it('shows the views of each category, family and biome, and explains the fact sheets to review', () => {
    expect(cells('section[aria-labelledby="h-cat"] tbody tr')).toEqual(['Cuidados com peixes 1 2 120 ']);
    expect(cells('section[aria-labelledby="h-family"] tbody tr')).toEqual(['Osfronemídeos 1 80 ']);
    expect(cells('section[aria-labelledby="h-biome"] tbody tr')).toEqual(['Amazônia 2 15 ']);
    expect(spectator.query('section[aria-labelledby="h-stale"] .hint-text')).toHaveText('nunca revisadas ou sem revisão há mais de 6 meses');
  });
});
