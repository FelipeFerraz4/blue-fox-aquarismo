import { createComponentFactory, Spectator } from '@ngneat/spectator/jest';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { DashboardStats } from '../../../shared/model/types/dashboard';
import { AdminDashboard } from './admin-dashboard';

const stats = (builder: Partial<DashboardStats['builder']> = {}): DashboardStats =>
  ({
    generatedAt: '2026-12-01T12:00:00.000Z',
    posts: { total: 2, published: 1, drafts: 1, byCategory: [], mostRead: [] },
    species: { byPublication: { DRAFT: 0, REVIEWED: 1, PUBLISHED: 2 }, byFamily: [], byBiome: [], staleReviewMonths: 6, needsReview: [] },
    builder: {
      periodDays: 30,
      last30: { started: 8, completed: 6, pdfs: 3 },
      total: { started: 40, completed: 25, pdfs: 12 },
      completionRate: 75,
      topBiomes: [{ slug: 'amazonia', name: 'Amazônia', count: 9 }],
      topSpecies: [{ slug: 'paracheirodon-innesi', name: 'Tetra-neon', count: 14 }, { slug: 'corydoras-aeneus', name: 'Coridora-bronze', count: 7 }],
      ...builder,
    },
    reports: { byStatus: { NEW: 0, IN_REVIEW: 0, FIXED: 0, DISMISSED: 0 }, pending: 0, latest: [] },
  }) as unknown as DashboardStats;

describe('AdminDashboard: "Build your aquarium" metrics', () => {
  let spectator: Spectator<AdminDashboard>;
  const statsFn = jest.fn();

  const createComponent = createComponentFactory({
    component: AdminDashboard,
    providers: [provideRouter([]), { provide: AdminApiService, useValue: { stats: statsFn } }],
    detectChanges: false,
  });

  const open = (s: DashboardStats) => {
    statsFn.mockReturnValue(of(s));
    spectator = createComponent();
    spectator.detectChanges();
  };
  /** Texto sem espaços: os elementos do cartão ficam colados no `textContent`. */
  const flat = (e: Element) => (e.textContent ?? '').replace(/\s+/g, '');
  const section = () => spectator.query('section[aria-labelledby="h-builder"]') as HTMLElement;

  it('shows the last 30 days next to the totals, the completion rate and the PDFs', () => {
    open(stats());
    expect(section().querySelector('h2')?.textContent).toContain('Monte seu aquário');
    const kpis = Array.from(section().querySelectorAll('.kpis .card')).map(flat);
    expect(kpis[0]).toContain('8projetosiniciados40nototal');
    expect(kpis[1]).toContain('6projetosconcluídos25nototal');
    expect(kpis[2]).toContain('75%taxadeconclusão');
    expect(kpis[3]).toContain('3PDFsgerados12nototal');
  });

  it('ranks the most chosen biomes and fish in tables with headers', () => {
    open(stats());
    const rows = Array.from(section().querySelectorAll('tbody tr')).map(flat);
    expect(rows).toEqual(['Amazônia9', 'Tetra-neon14', 'Coridora-bronze7']);
    expect(section().querySelectorAll('thead th[scope="col"]').length).toBeGreaterThanOrEqual(4);
  });

  it('shows a dash instead of a rate, and empty tables, when nobody has used the tool yet', () => {
    open(stats({ last30: { started: 0, completed: 0, pdfs: 0 }, total: { started: 0, completed: 0, pdfs: 0 }, completionRate: null, topBiomes: [], topSpecies: [] }));
    const kpis = Array.from(section().querySelectorAll('.kpis .card')).map(flat);
    expect(kpis[2]).toContain('—taxadeconclusãosemprojetosiniciadosnoperíodo');
    expect(section().querySelectorAll('tbody td.muted')).toHaveLength(2);
  });
});
