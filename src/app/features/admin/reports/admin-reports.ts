import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm/confirm.service';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { CONTENT_ADMIN_ROLES } from '../../../core/auth/roles.constants';
import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { AuthService } from '../../../core/services/auth/auth-service';
import { REPORT_STATUS_LABEL, Report, ReportStatus } from '../../../shared/model/types/report';

interface Draft {
  status: ReportStatus;
  internalNote: string;
}

/**
 * Fila de relatos em cards: filtra por situação (com a contagem de cada uma) e por texto, abre o alvo para
 * corrigir, muda a situação (com atalhos para corrigido e descartado) e guarda uma nota interna. Excluir de
 * vez (pedido de apagar o e-mail, LGPD) só para admin.
 */
@Component({
  selector: 'app-admin-reports',
  imports: [LocalDatePipe, TranslatePipe, LocalizePipe, FormsModule, RouterLink],
  templateUrl: './admin-reports.html',
  styleUrls: ['./admin-reports.scss', '../admin-shared.scss'],
})
export class AdminReports implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly confirm = inject(ConfirmService);

  readonly statuses: ReportStatus[] = Object.keys(REPORT_STATUS_LABEL) as ReportStatus[];
  readonly canDelete = this.auth.hasAnyRole(CONTENT_ADMIN_ROLES);

  readonly filter = signal<ReportStatus | ''>('NEW');
  readonly query = signal('');
  readonly all = signal<Report[] | null>(null);
  readonly drafts = signal<Record<string, Draft>>({});
  readonly message = signal<{ text: string; ok: boolean } | null>(null);
  readonly loadError = signal(false);

  /** Quantos relatos há em cada situação (e no total), para os botões de filtro. */
  readonly counts = computed(() => {
    const counts: Record<ReportStatus | 'ALL', number> = { ALL: 0, NEW: 0, IN_REVIEW: 0, FIXED: 0, DISMISSED: 0 };
    for (const r of this.all() ?? []) {
      counts.ALL++;
      counts[r.status]++;
    }
    return counts;
  });
  readonly visible = computed(() => {
    const words = normalize(this.query()).split(/\s+/).filter(Boolean);
    return (this.all() ?? []).filter(
      (r) =>
        (!this.filter() || r.status === this.filter()) &&
        words.every((w) => normalize([r.targetTitle, r.targetSlug, r.message, r.suggestion, r.email, r.internalNote].filter(Boolean).join(' ')).includes(w)),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.all.set(null);
    this.loadError.set(false);
    this.api.listReports().subscribe({
      next: (list) => {
        this.all.set(list);
        this.drafts.set(Object.fromEntries(list.map((r) => [r.id, { status: r.status, internalNote: r.internalNote ?? '' }])));
      },
      error: () => this.loadError.set(true),
    });
  }

  setFilter(value: ReportStatus | ''): void {
    this.filter.set(value);
  }

  draft(id: string): Draft {
    return this.drafts()[id];
  }

  updateDraft(id: string, changes: Partial<Draft>): void {
    this.drafts.update((d) => ({ ...d, [id]: { ...d[id], ...changes } }));
  }

  /** Atalho: muda a situação e salva na hora, junto com a nota que já estiver escrita. */
  quick(report: Report, status: ReportStatus): void {
    this.updateDraft(report.id, { status });
    this.save(report);
  }

  save(report: Report): void {
    const d = this.draft(report.id);
    const name = report.targetTitle || report.targetSlug;
    this.api.updateReport(report.id, { status: d.status, internalNote: d.internalNote }).subscribe({
      next: (updated) => {
        this.all.update((list) => list?.map((r) => (r.id === updated.id ? updated : r)) ?? null);
        this.message.set({
          text: this.translate.instant('ADMIN.REPORTS.SAVED', { name, status: this.translate.instant('ADMIN.REPORT_STATUS.' + updated.status) }),
          ok: true,
        });
      },
      error: () => this.message.set({ text: this.translate.instant('ADMIN.REPORTS.SAVE_ERROR'), ok: false }),
    });
  }

  async remove(report: Report): Promise<void> {
    const ok = await this.confirm.ask({
      message: this.translate.instant('ADMIN.REPORTS.CONFIRM_DELETE'),
      confirmLabel: this.translate.instant('CONFIRM.DELETE'),
      danger: true,
    });
    if (!ok) return;
    this.api.deleteReport(report.id).subscribe({
      next: () => this.all.update((list) => list?.filter((r) => r.id !== report.id) ?? null),
      error: () => this.message.set({ text: this.translate.instant('ADMIN.REPORTS.DELETE_ERROR'), ok: false }),
    });
  }

  /** Onde corrigir: ficha, bioma ou equipamento no painel, ou a página pública (artigo e demais). */
  targetLink(r: Report): string | null {
    if (r.targetType === 'SPECIES') return `/admin/content/species/${r.targetSlug}`;
    if (r.targetType === 'PLANT') return `/admin/content/plants/${r.targetSlug}`;
    if (r.targetType === 'BIOME') return `/admin/content/biomes/${r.targetSlug}`;
    if (r.targetType === 'EQUIPMENT') return `/admin/content/equipment/${r.targetSlug}`;
    if (r.targetType === 'POST') return `/articles/${r.targetSlug}`;
    return null;
  }
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
