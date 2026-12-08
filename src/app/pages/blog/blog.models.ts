import { BaseImageURL } from 'src/base/config/BaseURL';

/** fields of CreatePageDTO / UpdateBlogDTO (swagger) + what the GET endpoints may add */
export interface BlogPost {
  id?: number;
  title: string;
  slug: string;
  content: string;
  metaTitle?: string;
  metaDescription?: string;
  imageURL?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * The swagger does not document the response type of api/Blogs (200 "OK" only),
 * so accept both a raw value and the usual ResponseDTO { isSuccess, data } wrapper.
 */
export function unwrap<T>(res: any): T | null {
  if (res == null) return null;
  if (Array.isArray(res)) return res as unknown as T;
  if (res.isSuccess === false) return null;
  if ('data' in res && res.data !== undefined) {
    const d = res.data;
    return (Array.isArray(d?.items) ? d.items : d) as T;
  }
  return res as T;
}

/** relative image paths come from the API host */
export function imageUrl(path?: string): string | null {
  if (!path) return null;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:')) return path;
  return BaseImageURL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
}

/** plain-text excerpt from the HTML content */
export function excerpt(post: BlogPost, max = 180): string {
  const src = post.metaDescription || post.content || '';
  const text = src.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text;
}

/** url-safe slug; keeps Arabic letters so Arabic titles still give a readable slug */
export function slugify(v: string): string {
  return (v || '')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
