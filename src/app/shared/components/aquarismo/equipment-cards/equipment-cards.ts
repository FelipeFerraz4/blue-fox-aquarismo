import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Equipment } from '../../../model/types/aquarismo';
import { ImageSrcsetPipe } from '../../../pipes/image-srcset.pipe';

/** Cards de equipamentos do catálogo (foto em fundo branco, nome, tipo e uma frase), para seguir de uma ficha para outra. */
@Component({
  selector: 'app-equipment-cards',
  imports: [ImageSrcsetPipe, LocalizePipe, RouterLink, TranslatePipe],
  templateUrl: './equipment-cards.html',
  styleUrl: './equipment-cards.scss',
})
export class EquipmentCards {
  readonly items = input.required<Equipment[]>();
  /** Nome da lista para leitores de tela. */
  readonly label = input.required<string>();
}
