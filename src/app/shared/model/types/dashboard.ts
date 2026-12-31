import { Publication } from './aquarismo';
import { ReportStatus, ReportTargetType } from './report';

/** Tipos de página pública que contam visualizações. */
export type ViewKind = 'article' | 'species' | 'plant' | 'biome' | 'equipment';

/** Resposta de `GET /api/v1/dashboard/stats` (painel admin). */
export interface DashboardStats {
  generatedAt: string;
  posts: {
    total: number;
    published: number;
    drafts: number;
    byCategory: { categoryId: string; category: string; slug: string; published: number; drafts: number; views: number }[];
  };
  /** Itens por situação, em cada tipo de conteúdo (artigo só tem publicado e rascunho). */
  content: Record<ViewKind, Record<Publication, number>>;
  /** Visualizações das páginas públicas (só publicadas). */
  views: {
    total: number;
    pages: number;
    average: number;
    topAverage: number;
    topAverageSize: number;
    byKind: { kind: ViewKind; pages: number; views: number; average: number }[];
    items: { kind: ViewKind; slug: string; title: string; group: string | null; views: number }[];
  };
  species: {
    byPublication: Record<Publication, number>;
    byFamily: { slug: string; name: string; count: number; views: number }[];
    byBiome: { slug: string; name: string; count: number; views: number }[];
    staleReviewMonths: number;
    needsReview: { id: string; slug: string; name: string; lastReviewedAt: string | null }[];
  };
  /** Uso da ferramenta "Monte seu aquário" (sem dados pessoais). */
  builder: {
    periodDays: number;
    last30: { started: number; completed: number; pdfs: number };
    total: { started: number; completed: number; pdfs: number };
    /** % dos projetos iniciados nos últimos 30 dias que chegaram à revisão; nulo sem inícios. */
    completionRate: number | null;
    topBiomes: { slug: string; name: string; count: number }[];
    topSpecies: { slug: string; name: string; count: number }[];
  };
  reports: {
    byStatus: Record<ReportStatus, number>;
    pending: number;
    latest: {
      id: string;
      targetType: ReportTargetType;
      targetSlug: string;
      targetTitle: string | null;
      message: string;
      status: ReportStatus;
      createdAt: string;
    }[];
  };
}
