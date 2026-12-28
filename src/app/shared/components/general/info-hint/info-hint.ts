import { Component, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

let nextId = 0;

/**
 * Ícone "i" com uma explicação curta num balão (tira o texto de apoio de dentro da tela).
 * Abre ao passar o mouse, ao focar com o teclado e ao tocar; fecha com Esc ou ao sair.
 * `align="end"` abre o balão para a esquerda (ícone no canto direito); `start`, para a direita.
 */
@Component({
  selector: 'app-info-hint',
  imports: [TranslatePipe],
  templateUrl: './info-hint.html',
  styleUrl: './info-hint.scss',
})
export class InfoHint {
  readonly text = input.required<string>();
  readonly align = input<'start' | 'end'>('end');

  protected readonly id = `info-hint-${nextId++}`;
  protected readonly open = signal(false);
}
