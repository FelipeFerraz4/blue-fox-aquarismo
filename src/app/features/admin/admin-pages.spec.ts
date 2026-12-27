import { ActivatedRoute, provideRouter } from '@angular/router';
import { createComponentFactory, mockProvider, SpyObject } from '@ngneat/spectator/jest';
import { of } from 'rxjs';

import { AdminApiService } from '../../core/services/admin/admin-api-service';
import { AuthService } from '../../core/services/auth/auth-service';
import { Species } from '../../shared/model/types/aquarismo';
import { Report } from '../../shared/model/types/report';
import { AdminReports } from './reports/admin-reports';
import { AdminSpeciesEdit } from './species-edit/admin-species-edit';

jest.mock('keycloak-js', () => ({ __esModule: true, default: jest.fn() }));

beforeEach(() => jest.clearAllMocks());

const report: Report = {
  id: 'r1',
  targetType: 'SPECIES',
  targetSlug: 'betta-splendens',
  targetTitle: 'Betta',
  message: 'A temperatura máxima está errada.',
  status: 'NEW',
  internalNote: null,
  resolvedAt: null,
  createdAt: '2026-11-20T10:00:00.000Z',
  updatedAt: '2026-11-20T10:00:00.000Z',
};

describe('AdminReports', () => {
  const other: Report = { ...report, id: 'r2', targetType: 'POST', targetSlug: 'aquarium-size', targetTitle: 'Tamanho do aquário', message: 'O volume está errado.', email: 'ana@example.com' };
  const fixed: Report = { ...report, id: 'r3', targetType: 'BIOME', targetSlug: 'amazonia', targetTitle: 'Amazônia', message: 'pH fora da faixa.', status: 'FIXED' };
  const createComponent = createComponentFactory({
    component: AdminReports,
    providers: [
      provideRouter([]),
      mockProvider(AuthService, { hasAnyRole: () => false }),
      mockProvider(AdminApiService, {
        listReports: jest.fn(() => of([report, other, fixed])),
        updateReport: jest.fn((_id: string, c: Partial<Report>) => of({ ...report, ...c })),
        deleteReport: jest.fn(() => of(undefined)),
      }),
    ],
  });
  const titles = (s: Spectator<AdminReports>) => s.queryAll('.report-title').map((t) => t.textContent?.trim());

  it('loads everything once, shows the new ones first and links each target to where it is fixed', () => {
    const spectator = createComponent();
    const api = spectator.inject(AdminApiService) as SpyObject<AdminApiService>;
    expect(api.listReports).toHaveBeenCalledTimes(1);
    expect(titles(spectator)).toEqual(['Betta', 'Tamanho do aquário']);
    expect(spectator.query('.report-title a')?.getAttribute('href')).toBe('/admin/content/species/betta-splendens');
    expect(spectator.queryAll('.report-title a')[1].getAttribute('href')).toBe('/articles/aquarium-size');
    expect(spectator.query('.btn.danger')).toBeNull(); // só admin exclui
  });

  it('counts each situation on its filter button and switches between them', () => {
    const spectator = createComponent();
    expect(spectator.queryAll('.chip').map((c) => c.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['Novo 2', 'Em análise 0', 'Corrigido 1', 'Descartado 0', 'Todas 3']);
    spectator.click(spectator.queryAll('.chip')[2]);
    expect(titles(spectator)).toEqual(['Amazônia']);
    spectator.click(spectator.queryAll('.chip')[4]);
    expect(titles(spectator)).toHaveLength(3);
  });

  it('searches the reports ignoring accents', () => {
    const spectator = createComponent();
    spectator.click(spectator.queryAll('.chip')[4]);
    spectator.typeInElement('amazonia', '#report-q');
    expect(titles(spectator)).toEqual(['Amazônia']);
    spectator.typeInElement('ana@example', '#report-q');
    expect(titles(spectator)).toEqual(['Tamanho do aquário']);
  });

  it('saves status and internal note', () => {
    const spectator = createComponent();
    const api = spectator.inject(AdminApiService) as SpyObject<AdminApiService>;
    spectator.component.updateDraft('r1', { status: 'FIXED', internalNote: 'Corrigido na ficha.' });
    spectator.component.save(report);
    spectator.detectChanges();
    expect(api.updateReport).toHaveBeenCalledWith('r1', { status: 'FIXED', internalNote: 'Corrigido na ficha.' });
    expect(spectator.query('.status-line')?.textContent).toContain('Corrigido');
  });

  it('marks a report as fixed with one click, keeping the note, and it leaves the "new" list', () => {
    const spectator = createComponent();
    const api = spectator.inject(AdminApiService) as SpyObject<AdminApiService>;
    spectator.component.updateDraft('r1', { internalNote: 'Já corrigi.' });
    spectator.click(spectator.query('.report .btn-primary') as HTMLElement);
    expect(api.updateReport).toHaveBeenCalledWith('r1', { status: 'FIXED', internalNote: 'Já corrigi.' });
    expect(titles(spectator)).toEqual(['Tamanho do aquário']);
    expect(spectator.query('.status-line')).toHaveText('“Betta”: Corrigido.');
  });
});

describe('AdminSpeciesEdit', () => {
  const betta = {
    id: 's1',
    slug: 'betta-splendens',
    locale: 'pt-BR',
    scientificName: 'Betta splendens',
    commonName: 'Betta',
    region: null,
    description: 'Descrição em português.',
    careNotes: null,
    adultSizeCm: 6,
    minVolumeL: 15,
    minTankLengthCm: 30,
    minGroupSize: 1,
    tempMinC: 24,
    tempMaxC: 28,
    phMin: 6,
    phMax: 7.5,
    ghMin: 2,
    ghMax: 12,
    temperament: 'SEMI_AGGRESSIVE',
    maleTemperament: 'AGGRESSIVE',
    difficulty: 'BEGINNER',
    diet: 'CARNIVORE',
    layers: ['SURFACE', 'MIDDLE'],
    publication: 'REVIEWED',
    family: null,
  } as unknown as Species;

  const createComponent = createComponentFactory({
    component: AdminSpeciesEdit,
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['slug', 'betta-splendens']]) } } },
      mockProvider(AdminApiService, {
        // Sem tradução em inglês: a API devolve o pt-BR (fallback).
        getSpecies: jest.fn(() => of(betta)),
        updateSpecies: jest.fn((_id: string, c: Partial<Species>) => of({ ...betta, ...c })),
      }),
    ],
  });

  it('fills the form and leaves English empty when it fell back to pt-BR', () => {
    const spectator = createComponent();
    expect(spectator.component.form.controls.tempMaxC.value).toBe(28);
    expect(spectator.component.form.controls.maleTemperament.value).toBe('AGGRESSIVE');
    expect(spectator.component.form.controls.en.controls.commonName.value).toBe('');
  });

  it('saves the correction, clears emptied values and can mark as reviewed', () => {
    const spectator = createComponent();
    const api = spectator.inject(AdminApiService) as SpyObject<AdminApiService>;
    spectator.component.form.patchValue({ tempMaxC: 27, ghMax: null, maleTemperament: '', markReviewed: true, publication: 'PUBLISHED' });
    spectator.component.save();
    const [id, payload] = api.updateSpecies.mock.calls[0];
    expect(id).toBe('s1');
    expect(payload).toMatchObject({ tempMaxC: 27, ghMax: null, maleTemperament: null, publication: 'PUBLISHED' });
    expect(payload.lastReviewedAt).toEqual(expect.any(String));
    expect(payload.translations).toEqual([{ locale: 'pt-BR', commonName: 'Betta', description: 'Descrição em português.' }]);
    expect(payload).not.toHaveProperty('markReviewed');
  });

  it('blocks a minimum above the maximum', () => {
    const spectator = createComponent();
    const api = spectator.inject(AdminApiService) as SpyObject<AdminApiService>;
    spectator.component.form.patchValue({ tempMinC: 30, tempMaxC: 25 });
    spectator.component.save();
    expect(api.updateSpecies).not.toHaveBeenCalled();
    expect(spectator.component.status()?.ok).toBe(false);
  });
});
