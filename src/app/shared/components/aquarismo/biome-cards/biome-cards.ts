import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Biome } from '../../../model/types/aquarismo';
import { ImageSrcsetPipe } from '../../../pipes/image-srcset.pipe';

/** Cards de biomas do catálogo (foto, nome, região e uma frase), para seguir de um bioma para outro. */
@Component({
  selector: 'app-biome-cards',
  imports: [ImageSrcsetPipe, LocalizePipe, RouterLink, TranslatePipe],
  templateUrl: './biome-cards.html',
  styleUrl: './biome-cards.scss',
})
export class BiomeCards {
  readonly items = input.required<Biome[]>();
  /** Nome da lista para leitores de tela. */
  readonly label = input.required<string>();
}
