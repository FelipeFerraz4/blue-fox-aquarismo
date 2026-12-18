import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { PostService } from '../../../../core/services/post/post';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { Post } from '../../../../shared/model/types/post';
import { publicArticleSlugs } from '../articles.routing';
import { ArticleCard } from '../../../../shared/components/post/article-card/article-card';

interface Group {
  category: string;
  posts: Post[];
}

/**
 * Lista de todos os artigos aprovados, agrupados por categoria. Só aparece o que está publicado na API (a API
 * anônima não devolve rascunho) e tem rota no site. É renderizada no servidor a cada pedido: aprovar um artigo
 * o põe aqui na hora. Também ajuda os buscadores a chegarem em todos os artigos.
 */
@Component({
  selector: 'app-articles-index',
  imports: [RouterLink, LocalizePipe, TranslatePipe, ArticleCard],
  templateUrl: './articles-index.html',
  styleUrl: './articles-index.scss',
})
export class ArticlesIndex implements OnInit {
  private readonly posts = inject(PostService);
  private readonly seo = inject(SeoService);
  private readonly translate = inject(TranslateService);
  protected readonly features = inject(FeatureService);

  readonly groups = signal<Group[]>([]);
  readonly loading = signal(true);
  readonly failed = signal(false);

  ngOnInit(): void {
    this.seo.updateMetadata({
      title: this.translate.instant('META.ARTICLES_TITLE'),
      description: this.translate.instant('META.ARTICLES_DESCRIPTION'),
      url: 'https://bluefoxaquarismo.space/articles',
      type: 'website',
    });
    this.features.load().subscribe();
    this.posts
      .getPublishedPosts()
      .pipe(
        catchError(() => {
          this.failed.set(true);
          return of([] as Post[]);
        }),
      )
      .subscribe((list) => {
        this.groups.set(group(list.filter((p) => publicArticleSlugs().includes(p.slug))));
        this.loading.set(false);
      });
  }
}

/** Agrupa por categoria, na ordem em que a API devolve (mais recentes primeiro). */
export function group(posts: Post[]): Group[] {
  const map = new Map<string, Post[]>();
  for (const p of posts) map.set(p.categoryName, [...(map.get(p.categoryName) ?? []), p]);
  return [...map].map(([category, list]) => ({ category, posts: list }));
}
