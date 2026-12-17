import { CommonModule } from '@angular/common';
import { Component, ElementRef, Injectable, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { Subject, Subscription, catchError, debounceTime, distinctUntilChanged, forkJoin, map, switchMap, of } from 'rxjs';
import { REQUEST_TYPES } from 'src/app/pages/ess-requests/ess-requests.config';
import { AuthService } from 'src/app/services/business/auth.service';
import { NavCatalogService, NavPage, normalizeSearch } from 'src/app/services/layout/nav-catalog.service';
import { NavPrefsService } from 'src/app/services/layout/nav-prefs.service';
import { WorkflowDelegationController } from 'src/base/APIs/WorkflowDelegationController';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { AssetController } from 'src/base/APIs/AssetController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { HttpService } from 'src/base/services/http.service';

interface PaletteEntry {
  kind: 'page' | 'action' | 'person' | 'approval' | 'asset';
  /** router state (an approval carries its row to the details page) */
  state?: any;
  icon: string;
  /** already translated */
  label: string;
  hint?: string;
  route: string;
  queryParams?: Record<string, string>;
}

interface PaletteGroup {
  title: string;
  entries: PaletteEntry[];
}

const MAX_PAGES = 8;

/**
 * Quick search (Ctrl+K / ⌘K, or the search button of the top bar): pages, actions ("new leave request") and,
 * for HR, employees by name or number. Arrow keys + Enter, Esc closes.
 */
@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, TranslateModule, TablerIconsModule],
  template: `
    <div class="cp" (keydown)="onKey($event)">
      <div class="cp-input">
        <i-tabler name="search"></i-tabler>
        <input #box type="text" [(ngModel)]="query" (ngModelChange)="search()" [placeholder]="'nav.palette.placeholder' | translate"
          [attr.aria-label]="'nav.palette.placeholder' | translate" autocomplete="off" role="combobox" aria-controls="cp-list" [attr.aria-expanded]="true"
          [attr.aria-activedescendant]="'cp-' + active" />
        <kbd>Esc</kbd>
      </div>
      <div class="cp-list" id="cp-list" role="listbox">
        <ng-container *ngFor="let g of groups">
          <div class="cp-group">{{ g.title }}</div>
          <button type="button" *ngFor="let e of g.entries" class="cp-entry" role="option" [id]="'cp-' + indexOf(e)"
            [class.on]="indexOf(e) === active" [attr.aria-selected]="indexOf(e) === active" (mouseenter)="active = indexOf(e)" (click)="open(e)">
            <span class="cp-icon" [ngClass]="'k-' + e.kind"><i-tabler [name]="e.icon"></i-tabler></span>
            <span class="cp-text">
              <span class="cp-label">{{ e.label }}</span>
              <span class="cp-hint" *ngIf="e.hint">{{ e.hint }}</span>
            </span>
            <i-tabler name="corner-down-left" class="cp-enter" *ngIf="indexOf(e) === active"></i-tabler>
          </button>
        </ng-container>
        <div class="cp-empty" *ngIf="!flat.length && !loadingPeople">{{ 'nav.noResults' | translate }}</div>
        <div class="cp-empty" *ngIf="loadingPeople">{{ 'nav.palette.searchingPeople' | translate }}</div>
      </div>
      <div class="cp-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> {{ 'nav.palette.move' | translate }}</span>
        <span><kbd>Enter</kbd> {{ 'nav.palette.open' | translate }}</span>
        <span><kbd>Ctrl</kbd>+<kbd>K</kbd> {{ 'nav.palette.anywhere' | translate }}</span>
      </div>
    </div>
  `,
  styles: [
    `
      .cp { display: flex; flex-direction: column; max-height: min(70vh, 620px); }
      .cp-input { display: flex; align-items: center; gap: 10px; padding: 14px 18px; border-bottom: 1px solid var(--brand-border);
        i-tabler { width: 20px; height: 20px; color: var(--brand-text-subtle); }
        input { flex: 1; border: 0; outline: none; font: inherit; font-size: 16px; background: transparent; color: var(--brand-text); } }
      .cp-list { overflow-y: auto; padding: 6px 8px 10px; }
      .cp-group { padding: 10px 10px 4px; font-size: 11.5px; font-weight: 600; color: var(--brand-text-subtle); letter-spacing: 0.03em; }
      .cp-entry { width: 100%; display: flex; align-items: center; gap: 12px; padding: 8px 10px; border: 0; border-radius: 10px;
        background: transparent; font: inherit; text-align: start; color: var(--brand-text); cursor: pointer;
        &.on { background: var(--brand-secondary-lighter); } }
      .cp-icon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0;
        background: var(--brand-surface-soft); color: var(--brand-text-muted);
        i-tabler { width: 18px; height: 18px; }
        &.k-action { background: color-mix(in srgb, var(--brand-primary) 12%, transparent); color: var(--brand-primary); }
        &.k-person { background: color-mix(in srgb, var(--brand-warning) 15%, transparent); color: var(--brand-warning); }
        &.k-approval { background: color-mix(in srgb, var(--brand-danger) 12%, transparent); color: var(--brand-danger); }
        &.k-asset { background: var(--brand-secondary-lighter); color: var(--brand-primary); } }
      .cp-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .cp-label { font-size: 14px; }
      .cp-hint { font-size: 12px; color: var(--brand-text-subtle); }
      .cp-enter { width: 16px; height: 16px; color: var(--brand-text-subtle); }
      .cp-empty { padding: 18px 12px; color: var(--brand-text-muted); font-size: 13.5px; }
      .cp-foot { display: flex; gap: 16px; flex-wrap: wrap; padding: 8px 18px; border-top: 1px solid var(--brand-border); font-size: 12px; color: var(--brand-text-muted); }
      kbd { display: inline-block; min-width: 20px; padding: 1px 5px; margin: 0 2px; border: 1px solid var(--brand-border); border-bottom-width: 2px;
        border-radius: 5px; font: inherit; font-size: 11px; text-align: center; background: #fff; color: var(--brand-text-muted); }
    `,
  ],
})
export class CommandPaletteComponent implements OnInit, OnDestroy {
  @ViewChild('box', { static: true }) box!: ElementRef<HTMLInputElement>;
  query = '';
  groups: PaletteGroup[] = [];
  flat: PaletteEntry[] = [];
  active = 0;
  loadingPeople = false;
  private people: PaletteEntry[] = [];
  private approvals: PaletteEntry[] = [];
  private assets: PaletteEntry[] = [];
  private people$ = new Subject<string>();
  private sub?: Subscription;
  private readonly canSearchPeople: boolean;
  private readonly canSearchAssets: boolean;

  constructor(
    private ref: MatDialogRef<CommandPaletteComponent>,
    private router: Router,
    private catalog: NavCatalogService,
    private prefs: NavPrefsService,
    private translate: TranslateService,
    private http: HttpService,
    auth: AuthService
  ) {
    this.canSearchPeople = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
    this.canSearchAssets = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin, RolesEnum.ITSupport]);
  }

  ngOnInit(): void {
    this.sub = this.people$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((q) => {
          this.loadingPeople = q.length >= 2;
          if (q.length < 2) return of(null);
          // people (HR / admin), the approvals waiting for me (everyone) and assets (asset roles), together
          const safe = (o: any) => o.pipe(catchError(() => of(null)));
          return forkJoin({
            people: this.canSearchPeople ? safe(this.http.GET(WorkflowDelegationController.searchUsers, [{ key: 'search', value: q }])) : of(null),
            approvals: safe(this.http.GET(WorkflowApprovalController.pendingForApprove, [
              { key: 'SearchProperty', value: q as any },
              { key: 'PageIndex', value: 1 as any },
              { key: 'PageSize', value: 5 as any },
            ])),
            assets: this.canSearchAssets ? safe(this.http.GET(AssetController.getAll, [
              { key: 'SearchProperty', value: q as any },
              { key: 'PageIndex', value: 1 as any },
              { key: 'PageSize', value: 5 as any },
            ])) : of(null),
          });
        })
      )
      .subscribe((r: any) => {
        this.loadingPeople = false;
        const rows = (x: any): any[] => (x?.isSuccess && Array.isArray(x.data) ? x.data : []);
        const t = (k: string) => this.translate.instant(k);
        this.people = rows(r?.people).slice(0, 6).map((u) => ({
          kind: 'person' as const,
          icon: 'user',
          label: u.name,
          hint: [u.code, u.jobName].filter(Boolean).join(' · '),
          route: '/users/user/' + u.id,
        }));
        this.approvals = rows(r?.approvals).slice(0, 5).map((a) => ({
          kind: 'approval' as const,
          icon: 'checklist',
          label: a.requestDetails?.title || a.requesterUserName || '#' + a.workflowInstance?.targetEntityId,
          hint: [a.requesterUserName, a.workflowInstance?.targetEntity ? t('workflow.targetEntities.' + a.workflowInstance.targetEntity) : ''].filter((x: string) => x && !x.startsWith('workflow.targetEntities.')).join(' · '),
          route: `/request-management/request-details/${a.workflowInstance?.targetEntity}/${a.workflowInstance?.targetEntityId}`,
          state: { data: a },
        }));
        this.assets = rows(r?.assets).slice(0, 5).map((a) => ({
          kind: 'asset' as const,
          icon: 'device-laptop',
          label: a.assetName,
          hint: [a.assetId, a.workerName].filter(Boolean).join(' · '),
          route: '/assets/list',
          queryParams: { q: a.assetId },
        }));
        this.compose();
      });
    this.search();
    setTimeout(() => this.box.nativeElement.focus());
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  indexOf(e: PaletteEntry): number {
    return this.flat.indexOf(e);
  }

  search(): void {
    this.active = 0;
    this.people$.next(this.query.trim());
    if (this.query.trim().length < 2) {
      this.people = [];
      this.approvals = [];
      this.assets = [];
    }
    this.compose();
  }

  onKey(ev: KeyboardEvent): void {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      const n = this.flat.length;
      if (!n) return;
      this.active = (this.active + (ev.key === 'ArrowDown' ? 1 : -1) + n) % n;
      document.getElementById('cp-' + this.active)?.scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      const e = this.flat[this.active];
      if (e) this.open(e);
    }
  }

  open(e: PaletteEntry): void {
    this.ref.close();
    this.router.navigate([e.route], { queryParams: e.queryParams, state: e.state });
  }

  private compose(): void {
    const q = normalizeSearch(this.query);
    const t = (k: string, p?: object) => this.translate.instant(k, p);
    const pageEntry = (p: NavPage): PaletteEntry => ({
      kind: 'page',
      icon: p.icon,
      label: t('nav.items.' + p.label),
      hint: [t('nav.workspaces.' + p.workspace), p.sectionKey ? t(p.sectionKey) : ''].filter(Boolean).join(' · '),
      route: p.route,
    });
    const actions: PaletteEntry[] = REQUEST_TYPES.map((r) => ({
      kind: 'action' as const,
      icon: r.icon,
      label: t('nav.palette.newRequest', { type: t(r.title) }),
      route: '/requests/' + r.key,
      queryParams: { add: '1' },
    }));
    const groups: PaletteGroup[] = [];

    if (!q) {
      const byRoute = (r: string) => this.catalog.pages.find((p) => p.route === r);
      const pinned = [...this.prefs.prefs.favorites, ...this.prefs.prefs.recent]
        .filter((r, i, all) => all.indexOf(r) === i)
        .map(byRoute)
        .filter((p): p is NavPage => !!p)
        .slice(0, MAX_PAGES);
      if (pinned.length) groups.push({ title: t('nav.palette.yourPages'), entries: pinned.map(pageEntry) });
      groups.push({ title: t('nav.palette.actions'), entries: actions.slice(0, 5) });
    } else {
      const seen = new Set<string>();
      const pages = this.catalog.pages
        .filter((p) => {
          const text = normalizeSearch(t('nav.items.' + p.label) + ' ' + (p.keywords ?? ''));
          if (!text.includes(q) || seen.has(p.route)) return false;
          seen.add(p.route);
          return true;
        })
        .slice(0, MAX_PAGES)
        .map(pageEntry);
      const acts = actions.filter((a) => normalizeSearch(a.label).includes(q));
      if (acts.length) groups.push({ title: t('nav.palette.actions'), entries: acts });
      if (pages.length) groups.push({ title: t('nav.palette.pages'), entries: pages });
      if (this.approvals.length) groups.push({ title: t('nav.palette.approvals'), entries: this.approvals });
      if (this.people.length) groups.push({ title: t('nav.palette.people'), entries: this.people });
      if (this.assets.length) groups.push({ title: t('nav.palette.assets'), entries: this.assets });
    }
    this.groups = groups;
    this.flat = groups.flatMap((g) => g.entries);
    if (this.active >= this.flat.length) this.active = 0;
  }
}

/** Opens the quick search once (Ctrl+K pressed twice does not stack dialogs). */
@Injectable({ providedIn: 'root' })
export class CommandPaletteService {
  private ref?: MatDialogRef<CommandPaletteComponent>;

  constructor(private dialog: MatDialog) {}

  open(): void {
    if (this.ref) return;
    this.ref = this.dialog.open(CommandPaletteComponent, {
      width: '640px',
      maxWidth: '94vw',
      position: { top: '10vh' },
      panelClass: 'cp-panel',
      autoFocus: false,
    });
    this.ref.afterClosed().subscribe(() => (this.ref = undefined));
  }
}
