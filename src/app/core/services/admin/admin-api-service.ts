import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { withAuth } from '../../interceptors/with-auth';
import { Biome, Co2Need, Difficulty, Equipment, EquipmentType, Level, Plant, PlantGrowthForm, PlantPlacement, Publication, SizingUnit, Species, TechLevel } from '../../../shared/model/types/aquarismo';
import { DashboardStats } from '../../../shared/model/types/dashboard';
import { Post } from '../../../shared/model/types/post';
import { Report, ReportStatus, ReportTargetType } from '../../../shared/model/types/report';

/** Tradução enviada ao salvar uma espécie (o backend faz upsert por idioma). */
export interface SpeciesTranslationInput {
  locale: string;
  commonName: string;
  otherNames?: string[];
  region?: string;
  description: string;
  careNotes?: string;
}

export type SpeciesUpdate = Partial<
  Omit<Species, 'id' | 'slug' | 'locale' | 'family' | 'biomes' | 'createdAt' | 'updatedAt' | 'status' | 'commonName' | 'otherNames' | 'region' | 'description' | 'careNotes'>
> & { translations?: SpeciesTranslationInput[] };

/** Tradução enviada ao salvar uma planta (o backend faz upsert por idioma). */
export interface PlantTranslationInput {
  locale: string;
  commonName: string;
  otherNames?: string[];
  region?: string;
  description: string;
  careNotes?: string;
}

/** Campos editáveis da planta; vazio nos opcionais = `null`, que limpa o valor antigo. */
export interface PlantUpdate {
  publication?: Publication;
  botanicalFamily?: string | null;
  growthForm?: PlantGrowthForm;
  placement?: PlantPlacement;
  maxHeightCm?: number;
  tempMinC?: number;
  tempMaxC?: number;
  phMin?: number;
  phMax?: number;
  ghMin?: number | null;
  ghMax?: number | null;
  light?: Level;
  co2?: Co2Need;
  growthRate?: Level;
  difficulty?: Difficulty;
  rootFeeder?: boolean;
  imageUrl?: string | null;
  sources?: string[];
  lastReviewedAt?: string;
  translations?: PlantTranslationInput[];
}

export interface BiomeTranslationInput {
  locale: string;
  name: string;
  region?: string;
  description: string;
  substrate?: string;
  hardscape?: string;
  plants?: string;
}

/** Vazio nos campos opcionais = `null`, que limpa o valor antigo. */
export interface BiomeUpdate {
  publication?: Publication;
  imageUrl?: string | null;
  tempMinC?: number;
  tempMaxC?: number;
  phMin?: number;
  phMax?: number;
  ghMin?: number | null;
  ghMax?: number | null;
  khMin?: number | null;
  khMax?: number | null;
  current?: Level;
  light?: Level;
  techLevel?: TechLevel;
  translations?: BiomeTranslationInput[];
}

export interface EquipmentTranslationInput {
  locale: string;
  name: string;
  description: string;
  sizingNote?: string;
  howItWorks?: string;
  types?: string;
  howToUse?: string;
}

export interface EquipmentUpdate {
  publication?: Publication;
  imageUrl?: string | null;
  type?: EquipmentType;
  techLevel?: TechLevel;
  minVolumeL?: number | null;
  maxVolumeL?: number | null;
  sizingUnit?: SizingUnit;
  sizingMin?: number | null;
  sizingMax?: number | null;
  guideSlug?: string | null;
  translations?: EquipmentTranslationInput[];
}

/**
 * API do painel /admin. Toda chamada leva o token (withAuth) e, por isso, enxerga rascunhos
 * e itens revisados. Leituras sempre em pt-BR, o idioma de edição.
 */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private http = inject(HttpClient);
  private api = `${environment.blogApi.urlBase}api/v1`;
  private aq = `${this.api}/aquarismo`;
  private ctx = { context: withAuth() };

  stats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.api}/dashboard/stats`, this.ctx);
  }

  // Relatos
  listReports(filters: { status?: ReportStatus; targetType?: ReportTargetType } = {}): Observable<Report[]> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.targetType) params = params.set('targetType', filters.targetType);
    return this.http.get<Report[]>(`${this.api}/reports`, { ...this.ctx, params });
  }

  updateReport(id: string, changes: { status?: ReportStatus; internalNote?: string }): Observable<Report> {
    return this.http.patch<Report>(`${this.api}/reports/${id}`, changes, this.ctx);
  }

  deleteReport(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/reports/${id}`, this.ctx);
  }

  // Catálogo
  listSpecies(): Observable<Species[]> {
    return this.http.get<Species[]>(`${this.aq}/species`, { ...this.ctx, params: { lang: 'pt-BR' } });
  }

  getSpecies(slug: string, lang = 'pt-BR'): Observable<Species> {
    return this.http.get<Species>(`${this.aq}/species/slug/${encodeURIComponent(slug)}`, { ...this.ctx, params: { lang } });
  }

  updateSpecies(id: string, changes: SpeciesUpdate): Observable<Species> {
    return this.http.put<Species>(`${this.aq}/species/${id}`, changes, this.ctx);
  }

  listPlants(): Observable<Plant[]> {
    return this.http.get<Plant[]>(`${this.aq}/plants`, { ...this.ctx, params: { lang: 'pt-BR' } });
  }

  getPlant(slug: string, lang = 'pt-BR'): Observable<Plant> {
    return this.http.get<Plant>(`${this.aq}/plants/slug/${encodeURIComponent(slug)}`, { ...this.ctx, params: { lang } });
  }

  updatePlant(id: string, changes: PlantUpdate): Observable<Plant> {
    return this.http.put<Plant>(`${this.aq}/plants/${id}`, changes, this.ctx);
  }

  listBiomes(): Observable<Biome[]> {
    return this.http.get<Biome[]>(`${this.aq}/biomes`, { ...this.ctx, params: { lang: 'pt-BR' } });
  }

  getBiome(slug: string, lang = 'pt-BR'): Observable<Biome> {
    return this.http.get<Biome>(`${this.aq}/biomes/slug/${encodeURIComponent(slug)}`, { ...this.ctx, params: { lang } });
  }

  updateBiome(id: string, changes: BiomeUpdate): Observable<Biome> {
    return this.http.put<Biome>(`${this.aq}/biomes/${id}`, changes, this.ctx);
  }

  setBiomePublication(id: string, publication: Publication): Observable<Biome> {
    return this.updateBiome(id, { publication });
  }

  listEquipment(): Observable<Equipment[]> {
    return this.http.get<Equipment[]>(`${this.aq}/equipment`, { ...this.ctx, params: { lang: 'pt-BR' } });
  }

  getEquipment(slug: string, lang = 'pt-BR'): Observable<Equipment> {
    return this.http.get<Equipment>(`${this.aq}/equipment/slug/${encodeURIComponent(slug)}`, { ...this.ctx, params: { lang } });
  }

  updateEquipment(id: string, changes: EquipmentUpdate): Observable<Equipment> {
    return this.http.put<Equipment>(`${this.aq}/equipment/${id}`, changes, this.ctx);
  }

  setEquipmentPublication(id: string, publication: Publication): Observable<Equipment> {
    return this.updateEquipment(id, { publication });
  }

  /** Suspende uma ficha (sai do site e guarda o motivo) ou a reativa. A situação editorial não muda. */
  suspendCatalogItem(kind: 'species' | 'plants' | 'biomes' | 'equipment', id: string, reason: string): Observable<void> {
    return this.http.patch<void>(`${this.aq}/${kind}/${id}/suspend`, { reason }, this.ctx);
  }

  reactivateCatalogItem(kind: 'species' | 'plants' | 'biomes' | 'equipment', id: string): Observable<void> {
    return this.http.patch<void>(`${this.aq}/${kind}/${id}/reactivate`, {}, this.ctx);
  }

  // Posts
  listPosts(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.api}/posts/all`, this.ctx);
  }

  setPostPublished(id: string, published: boolean): Observable<Post> {
    return this.http.put<Post>(`${this.api}/posts/${id}`, { published }, this.ctx);
  }
}
