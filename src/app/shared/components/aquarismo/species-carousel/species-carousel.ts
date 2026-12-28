import { Component, ElementRef, afterNextRender, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { SpeciesSummary } from '../../../model/types/aquarismo';
import { ImageSrcsetPipe } from '../../../pipes/image-srcset.pipe';

/**
 * Cards dos peixes numa fileira que rola de lado (encaixa de card em card), com botões de anterior e próximo.
 * Sem rotação automática de propósito: movimento que o leitor não controla atrapalha a leitura (WCAG 2.2.2).
 * Os botões só aparecem quando os cards não cabem na largura; o teclado navega pelos próprios links.
 */
@Component({
  selector: 'app-species-carousel',
  imports: [ImageSrcsetPipe, LocalizePipe, RouterLink, TranslatePipe],
  templateUrl: './species-carousel.html',
  styleUrl: './species-carousel.scss',
  host: { '(window:resize)': 'measure()' },
})
export class SpeciesCarousel {
  readonly species = input.required<SpeciesSummary[]>();
  /** Nome da fileira para leitores de tela (ex.: "Peixes deste bioma"). */
  readonly label = input.required<string>();

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  protected readonly overflow = signal(false);
  protected readonly canPrev = signal(false);
  protected readonly canNext = signal(false);

  constructor() {
    afterNextRender(() => this.measure());
  }

  protected measure(): void {
    const el = this.track()?.nativeElement;
    if (!el) return;
    this.overflow.set(el.scrollWidth > el.clientWidth + 1);
    this.canPrev.set(el.scrollLeft > 1);
    this.canNext.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }

  protected go(direction: 1 | -1): void {
    const el = this.track()?.nativeElement;
    if (!el) return;
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' });
  }
}
