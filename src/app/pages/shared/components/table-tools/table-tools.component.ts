import { BRAND_FONTS, BRAND_NEUTRALS } from 'src/base/config/brand';
import { Component, ElementRef, EventEmitter, Input, Output } from '@angular/core';
import * as XLSX from 'xlsx';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AlertService } from 'src/base/services/alert.service';

/**
 * Copy / CSV / Excel / Print-PDF buttons for the table shown in the same card.
 *
 *   <app-table-tools></app-table-tools>                         -> exports the <table> of the same mat-card
 *   <app-table-tools (excel)="exportExcel()"></app-table-tools> -> Excel handled by the page (e.g. server side export)
 *   <app-table-tools tableId="data-table" fileName="Users"></app-table-tools>
 *
 * Columns with actions / images are skipped. CSV has a BOM so Excel opens Arabic text correctly.
 * "PDF" uses the browser print dialog (Save as PDF), which keeps Arabic text and RTL layout.
 */
@Component({
  selector: 'app-table-tools',
  template: `
    <div class="table-tools" role="toolbar" [attr.aria-label]="'tableTools.label' | translate">
      <button type="button" mat-stroked-button (click)="copy()" [matTooltip]="'tableTools.copyHint' | translate">
        <mat-icon>content_copy</mat-icon><span class="tt-text">{{ 'actions.copy' | translate }}</span>
      </button>
      <button type="button" mat-stroked-button (click)="csv()" [matTooltip]="'tableTools.csvHint' | translate">
        <mat-icon>description</mat-icon><span class="tt-text">CSV</span>
      </button>
      <button type="button" mat-stroked-button (click)="xlsx()" [matTooltip]="'tableTools.excelHint' | translate">
        <mat-icon>grid_on</mat-icon><span class="tt-text">Excel</span>
      </button>
      <button type="button" mat-stroked-button (click)="print()" [matTooltip]="'tableTools.printHint' | translate">
        <mat-icon>print</mat-icon><span class="tt-text">{{ 'tableTools.printPdf' | translate }}</span>
      </button>
    </div>
  `,
  styles: [
    `
      .table-tools { display: flex; flex-wrap: wrap; gap: 6px; }
      .table-tools button { height: 34px; padding: 0 12px; border-radius: 8px; font-size: 13px; }
      .table-tools .mat-icon { font-size: 18px; width: 18px; height: 18px; margin-inline-end: 4px; }
      @media (max-width: 600px) { .tt-text { display: none; } .table-tools .mat-icon { margin: 0; } .table-tools button { min-width: 40px; padding: 0 8px; } }
    `,
  ],
})
export class TableToolsComponent {
  /** id of the table; default = the table inside the same mat-card. */
  @Input() tableId?: string;
  /** File name without extension; default = the current menu item / page name. */
  @Input() fileName?: string;
  /** When bound, Excel is handled by the page (e.g. a server side export). */
  @Output() excel = new EventEmitter<void>();

  constructor(private host: ElementRef<HTMLElement>, private alert: AlertService, private dir: DirectionService) {}

  async copy(): Promise<void> {
    const rows = this.rows();
    if (!rows) return;
    const text = rows.map((r) => r.join('\t')).join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    this.alert.success('tableTools.copied', { count: rows.length - 1 });
  }

  csv(): void {
    const rows = this.rows();
    if (!rows) return;
    const esc = (v: string) => (/[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
    const body = '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
    this.download(new Blob([body], { type: 'text/csv;charset=utf-8' }), this.name() + '.csv');
  }

  xlsx(): void {
    if (this.excel.observed) {
      this.excel.emit();
      return;
    }
    const rows = this.rows();
    if (!rows) return;
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = rows[0].map((_, i) => ({ wch: Math.min(60, Math.max(10, ...rows.map((r) => (r[i] ?? '').length + 2))) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    wb.Workbook = { Views: [{ RTL: this.dir.dir === 'rtl' }] };
    XLSX.writeFile(wb, this.name() + '.xlsx');
  }

  print(): void {
    const rows = this.rows();
    if (!rows) return;
    const rtl = this.dir.dir === 'rtl';
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
    const [head, ...body] = rows;
    const html = `<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(this.name())}</title>
      <style>
        body{font-family:${BRAND_FONTS.base};margin:24px;color:${BRAND_NEUTRALS.text}}
        h1{font-size:18px;margin:0 0 4px} .meta{font-size:12px;color:${BRAND_NEUTRALS.textMuted};margin-bottom:14px}
        table{width:100%;border-collapse:collapse;font-size:12px}
        th,td{border:1px solid ${BRAND_NEUTRALS.border};padding:6px 8px;text-align:start;vertical-align:top;white-space:pre-line}
        th{background:${BRAND_NEUTRALS.surfaceSoft};font-weight:600} tr:nth-child(even) td{background:${BRAND_NEUTRALS.background}}
        @page{margin:12mm}
      </style></head><body>
      <h1>${esc(this.name())}</h1><div class="meta">${new Date().toLocaleString(rtl ? 'ar-EG' : 'en-GB')}</div>
      <table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      </body></html>`;
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.appendChild(frame);
    const doc = frame.contentWindow!.document;
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      frame.contentWindow!.focus();
      frame.contentWindow!.print();
      setTimeout(() => frame.remove(), 1000);
    }, 250);
  }

  // ------------------------------------------------------------------ helpers
  private table(): HTMLTableElement | null {
    if (this.tableId) return document.getElementById(this.tableId) as HTMLTableElement | null;
    const card = this.host.nativeElement.closest('mat-card, .mat-mdc-card');
    let t = card?.querySelector('table') as HTMLTableElement | null;
    // toolbar card and table card are separate in some pages: look at the next card
    let next = card?.nextElementSibling;
    while (!t && next) {
      t = next.querySelector('table');
      next = next.nextElementSibling;
    }
    return t;
  }

  /** Header + data rows as text, without action / image columns. */
  private rows(): string[][] | null {
    const t = this.table();
    const headCells = t ? Array.from(t.querySelectorAll('thead tr:first-child th, tr.mat-mdc-header-row th')) : [];
    const dataRows = t ? Array.from(t.querySelectorAll('tbody tr')).filter((r) => !r.classList.contains('ess-detail-row') && r.querySelectorAll('td').length > 1) : [];
    if (!t || !dataRows.length) {
      this.alert.info('tableTools.nothingToExport');
      return null;
    }
    const skip = new Set<number>();
    const isSkipped = (el: Element) =>
      /\b(mat-column-(actions?|image|attachment|photo|select)|actions|ess-actions)\b/.test(el.className) ||
      (!!el.querySelector('img, button, a.img-action') && !(el.textContent ?? '').trim());
    headCells.forEach((h, i) => {
      if (isSkipped(h) || !(h.textContent ?? '').trim()) skip.add(i);
    });
    const text = (el: Element) => ((el as HTMLElement).innerText ?? el.textContent ?? '').replace(/\s*\n\s*/g, '\n').trim();
    const head = headCells.map(text).filter((_, i) => !skip.has(i));
    const body = dataRows.map((r) =>
      Array.from(r.querySelectorAll('td'))
        .filter((_, i) => !skip.has(i))
        .map(text)
    );
    return [head, ...body];
  }

  private name(): string {
    if (this.fileName) return this.fileName;
    const active = document.querySelector('.snav-item.active .snav-label')?.textContent?.trim();
    const date = new Date().toISOString().slice(0, 10);
    return `${active || 'export'} ${date}`;
  }

  private download(blob: Blob, name: string): void {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 0);
  }
}
