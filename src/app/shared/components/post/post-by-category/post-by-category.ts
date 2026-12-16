import { ImageSrcsetPipe } from '../../../../shared/pipes/image-srcset.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '@ngx-translate/core';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoryWithPost } from '../../../model/types/category';

@Component({
  selector: 'app-post-by-category',
  standalone: true,
  imports: [ImageSrcsetPipe, LocalizePipe, LocalDatePipe, TranslatePipe, RouterLink],
  templateUrl: './post-by-category.html',
  styleUrl: './post-by-category.scss',
})
export class PostByCategory {
  @Input() categoryWithPost: CategoryWithPost[] = [];
}
