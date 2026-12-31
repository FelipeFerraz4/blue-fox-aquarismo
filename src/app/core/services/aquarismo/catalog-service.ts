import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { EMPTY, Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { LanguageService } from '../../i18n/language-service';
import { withAuth } from '../../interceptors/with-auth';
import { PreviewContext } from '../preview/preview-context';
import {
  Biome,
  CompatibilityReport,
  Equipment,
  EquipmentType,
  Family,
  Plant,
  PlantFilters,
  Species,
  SpeciesFilters,
} from '../../../shared/model/types/aquarismo';

/**
 * Cliente do catálogo do Aquarismo (espécies, plantas, famílias, biomas, equipamentos e compatibilidade).
 * O `X-Blog-ID` vem do tenantInterceptor. `lang` é opcional: sem ele vale o idioma atual da interface
 * (LanguageService); a API cai no pt-BR quando falta tradução. A regra de compatibilidade fica só no backend.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private http = inject(HttpClient);
  private language = inject(LanguageService);
  private preview = inject(PreviewContext);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private baseUrl = `${environment.blogApi.urlBase}${environment.blogApi.request.aquarismo}`;

  listSpecies(filters: SpeciesFilters = {}, lang?: string): Observable<Species[]> {
    return this.http.get<Species[]>(`${this.baseUrl}/species`, this.opts(this.params({ ...filters, lang })));
  }

  getSpecies(slug: string, lang?: string): Observable<Species> {
    return this.http.get<Species>(`${this.baseUrl}/species/slug/${encodeURIComponent(slug)}`, this.opts(this.params({ lang })));
  }

  /** Conta uma visita à ficha; só no navegador e fora da prévia de editor, como nos artigos. */
  incrementViews(slug: string): Observable<void> {
    return this.countView('species', slug);
  }

  incrementBiomeViews(slug: string): Observable<void> {
    return this.countView('biomes', slug);
  }

  incrementEquipmentViews(slug: string): Observable<void> {
    return this.countView('equipment', slug);
  }

  listPlants(filters: PlantFilters = {}, lang?: string): Observable<Plant[]> {
    return this.http.get<Plant[]>(`${this.baseUrl}/plants`, this.opts(this.params({ ...filters, lang })));
  }

  getPlant(slug: string, lang?: string): Observable<Plant> {
    return this.http.get<Plant>(`${this.baseUrl}/plants/slug/${encodeURIComponent(slug)}`, this.opts(this.params({ lang })));
  }

  incrementPlantViews(slug: string): Observable<void> {
    return this.countView('plants', slug);
  }

  private countView(kind: 'species' | 'biomes' | 'equipment' | 'plants', slug: string): Observable<void> {
    if (!this.isBrowser || this.preview.active()) return EMPTY;
    return this.http.patch<void>(`${this.baseUrl}/${kind}/views/${encodeURIComponent(slug)}`, {});
  }

  listFamilies(lang?: string): Observable<Family[]> {
    return this.http.get<Family[]>(`${this.baseUrl}/families`, this.opts(this.params({ lang })));
  }

  listBiomes(lang?: string): Observable<Biome[]> {
    return this.http.get<Biome[]>(`${this.baseUrl}/biomes`, this.opts(this.params({ lang })));
  }

  getBiome(slug: string, lang?: string): Observable<Biome> {
    return this.http.get<Biome>(`${this.baseUrl}/biomes/slug/${encodeURIComponent(slug)}`, this.opts(this.params({ lang })));
  }

  getEquipment(slug: string, lang?: string): Observable<Equipment> {
    return this.http.get<Equipment>(`${this.baseUrl}/equipment/slug/${encodeURIComponent(slug)}`, this.opts(this.params({ lang })));
  }

  /** Com `volume`, filtra pela faixa atendida e traz o tamanho recomendado (W, L/h). */
  listEquipment(options: { type?: EquipmentType; volume?: number } = {}, lang?: string): Observable<Equipment[]> {
    return this.http.get<Equipment[]>(`${this.baseUrl}/equipment`, this.opts(this.params({ ...options, lang })));
  }

  /**
   * Compatibilidade entre as espécies. Cada entrada é um slug, opcionalmente com o sexo
   * (`betta-splendens:female`); sem sexo, a API assume macho. Repita uma entrada para indicar
   * mais de um indivíduo (ex.: duas fêmeas de Betta).
   */
  checkCompatibility(slugs: string[], lang?: string): Observable<CompatibilityReport> {
    return this.http.get<CompatibilityReport>(`${this.baseUrl}/compatibility`, {
      params: this.params({ species: slugs.join(','), lang }),
    });
  }

  /** Em prévia de editor, leva o token (vê itens não publicados); no site público, segue anônimo. */
  private opts(params: HttpParams): { params: HttpParams; context?: HttpContext } {
    return this.preview.active() ? { params, context: withAuth() } : { params };
  }

  /** Monta a query ignorando valores vazios (undefined, null, ''); sem `lang`, usa o idioma da interface. */
  private params(values: Record<string, string | number | boolean | undefined | null>): HttpParams {
    let params = new HttpParams().set('lang', String(values['lang'] ?? this.language.current()));
    delete values['lang'];
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    }
    return params;
  }
}
