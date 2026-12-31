import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LocalizePipe } from '../../../../../core/i18n/localize.pipe';
import { ImageSrcsetPipe } from '../../../../../shared/pipes/image-srcset.pipe';
import { Biome, Plant, Species } from '../../../../../shared/model/types/aquarismo';

/**
 * Resultados do catálogo na busca: fichas de peixes e de plantas e biomas publicados, cada grupo numa seção com `h2`.
 * Componente à parte para não estourar o orçamento de CSS da página de busca.
 * O bioma leva ao catálogo filtrado por ele (`/fish?biome=`), que existe sempre que o catálogo está no ar.
 */
@Component({
  selector: 'app-catalog-results',
  imports: [RouterLink, TranslatePipe, LocalizePipe, ImageSrcsetPipe],
  templateUrl: './catalog-results.html',
  styleUrl: './catalog-results.scss',
})
export class CatalogResults {
  readonly species = input<Species[]>([]);
  readonly plants = input<Plant[]>([]);
  readonly biomes = input<Biome[]>([]);
}
