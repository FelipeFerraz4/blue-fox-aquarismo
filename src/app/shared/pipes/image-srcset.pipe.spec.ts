import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { ImageSrcsetPipe } from './image-srcset.pipe';

describe('ImageSrcsetPipe', () => {
  const pipe = new ImageSrcsetPipe();

  it('oferece 720 px e o original para imagens de conteúdo', () => {
    expect(pipe.transform('assets/images/fish/betta-fish.webp')).toBe(
      'assets/images/720/fish/betta-fish.webp 720w, assets/images/fish/betta-fish.webp 1080w',
    );
  });

  it('não inventa versões para outras URLs', () => {
    expect(pipe.transform('https://exemplo.com/a.webp')).toBe('');
    expect(pipe.transform('assets/images/brand/logo.webp')).toBe('');
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('serve também as imagens das plantas', () => {
    expect(pipe.transform('assets/images/plants/anubias-barteri-nana.webp')).toBe(
      'assets/images/720/plants/anubias-barteri-nana.webp 720w, assets/images/plants/anubias-barteri-nana.webp 1080w',
    );
  });

  it('toda imagem de conteúdo tem a versão de 720 px (senão rode scripts/image-variants.mjs)', () => {
    const root = join(process.cwd(), 'src/assets/images');
    const missing = ['aquariums', 'equipment', 'fish', 'plants'].filter((dir) => existsSync(join(root, dir))).flatMap((dir) =>
      readdirSync(join(root, dir))
        .filter((f) => f.endsWith('.webp') && !existsSync(join(root, '720', dir, f)))
        .map((f) => `${dir}/${f}`),
    );
    expect(missing).toEqual([]);
  });
});
