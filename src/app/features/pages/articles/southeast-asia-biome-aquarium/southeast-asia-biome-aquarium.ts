import { LanguageService } from '../../../../core/i18n/language-service';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { ReportError } from '../../../../shared/components/general/report-error/report-error';
import { BiomeData } from '../../../../shared/components/post/biome-data/biome-data';
import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PostHeaderType1 } from '../../../../shared/components/post/post-header-type1/post-header-type1';
import { RelatedPosts } from '../../../../shared/components/post/related-posts/related-posts';
import { Post } from '../../../../shared/model/types/post';
import { SeoService } from '../../../../core/services/seo/seo-service';
import { PostService } from '../../../../core/services/post/post';

@Component({
  selector: 'app-southeast-asia-biome-aquarium',
  standalone: true,
  imports: [BiomeData, LocalizePipe, ReportError, PostHeaderType1, RelatedPosts, RouterLink],
  templateUrl: './southeast-asia-biome-aquarium.html',
  styleUrl: './southeast-asia-biome-aquarium.scss',
})
export class SoutheastAsiaBiomeAquarium implements OnInit {
  protected readonly language = inject(LanguageService);
  currentPost = signal<Post | undefined>(undefined);
  recommended = signal<Post[]>([]);
  latest = signal<Post[]>([]);

  constructor(
    private seo: SeoService,
    private postService: PostService
  ) { }

  ngOnInit(): void {
    const slug = 'southeast-asia-biome-aquarium';

    this.loadPost(slug);
    this.loadRecommendedPosts(slug);
    this.loadNextPost(slug);
  }

  loadPost(slug: string) {
    this.postService.getPostBySlug(slug).subscribe({
      next: (post: Post) => {
        this.currentPost.set(post);

        this.setupSeo(post);
        this.incrementPostViews(slug);
      },
      error: (err) => {
        console.error('Error fetching post by slug', err);
      }
    });
  }

  incrementPostViews(slug: string) {
    this.postService.incrementViews(slug).subscribe({
      next: () => {
        this.currentPost.update((p) => (p ? { ...p, views: p.views + 1 } : p));
      },
      error: (err) => {
        console.error('Failed to increment views', err);
      }
    });
  }

  loadRecommendedPosts(slug: string) {
    this.postService.getRecommendedPosts(slug).subscribe({
      next: (recommended: Post[]) => {
        this.recommended.set(recommended);
      },
      error: (err) => {
        console.error('Error fetching recommended posts', err);
      }
    });
  }

  loadNextPost(slug: string) {
    this.postService.getNextPost(slug).subscribe({
      next: (nextPost: Post[]) => {
        this.latest.set(nextPost);
      },
      error: (err) => {
        console.error('Error fetching next post', err);
      }
    });
  }

  setupSeo(post: Post) {
    this.seo.updateMetadata({
      title: post.title,
      description: post.description,
      image: post.imageUrl,
      url: `https://bluefoxaquarismo.space/articles/${post.slug}`,
    });
  }
}
