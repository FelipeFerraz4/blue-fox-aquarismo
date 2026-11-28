import { Component, OnInit, inject, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { CatalogService } from '../../../../core/services/aquarismo/catalog-service';
import { Biome } from '../../../model/types/aquarismo';

/**
 * Parâmetros típicos de um bioma, lidos do catálogo (fonte única dos dados: o texto do artigo não repete
 * números). Só aparece quando o bioma está publicado e a API responde; do contrário não ocupa espaço.
 */
@Component({
  selector: 'app-biome-data',
  imports: [TranslatePipe],
  templateUrl: './biome-data.html',
  styleUrl: './biome-data.scss',
})
export class BiomeData implements OnInit {
  private readonly catalog = inject(CatalogService);

  /** Slug do bioma no catálogo (ex.: `amazonia`). */
  readonly slug = input.required<string>();

  readonly biome = signal<Biome | null>(null);

  ngOnInit(): void {
    this.catalog.getBiome(this.slug()).subscribe({
      next: (b) => this.biome.set(b),
      error: () => this.biome.set(null),
    });
  }
}
