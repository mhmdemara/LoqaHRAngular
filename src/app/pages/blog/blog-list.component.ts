import { BRAND_UI } from 'src/base/config/brand';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { HttpService } from 'src/base/services/http.service';
import { BlogsController } from 'src/base/APIs/BlogsController';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { BlogPost, excerpt, imageUrl, unwrap } from './blog.models';

/** public blog index: /blog */
@Component({
  selector: 'app-blog-list',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.scss'],
})
export class BlogListComponent implements OnInit, OnDestroy {
  readonly brand = BRAND_UI;

  posts: BlogPost[] = [];
  loading = true;
  failed = false;
  lang = 'ar';
  imageUrl = imageUrl;
  excerpt = excerpt;
  private sub = new Subscription();

  constructor(
    private http: HttpService,
    private direction: DirectionService,
    private translate: TranslateService,
    private title: Title,
    private meta: Meta
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.direction.lang$.subscribe((l) => {
        this.lang = l || 'ar';
        this.setMeta();
      })
    );
    this.load();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  load() {
    this.loading = true;
    this.failed = false;
    this.http.GET(BlogsController.active).subscribe((res) => {
      const list = unwrap<BlogPost[]>(res);
      this.loading = false;
      if (!Array.isArray(list)) {
        this.failed = true;
        return;
      }
      // newest first when the API sends dates
      this.posts = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    });
  }

  toggleLang() {
    const next = this.lang === 'ar' ? 'en' : 'ar';
    this.direction.ChooseLang(next, next === 'ar' ? 'rtl' : 'ltr');
  }

  /** @for track key (a `??` inside `track` hits an Angular compiler bug) */
  key(p: BlogPost) {
    return p.id ?? p.slug;
  }

  link(p: BlogPost) {
    return ['/page', p.slug || p.id];
  }

  private setMeta() {
    this.translate.get(['blog.title', 'blog.metaDescription']).subscribe((t) => {
      this.title.setTitle(`${t['blog.title']} | ${BRAND_UI.name}`);
      this.meta.updateTag({ name: 'description', content: t['blog.metaDescription'] });
    });
  }
}
