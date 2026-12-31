import { TranslatePipe } from '@ngx-translate/core';
import { ConfirmService } from '../../../core/services/confirm/confirm.service';
import { TranslateService } from '@ngx-translate/core';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, startWith } from 'rxjs';

import { LanguageService } from '../../../core/i18n/language-service';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { AdminApiService } from '../../../core/services/admin/admin-api-service';
import { PreviewContext } from '../../../core/services/preview/preview-context';

type Kind = 'articles' | 'fish' | 'plants' | 'biomes' | 'equipment';
const KINDS: readonly string[] = ['articles', 'fish', 'plants', 'biomes', 'equipment'];

interface PreviewItem {
  kind: Kind;
  id: string;
  slug: string;
  title: string;
  published: boolean;
}

/**
 * Casca da prévia de editor: `/admin/preview/articles/<slug>` e `/admin/preview/fish/<slug>` abrem a página real
 * do site (mesmo componente), mesmo em rascunho, com uma faixa para aprovar. Só editores/admins chegam aqui
 * (roleGuard), a rota é só de navegador e leva noindex. Enquanto ela está aberta, `PreviewContext` faz os
 * serviços de leitura enviarem o token. Links internos para artigos e fichas ficam dentro da prévia, para
 * navegar entre rascunhos sem cair em "não encontrado".
 */
@Component({
  selector: 'app-preview-shell',
  imports: [TranslatePipe, LocalizePipe, RouterOutlet, RouterLink],
  templateUrl: './preview-shell.html',
  styleUrl: './preview-shell.scss',
  host: { '(click)': 'onClick($event)' },
})
export class PreviewShell implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly api = inject(AdminApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly translate = inject(TranslateService);
  private readonly preview = inject(PreviewContext);
  private readonly meta = inject(Meta);
  private readonly language = inject(LanguageService);

  readonly item = signal<PreviewItem | null>(null);
  readonly state = signal<'loading' | 'ready' | 'saving' | 'error'>('loading');

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        startWith(null),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.resolve());
  }

  ngOnInit(): void {
    this.preview.active.set(true);
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
  }

  ngOnDestroy(): void {
    this.preview.active.set(false);
    this.meta.removeTag('name="robots"');
  }

  /** Publica o item que está sendo visto (artigo, espécie, planta, bioma ou equipamento). */
  async approve(): Promise<void> {
    const item = this.item();
    if (!item || item.published) return;
    const ok = await this.confirm.ask({
      message: this.translate.instant('ADMIN.CONTENT.CONFIRM_PUBLISH', { name: item.title }),
      confirmLabel: this.translate.instant('ADMIN.CONTENT.PUBLISH'),
    });
    if (!ok) return;
    this.state.set('saving');
    const done = () => {
      this.item.set({ ...item, published: true });
      this.state.set('ready');
    };
    const fail = () => this.state.set('error');
    if (item.kind === 'articles') this.api.setPostPublished(item.id, true).subscribe({ next: done, error: fail });
    else if (item.kind === 'biomes') this.api.updateBiome(item.id, { publication: 'PUBLISHED' }).subscribe({ next: done, error: fail });
    else if (item.kind === 'equipment') this.api.updateEquipment(item.id, { publication: 'PUBLISHED' }).subscribe({ next: done, error: fail });
    else if (item.kind === 'plants') this.api.updatePlant(item.id, { publication: 'PUBLISHED' }).subscribe({ next: done, error: fail });
    else this.api.updateSpecies(item.id, { publication: 'PUBLISHED' }).subscribe({ next: done, error: fail });
  }

  /** Endereço público do item (já em produção depois de aprovado). */
  publicLink(item: PreviewItem): string {
    return this.language.localize(`/${item.kind}/${item.slug}`);
  }

  /** Links para /articles, /fish e /builder ficam dentro da prévia (a página pública de um rascunho dá "não encontrado"). */
  onClick(event: Event): void {
    const link = (event.target as HTMLElement | null)?.closest('a[href]');
    const href = link?.getAttribute('href');
    if (!href || (event as MouseEvent).ctrlKey || (event as MouseEvent).metaKey) return;
    const match = /^(\/en|\/es)?(\/(?:articles|fish|plants|biomes|equipment|builder)(?:[/?#].*)?)$/.exec(href);
    if (!match) return;
    event.preventDefault();
    this.router.navigateByUrl(`${match[1] ?? ''}/admin/preview${match[2]}`);
  }

  private resolve(): void {
    const [kind, slug] = this.router.url.split(/[?#]/)[0].replace(/^\/(en|es)(?=\/)/, '').replace(/^\/admin\/preview\//, '').split('/');
    if (!KINDS.includes(kind) || !slug) {
      this.item.set(null);
      this.state.set('ready');
      return;
    }
    if (this.item()?.slug === slug && this.item()?.kind === kind) return;
    this.item.set(null);
    this.state.set('loading');
    if (kind === 'articles') {
      this.api.listPosts().subscribe({
        next: (posts) => {
          const post = posts.find((p) => p.slug === slug);
          this.item.set(post ? { kind, id: post.id, slug, title: post.title, published: post.published } : null);
          this.state.set('ready');
        },
        error: () => this.state.set('error'),
      });
    } else {
      const found = (x: { id: string; publication: string }, title: string) => {
        this.item.set({ kind: kind as Kind, id: x.id, slug, title, published: x.publication === 'PUBLISHED' });
        this.state.set('ready');
      };
      const missing = () => {
        this.item.set(null);
        this.state.set('ready');
      };
      if (kind === 'biomes') this.api.getBiome(slug).subscribe({ next: (b) => found(b, b.name), error: missing });
      else if (kind === 'equipment') this.api.getEquipment(slug).subscribe({ next: (e) => found(e, e.name), error: missing });
      else if (kind === 'plants') this.api.getPlant(slug).subscribe({ next: (p) => found(p, p.commonName), error: missing });
      else this.api.getSpecies(slug).subscribe({ next: (s) => found(s, s.commonName), error: missing });
    }
  }
}
