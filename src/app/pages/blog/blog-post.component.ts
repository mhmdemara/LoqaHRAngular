import { BRAND_UI } from 'src/base/config/brand';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription, switchMap, tap } from 'rxjs';
import { HttpService } from 'src/base/services/http.service';
import { BlogsController } from 'src/base/APIs/BlogsController';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { BlogPost, excerpt, imageUrl, unwrap } from './blog.models';

/** public post page: /blog/:slug (GET api/Blogs/{id} accepts the slug) */
@Component({
  selector: 'app-blog-post',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  templateUrl: './blog-post.component.html',
  styleUrls: ['./blog-post.component.scss'],
})
export class BlogPostComponent implements OnInit, OnDestroy {
  readonly brand = BRAND_UI;

  post: BlogPost | null = null;
  loading = true;
  notFound = false;
  lang = 'ar';
  imageUrl = imageUrl;
  private sub = new Subscription();

  constructor(
    private route: ActivatedRoute,
    private http: HttpService,
    private direction: DirectionService,
    private title: Title,
    private meta: Meta
  ) {}

  ngOnInit(): void {
    this.sub.add(this.direction.lang$.subscribe((l) => (this.lang = l || 'ar')));
    this.sub.add(
      this.route.paramMap
        .pipe(
          tap(() => {
            this.loading = true;
            this.notFound = false;
            this.post = null;
          }),
          switchMap((p) => this.http.GET(BlogsController.get(p.get('slug')!)))
        )
        .subscribe((res) => {
          const post = unwrap<BlogPost>(res);
          this.loading = false;
          if (!post || !post.title) {
            this.notFound = true;
            this.title.setTitle(BRAND_UI.name);
            return;
          }
          this.post = post;
          this.setMeta(post);
          window.scrollTo({ top: 0 });
        })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
    this.meta.removeTag("property='og:title'");
    this.meta.removeTag("property='og:description'");
    this.meta.removeTag("property='og:image'");
  }

  toggleLang() {
    const next = this.lang === 'ar' ? 'en' : 'ar';
    this.direction.ChooseLang(next, next === 'ar' ? 'rtl' : 'ltr');
  }

  share() {
    const url = location.href;
    if (navigator.share) {
      navigator.share({ title: this.post?.title, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    }
  }
  copied = false;

  private setMeta(p: BlogPost) {
    const desc = p.metaDescription || excerpt(p, 160);
    this.title.setTitle(`${p.metaTitle || p.title} | ${BRAND_UI.name}`);
    this.meta.updateTag({ name: 'description', content: desc });
    this.meta.updateTag({ property: 'og:title', content: p.metaTitle || p.title });
    this.meta.updateTag({ property: 'og:description', content: desc });
    const img = imageUrl(p.imageURL);
    if (img) this.meta.updateTag({ property: 'og:image', content: img });
  }
}
