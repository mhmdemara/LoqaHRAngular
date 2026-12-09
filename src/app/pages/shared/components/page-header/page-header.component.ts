import { Component, Input, OnInit } from '@angular/core';
import { NavCatalogService } from 'src/app/services/layout/nav-catalog.service';

/**
 * Page title + breadcrumb taken from the side menu entry of the current page, so the title is
 * always the same text as the menu (one translation, no duplicated keys).
 *   <app-page-header></app-page-header>
 *   <app-page-header titleKey="..." subtitleKey="..."><button ...>Add</button></app-page-header>
 */
@Component({
  selector: 'app-page-header',
  template: `
    <div class="ess-page-header">
      <div>
        <div class="ess-breadcrumb" *ngIf="sectionKey">{{ sectionKey | translate }}</div>
        <h2 class="ess-page-title">{{ (titleKey || itemKey) | translate }}</h2>
        <div class="ess-page-subtitle" *ngIf="subtitleKey">{{ subtitleKey | translate }}</div>
      </div>
      <div class="ess-page-actions"><ng-content></ng-content></div>
    </div>
  `,
})
export class PageHeaderComponent implements OnInit {
  @Input() titleKey?: string;
  @Input() subtitleKey?: string;

  itemKey = '';
  sectionKey = '';

  constructor(private catalog: NavCatalogService) {}

  ngOnInit(): void {
    // the most specific page of the current url; a page in two sections (e.g. recruitment + my team)
    // takes the role section the user has
    const page = this.catalog.current();
    if (!page) return;
    this.itemKey = 'nav.items.' + page.label;
    this.sectionKey = page.hub ? 'nav.items.' + (page.hub === 'settings' ? 'settingsHub' : 'hrRequestsHub') : page.sectionKey;
    if (page.group && !page.hub) {
      // tab group: breadcrumb = the group's name
      this.sectionKey = 'nav.groups.' + page.group;
    }
  }
}
