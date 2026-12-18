import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { ImageSrcsetPipe } from '../../../pipes/image-srcset.pipe';
import { Post } from '../../../model/types/post';

/** Card de um artigo: capa, título, resumo e tempo de leitura. O link do título cobre o card inteiro. */
@Component({
  selector: 'app-article-card',
  imports: [RouterLink, LocalizePipe, ImageSrcsetPipe],
  templateUrl: './article-card.html',
  styleUrl: './article-card.scss',
})
export class ArticleCard {
  readonly post = input.required<Post>();
  /** Capas visíveis ao abrir a página não são adiadas. */
  readonly eager = input(false);
}
