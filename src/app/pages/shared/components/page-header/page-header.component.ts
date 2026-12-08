import { Component, Input, OnInit } from '@angular/core';
import { IsActiveMatchOptions, Router } from '@angular/router';
import { navSections } from 'src/app/layouts/full/sidebar/sidebar-data';
import { AuthService } from 'src/app/services/business/auth.service';

const MATCH: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };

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

  constructor(private router: Router, private auth: AuthService) {}

  ngOnInit(): void {
    // a page can be in two sections (e.g. recruitment + my team): prefer the role section the user has
    const can = (roles?: string[]) => !roles?.length || this.auth.checkIfRoleExists(roles);
    const ordered = [...navSections.filter((s) => s.roles?.length && can(s.roles)), ...navSections.filter((s) => !s.roles?.length)];
    for (const s of ordered) {
      const item = s.items.find((i) => this.router.isActive(i.route, MATCH));
      if (item) {
        this.itemKey = 'nav.items.' + item.label;
        this.sectionKey = s.noCaption ? '' : 'nav.sections.' + s.id;
        return;
      }
    }
  }
}
