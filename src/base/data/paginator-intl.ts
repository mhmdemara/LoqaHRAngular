import { Injectable } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslateService } from '@ngx-translate/core';

/** Paginator labels from the language files (paginator.*); refreshed when the language changes. */
@Injectable()
export class TranslatedPaginatorIntl extends MatPaginatorIntl {
  private ofLabel = 'of';

  constructor(private translate: TranslateService) {
    super();
    this.translate.onLangChange.subscribe(() => this.load());
    this.translate.onDefaultLangChange.subscribe(() => this.load());
    this.load();
  }

  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    length = Math.max(length ?? 0, 0);
    if (length === 0 || pageSize === 0) return `0 ${this.ofLabel} ${length}`;
    const start = page * pageSize;
    const end = start < length ? Math.min(start + pageSize, length) : start + pageSize;
    return `${start + 1} - ${end} ${this.ofLabel} ${length}`;
  };

  private load(): void {
    this.translate
      .get(['paginator.itemsPerPage', 'paginator.next', 'paginator.previous', 'paginator.first', 'paginator.last', 'paginator.of'])
      .subscribe((t) => {
        this.itemsPerPageLabel = t['paginator.itemsPerPage'];
        this.nextPageLabel = t['paginator.next'];
        this.previousPageLabel = t['paginator.previous'];
        this.firstPageLabel = t['paginator.first'];
        this.lastPageLabel = t['paginator.last'];
        this.ofLabel = t['paginator.of'];
        this.changes.next();
      });
  }
}
