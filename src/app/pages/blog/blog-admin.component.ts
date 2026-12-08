import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { MaterialModule } from 'src/app/material.module';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';
import { BlogsController } from 'src/base/APIs/BlogsController';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { ResponseDTO } from 'src/base/models/ResponseDTO';
import { BlogPost, imageUrl, slugify, unwrap } from './blog.models';

/** blog management (Settings > Blog): list, create, edit, delete - api/Blogs */
@Component({
  selector: 'app-blog-admin',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, TranslateModule, MaterialModule],
  templateUrl: './blog-admin.component.html',
  styleUrls: ['./blog-admin.component.scss'],
})
export class BlogAdminComponent implements OnInit, OnDestroy {
  @ViewChild('contentBox') contentBox?: ElementRef<HTMLTextAreaElement>;

  posts: BlogPost[] = [];
  activeSlugs = new Set<string>();
  loading = false;
  saving = false;
  search = '';
  lang = 'ar';
  imageUrl = imageUrl;

  /** null = list view; {} = new post; post = editing */
  editing: BlogPost | null = null;
  editorTab = 0;
  private slugTouched = false;
  private sub = new Subscription();

  form = new FormGroup({
    title: new FormControl('', [Validators.required, Validators.maxLength(200)]),
    slug: new FormControl('', [Validators.required, Validators.maxLength(80), Validators.pattern(/^[\p{L}\p{N}]+(-[\p{L}\p{N}]+)*$/u)]),
    imageURL: new FormControl(''),
    metaTitle: new FormControl('', Validators.maxLength(70)),
    metaDescription: new FormControl('', Validators.maxLength(170)),
    content: new FormControl('', Validators.required),
  });

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private direction: DirectionService
  ) {}

  ngOnInit(): void {
    this.sub.add(this.direction.lang$.subscribe((l) => (this.lang = l || 'ar')));
    this.sub.add(
      this.form.controls.title.valueChanges.subscribe((t) => {
        if (!this.slugTouched && !this.editing?.id) this.form.controls.slug.setValue(slugify(t || ''));
      })
    );
    this.load();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  /** success = no explicit isSuccess:false (the Blogs endpoints may return raw values) */
  private ok(res: ResponseDTO | any): boolean {
    return !!res && res.isSuccess !== false;
  }

  load() {
    this.loading = true;
    this.http.GET(BlogsController.list).subscribe((res) => {
      this.loading = false;
      const list = unwrap<BlogPost[]>(res);
      if (!Array.isArray(list)) {
        this.alert.fromResponse(res as ResponseDTO);
        return;
      }
      this.posts = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') || (b.id ?? 0) - (a.id ?? 0));
    });
    // which posts are published (the list DTO may not carry an isActive flag)
    this.http.GET(BlogsController.active).subscribe((res) => {
      const list = unwrap<BlogPost[]>(res);
      this.activeSlugs = new Set((Array.isArray(list) ? list : []).map((p) => p.slug));
    });
  }

  get filtered(): BlogPost[] {
    const q = this.search.trim().toLowerCase();
    return q ? this.posts.filter((p) => (p.title + ' ' + p.slug).toLowerCase().includes(q)) : this.posts;
  }

  isPublished(p: BlogPost) {
    return p.isActive ?? this.activeSlugs.has(p.slug);
  }

  // ------------------------------------------------------------------ editor
  create() {
    this.editing = {} as BlogPost;
    this.slugTouched = false;
    this.editorTab = 0;
    this.form.reset({ title: '', slug: '', imageURL: '', metaTitle: '', metaDescription: '', content: '' });
  }

  edit(p: BlogPost) {
    this.editing = p;
    this.slugTouched = true;
    this.editorTab = 0;
    this.form.reset({
      title: p.title ?? '',
      slug: p.slug ?? '',
      imageURL: p.imageURL ?? '',
      metaTitle: p.metaTitle ?? '',
      metaDescription: p.metaDescription ?? '',
      content: p.content ?? '',
    });
    // the list may not include the full content: load the post itself
    if (p.id != null && !p.content) {
      this.http.GET(BlogsController.get(p.id)).subscribe((res) => {
        const full = unwrap<BlogPost>(res);
        if (full?.content) this.form.controls.content.setValue(full.content);
      });
    }
  }

  cancel() {
    this.editing = null;
  }

  onSlugInput() {
    this.slugTouched = true;
  }

  /** wraps the selected text of the content box with an HTML tag */
  wrap(tag: 'h2' | 'h3' | 'p' | 'strong' | 'em' | 'blockquote' | 'ul' | 'a') {
    const box = this.contentBox?.nativeElement;
    const ctl = this.form.controls.content;
    if (!box) return;
    const v = ctl.value || '';
    const [s, e] = [box.selectionStart, box.selectionEnd];
    const sel = v.slice(s, e) || '';
    let out: string;
    if (tag === 'ul') {
      const items = (sel || '...').split(/\n+/).map((l) => `  <li>${l.trim()}</li>`).join('\n');
      out = `<ul>\n${items}\n</ul>`;
    } else if (tag === 'a') {
      out = `<a href="https://">${sel || '...'}</a>`;
    } else {
      out = `<${tag}>${sel || '...'}</${tag}>`;
    }
    ctl.setValue(v.slice(0, s) + out + v.slice(e));
    ctl.markAsDirty();
    setTimeout(() => {
      box.focus();
      box.setSelectionRange(s, s + out.length);
    });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body = {
      title: v.title!.trim(),
      slug: v.slug!.trim(),
      content: v.content,
      metaTitle: v.metaTitle?.trim() || v.title!.trim(),
      metaDescription: v.metaDescription?.trim() || null,
      imageURL: v.imageURL?.trim() || null,
    };
    const id = this.editing?.id;
    const req =
      id != null
        ? this.http.PUT(BlogsController.update(id), body) // UpdateBlogDTO.id is optional: the id travels in the url
        : this.http.POST(BlogsController.create, body);
    this.saving = true;
    req.subscribe((res) => {
      this.saving = false;
      if (!this.ok(res)) {
        this.alert.fromResponse(res);
        return;
      }
      this.alert.success('shared.savedSuccessfully');
      this.editing = null;
      this.load();
    });
  }

  async remove(p: BlogPost) {
    if (p.id == null) return;
    if (!(await this.alert.confirm('blog.admin.confirmDelete', { title: p.title }, 'actions.delete', true))) return;
    this.http.DELETE(BlogsController.delete(p.id)).subscribe((res) => {
      if (!this.ok(res)) {
        this.alert.fromResponse(res);
        return;
      }
      this.alert.success('blog.admin.deleted');
      this.posts = this.posts.filter((x) => x.id !== p.id);
    });
  }

  /** @for track key (a `??` inside `track` hits an Angular compiler bug) */
  key(p: BlogPost) {
    return p.id ?? p.slug;
  }

  invalid(name: string) {
    const c = this.form.get(name);
    return !!c && c.invalid && c.touched;
  }
}
