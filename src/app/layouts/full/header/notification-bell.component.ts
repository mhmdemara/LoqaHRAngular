import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { interval } from 'rxjs';
import { NotificationController } from 'src/base/APIs/NotificationController';
import { HttpService } from 'src/base/services/http.service';

interface InboxItem {
  id: number;
  title: string;
  description?: string;
  isViewed: boolean;
  type?: string;
  createdAt: string;
}

/** Where a notification type opens (the rest only get marked read). */
const ROUTES: Record<string, string> = {
  Workflow: '/request-management/pending-requests-list',
  LeaveApproval: '/request-management/pending-requests-list',
  ExpenseApproval: '/request-management/pending-requests-list',
  Leave: '/leave-management/leave-requests',
  Attendance: '/attendance',
  Evaluation360: '/evaluation/my-evaluations',
  Recruitment: '/recruitment/my-interviews',
};

/**
 * The bell in the header: unread count (refreshed every minute and when opened), the latest notifications,
 * "mark all read", and a click opens the matching screen.
 */
@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, MatBadgeModule, MatButtonModule, MatMenuModule, MatTooltipModule, TranslateModule, TablerIconsModule],
  template: `
    <button mat-icon-button class="nb-btn" [matMenuTriggerFor]="menu" (menuOpened)="load()"
      [attr.aria-label]="'notifications.title' | translate" [matTooltip]="'notifications.title' | translate">
      <span [matBadge]="unread > 99 ? '99+' : unread" [matBadgeHidden]="!unread" matBadgeColor="warn" matBadgeSize="small" aria-hidden="false"
        [attr.aria-label]="unread ? ('notifications.unread' | translate: { count: unread }) : null">
        <i-tabler name="bell" class="icon-20 d-flex"></i-tabler>
      </span>
    </button>
    <mat-menu #menu="matMenu" class="nb-menu cardWithShadow" xPosition="before">
      <div class="nb-head" (click)="$event.stopPropagation()">
        <b>{{ 'notifications.title' | translate }}</b>
        <button type="button" class="nb-all" *ngIf="unread" (click)="markAll()">{{ 'notifications.markAll' | translate }}</button>
      </div>
      <div class="nb-list">
        <button mat-menu-item class="nb-item" *ngFor="let n of items" [class.unread]="!n.isViewed" (click)="open(n)">
          <span class="nb-dot" *ngIf="!n.isViewed"></span>
          <span class="nb-text">
            <span class="nb-title">{{ n.title }}</span>
            <span class="nb-desc" *ngIf="n.description">{{ n.description }}</span>
            <span class="nb-time">{{ n.createdAt | date: 'd MMM, HH:mm' : undefined : lang }}</span>
          </span>
        </button>
        <div class="nb-empty" *ngIf="loaded && !items.length">{{ 'notifications.empty' | translate }}</div>
      </div>
    </mat-menu>
  `,
  // the menu panel lives in an overlay: plain (prefixed) styles so they reach it
  encapsulation: ViewEncapsulation.None,
  styles: [
    `
      .nb-btn { margin-inline-end: 4px; }
      .nb-menu.mat-mdc-menu-panel { width: 360px; max-width: 92vw; }
      .nb-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; border-bottom: 1px solid var(--brand-border); }
      .nb-all { background: none; border: 0; color: var(--brand-primary); cursor: pointer; font: inherit; font-size: 13px; padding: 0; }
      .nb-list { max-height: 420px; overflow-y: auto; }
      .nb-item.mat-mdc-menu-item { height: auto; min-height: 56px; padding: 10px 16px; align-items: flex-start; white-space: normal; }
      .nb-item .mat-mdc-menu-item-text { display: flex; gap: 10px; width: 100%; }
      .nb-item.unread { background: color-mix(in srgb, var(--brand-primary) 7%, transparent); }
      .nb-item + .nb-item { border-top: 1px solid var(--brand-border); }
      .nb-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--brand-primary); margin-top: 7px; flex-shrink: 0; }
      .nb-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .nb-title { font-weight: 600; font-size: 14px; }
      .nb-desc { font-size: 13px; color: var(--brand-text-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .nb-time { font-size: 12px; color: var(--brand-text-subtle); }
      .nb-empty { padding: 24px 16px; text-align: center; color: var(--brand-text-muted); font-size: 14px; }
    `,
  ],
})
export class NotificationBellComponent implements OnInit {
  unread = 0;
  items: InboxItem[] = [];
  loaded = false;
  private destroyRef = inject(DestroyRef);

  constructor(private http: HttpService, private router: Router, private translate: TranslateService) {}

  get lang(): string {
    return this.translate.currentLang === 'en' ? 'en' : 'ar';
  }

  ngOnInit(): void {
    this.refreshCount();
    interval(60_000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.refreshCount());
  }

  load(): void {
    this.http.GET(NotificationController.inbox, [{ key: 'pageSize', value: 15 as any }]).subscribe((res) => {
      this.loaded = true;
      if (!res?.isSuccess) return;
      this.items = Array.isArray(res.data) ? res.data : [];
      const n = Number(res.message);
      if (!Number.isNaN(n)) this.unread = n;
    });
  }

  open(n: InboxItem): void {
    if (!n.isViewed) {
      n.isViewed = true;
      this.unread = Math.max(0, this.unread - 1);
      this.http.POST(NotificationController.markRead, { ids: [n.id] }).subscribe();
    }
    const route = n.type ? ROUTES[n.type] : undefined;
    if (route) this.router.navigateByUrl(route);
  }

  markAll(): void {
    this.items.forEach((i) => (i.isViewed = true));
    this.unread = 0;
    this.http.POST(NotificationController.markRead, { all: true }).subscribe();
  }

  private refreshCount(): void {
    this.http.GET(NotificationController.unreadCount).subscribe((res) => {
      if (res?.isSuccess && typeof res.data === 'number') this.unread = res.data;
    });
  }
}
