import { HttpClient } from '@angular/common/http';
import { TranslateLoader } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { Observable, map } from 'rxjs';
import { BRAND_CONFIG } from './brand.config';

/**
 * Loads assets/i18n/*.json and fills the brand placeholders from brand.config.ts:
 *   %BRAND%     -> BRAND_CONFIG.name    (e.g. LoqaHR)
 *   %BRAND_AR%  -> BRAND_CONFIG.nameAr  (e.g. لُقى)
 * So translations never hard-code the product name.
 */
export class BrandTranslateLoader implements TranslateLoader {
  private readonly http: TranslateHttpLoader;

  constructor(client: HttpClient, prefix = './assets/i18n/', suffix = '.json') {
    this.http = new TranslateHttpLoader(client, prefix, suffix);
  }

  getTranslation(lang: string): Observable<any> {
    return this.http.getTranslation(lang).pipe(map((t) => fill(t)));
  }
}

function fill(node: any): any {
  if (typeof node === 'string') {
    return node.replace(/%BRAND_AR%/g, BRAND_CONFIG.nameAr).replace(/%BRAND%/g, BRAND_CONFIG.name);
  }
  if (Array.isArray(node)) return node.map(fill);
  if (node && typeof node === 'object') {
    const out: Record<string, any> = {};
    for (const k of Object.keys(node)) out[k] = fill(node[k]);
    return out;
  }
  return node;
}
