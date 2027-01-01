import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { publicArticleSlugs } from '../../../features/pages/articles/articles.routing';
import { CatalogEntry, articleEntry, biomeEntry, equipmentEntry, fishEntry, plantEntry } from '../../../shared/model/catalog-entries';
import { FeatureService } from '../feature/feature-service';
import { PostService } from '../post/post';
import { CatalogService } from './catalog-service';

/**
 * Lista única de tudo o que o catálogo geral mostra: fichas de peixes, plantas, biomas e equipamentos (só o que
 * está publicado e com o interruptor ligado) e os artigos publicados que têm página. O catálogo é pequeno (algumas
 * dezenas de itens), então a busca e os filtros rodam no navegador sobre esta lista. Uma fonte que falha fica
 * de fora sem derrubar as outras.
 */
@Injectable({ providedIn: 'root' })
export class CatalogIndex {
  private readonly catalog = inject(CatalogService);
  private readonly posts = inject(PostService);
  private readonly features = inject(FeatureService);

  load(): Observable<CatalogEntry[]> {
    return this.features.load().pipe(
      switchMap((flags) =>
        forkJoin({
          fish: flags.catalog === true ? safe(this.catalog.listSpecies().pipe(map((l) => l.map(fishEntry)))) : of([] as CatalogEntry[]),
          plants: flags.plants === true ? safe(this.catalog.listPlants().pipe(map((l) => l.map(plantEntry)))) : of([] as CatalogEntry[]),
          biomes: flags.catalog === true ? safe(this.catalog.listBiomes().pipe(map((l) => l.map(biomeEntry)))) : of([] as CatalogEntry[]),
          equipment: flags.catalog === true ? safe(this.catalog.listEquipment().pipe(map((l) => l.map(equipmentEntry)))) : of([] as CatalogEntry[]),
          articles: safe(this.posts.getPublishedPosts().pipe(map((l) => l.filter((p) => publicArticleSlugs().includes(p.slug)).map(articleEntry)))),
        }),
      ),
      map((all) => [...all.fish, ...all.plants, ...all.biomes, ...all.equipment, ...all.articles]),
    );
  }
}

/** Uma fonte que falha vira lista vazia, sem derrubar as outras. */
const safe = (source: Observable<CatalogEntry[]>): Observable<CatalogEntry[]> => source.pipe(catchError(() => of([] as CatalogEntry[])));
