import { Pipe, PipeTransform } from '@angular/core';

const CONTENT_IMAGE = /^\/?assets\/images\/((?:aquariums|equipment|fish|plants)\/[^/]+\.webp)$/;

/**
 * `srcset` das imagens de conteúdo: 720 px (celular e cartões) e o original de 1080 px. As versões de 720 px são
 * geradas por `scripts/image-variants.mjs`. URL de outra origem ou pasta fica sem `srcset` (vale só o `src`).
 * No template, declare `[srcset]` e `sizes` antes de `[src]`, para o navegador não baixar os dois arquivos.
 */
@Pipe({ name: 'imageSrcset' })
export class ImageSrcsetPipe implements PipeTransform {
  transform(url: string | null | undefined): string {
    const file = url?.match(CONTENT_IMAGE)?.[1];
    return file ? `assets/images/720/${file} 720w, assets/images/${file} 1080w` : '';
  }
}
