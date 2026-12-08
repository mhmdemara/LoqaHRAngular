import { AfterViewInit, Directive, ElementRef, NgZone, OnDestroy } from '@angular/core';

/**
 * Applied automatically to every mat-table of modules that import SharedModule.
 * Copies each column header into the cells (data-label) so that, on phones (< 600px),
 * the CSS in _ess-modules.scss shows every row as a card: "Label ..... value".
 * Opt out with class="ess-no-cards" (nested tables are skipped).
 */
@Directive({
  selector: 'table[mat-table]:not(.ess-no-cards)',
})
export class ResponsiveTableDirective implements AfterViewInit, OnDestroy {
  private observer?: MutationObserver;
  private scheduled = false;

  constructor(private el: ElementRef<HTMLTableElement>, private zone: NgZone) {}

  ngAfterViewInit(): void {
    const table = this.el.nativeElement;
    if (table.parentElement?.closest('table')) return; // nested detail tables keep the normal layout
    table.classList.add('ess-cards');
    this.zone.runOutsideAngular(() => {
      this.label();
      this.observer = new MutationObserver(() => this.schedule());
      this.observer.observe(table, { childList: true, subtree: true });
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  private schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    requestAnimationFrame(() => {
      this.scheduled = false;
      this.label();
    });
  }

  private label(): void {
    const table = this.el.nativeElement;
    const headers = Array.from(table.querySelectorAll(':scope > thead > tr:first-child > th'));
    const names = headers.map((h) => (h.textContent ?? '').replace(/\s+/g, ' ').trim());
    table.querySelectorAll(':scope > tbody > tr').forEach((row) => {
      Array.from(row.children).forEach((cell, i) => {
        const label = names[i] ?? '';
        if (cell.getAttribute('data-label') !== label) cell.setAttribute('data-label', label);
      });
    });
  }
}
