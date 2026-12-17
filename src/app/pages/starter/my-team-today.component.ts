import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { DashboardController } from 'src/base/APIs/DashboardController';
import { HttpService } from 'src/base/services/http.service';

interface TeamPerson {
  userId: number;
  name?: string;
  code?: string;
  managerName?: string;
  status: 'Present' | 'NotCheckedIn' | 'OnLeave' | 'OffDay';
  checkIn?: string;
  checkOut?: string;
}

interface TeamLeave {
  userId: number;
  name?: string;
  leaveType?: string;
  fromDate: string;
  toDate: string;
  approved: boolean;
}

interface TeamToday {
  hasTeam: boolean;
  date: string;
  total: number;
  present: number;
  notCheckedIn: number;
  onLeave: number;
  offDay: number;
  people: TeamPerson[];
  upcomingLeaves: TeamLeave[];
}

type Tab = 'NotCheckedIn' | 'Present' | 'OnLeave';

/**
 * Home page, managers only: the team today (every level under the manager, or direct reports), who has not
 * checked in yet, who is on leave, and the team's leaves of the next 7 days. Hidden for users without a team.
 */
@Component({
  selector: 'app-my-team-today',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, TablerIconsModule],
  template: `
    <section class="tt" *ngIf="data?.hasTeam" [attr.aria-label]="'myTeamToday.title' | translate">
      <div class="tt-head">
        <h3>{{ 'myTeamToday.title' | translate }}</h3>
        <label class="tt-direct">
          <input type="checkbox" [checked]="directOnly" (change)="toggleDirect()" />
          {{ 'myTeamToday.directOnly' | translate }}
        </label>
        <a class="tt-link" routerLink="/team/team-attendance">{{ 'myTeamToday.history' | translate }}</a>
      </div>

      <div class="tt-stats" role="tablist">
        <button type="button" role="tab" class="tt-stat warn" [class.on]="tab === 'NotCheckedIn'" [attr.aria-selected]="tab === 'NotCheckedIn'" (click)="tab = 'NotCheckedIn'">
          <span class="n">{{ data!.notCheckedIn }}</span><span class="l">{{ 'myTeamToday.notCheckedIn' | translate }}</span>
        </button>
        <button type="button" role="tab" class="tt-stat ok" [class.on]="tab === 'Present'" [attr.aria-selected]="tab === 'Present'" (click)="tab = 'Present'">
          <span class="n">{{ data!.present }}</span><span class="l">{{ 'myTeamToday.present' | translate }}</span>
        </button>
        <button type="button" role="tab" class="tt-stat info" [class.on]="tab === 'OnLeave'" [attr.aria-selected]="tab === 'OnLeave'" (click)="tab = 'OnLeave'">
          <span class="n">{{ data!.onLeave + data!.offDay }}</span><span class="l">{{ 'myTeamToday.away' | translate }}</span>
        </button>
        <div class="tt-total">
          <span class="n">{{ data!.total }}</span><span class="l">{{ 'myTeamToday.total' | translate }}</span>
        </div>
      </div>

      <div class="tt-body">
        <div class="tt-list">
          <div class="tt-row" *ngFor="let p of shown">
            <span class="dot" [ngClass]="p.status"></span>
            <span class="who">
              <b>{{ p.name || '—' }}</b>
              <small>{{ p.code }}<ng-container *ngIf="!directOnly && p.managerName"> · {{ 'myTeamToday.managerOf' | translate: { name: p.managerName } }}</ng-container></small>
            </span>
            <span class="when" *ngIf="p.status === 'Present'" dir="ltr">{{ p.checkIn }}<ng-container *ngIf="p.checkOut"> – {{ p.checkOut }}</ng-container></span>
            <span class="when" *ngIf="p.status === 'OnLeave' || p.status === 'OffDay'">{{ 'myTeamToday.status.' + p.status | translate }}</span>
          </div>
          <div class="tt-empty" *ngIf="!shown.length">{{ 'myTeamToday.empty.' + tab | translate }}</div>
          <button type="button" class="tt-more" *ngIf="filtered.length > limit" (click)="limit = filtered.length">
            {{ 'myTeamToday.showAll' | translate: { count: filtered.length } }}
          </button>
        </div>

        <div class="tt-leaves">
          <h4>{{ 'myTeamToday.upcoming' | translate }}</h4>
          <div class="tt-leave" *ngFor="let l of data!.upcomingLeaves">
            <b>{{ l.name || '—' }}</b>
            <small>{{ l.leaveType }} · <span>{{ l.fromDate | date: 'd MMM' : undefined : lang }}<ng-container *ngIf="l.toDate !== l.fromDate"> – {{ l.toDate | date: 'd MMM' : undefined : lang }}</ng-container></span></small>
            <span class="badge" *ngIf="!l.approved">{{ 'myTeamToday.waiting' | translate }}</span>
          </div>
          <div class="tt-empty" *ngIf="!data!.upcomingLeaves.length">{{ 'myTeamToday.noUpcoming' | translate }}</div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .tt { margin-bottom: 20px; }
      .tt-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px;
        h3 { margin: 0; font-size: 17px; font-weight: 600; } }
      .tt-direct { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--brand-text-muted); cursor: pointer; }
      .tt-link { margin-inline-start: auto; font-size: 13px; color: var(--brand-primary); text-decoration: none; }
      .tt-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 12px; }
      .tt-stat, .tt-total { display: flex; flex-direction: column; align-items: flex-start; padding: 12px 14px; border-radius: 14px;
        background: #fff; border: 1px solid var(--brand-border); font: inherit; color: var(--brand-text); text-align: start; }
      .tt-stat { cursor: pointer; transition: border-color .15s, box-shadow .15s;
        &.on { border-color: var(--brand-primary); box-shadow: 0 0 0 1px var(--brand-primary) inset; }
        &:focus-visible { outline: 2px solid var(--brand-primary); outline-offset: 1px; } }
      .n { font-size: 22px; font-weight: 700; line-height: 1.1; }
      .l { font-size: 13px; color: var(--brand-text-muted); }
      .warn .n { color: var(--brand-warning-dark); }
      .ok .n { color: var(--brand-success); }
      .info .n { color: var(--brand-primary); }
      .tt-body { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; }
      .tt-list, .tt-leaves { background: #fff; border: 1px solid var(--brand-border); border-radius: 14px; padding: 8px 14px; }
      .tt-row { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--brand-border);
        &:last-of-type { border-bottom: 0; } }
      .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: var(--brand-text-subtle);
        &.Present { background: var(--brand-success); } &.NotCheckedIn { background: var(--brand-warning-dark); }
        &.OnLeave, &.OffDay { background: var(--brand-primary); } }
      .who { flex: 1; min-width: 0; display: flex; flex-direction: column; small { color: var(--brand-text-muted); font-size: 12px; } }
      .when { font-size: 13px; color: var(--brand-text-muted); white-space: nowrap; }
      .tt-more { margin: 6px 0; background: none; border: 0; color: var(--brand-primary); cursor: pointer; font: inherit; font-size: 13px; padding: 0; }
      .tt-leaves h4 { margin: 6px 0 8px; font-size: 14px; font-weight: 600; }
      .tt-leave { display: flex; flex-direction: column; padding: 6px 0; border-bottom: 1px solid var(--brand-border); position: relative;
        &:last-of-type { border-bottom: 0; } small { color: var(--brand-text-muted); font-size: 12px; } }
      .badge { position: absolute; inset-inline-end: 0; top: 8px; font-size: 11px; padding: 1px 8px; border-radius: 10px;
        background: var(--brand-secondary-lighter); color: var(--brand-primary); }
      .tt-empty { padding: 12px 0; color: var(--brand-text-muted); font-size: 13px; }
      @media (max-width: 900px) {
        .tt-stats { grid-template-columns: repeat(2, 1fr); }
        .tt-body { grid-template-columns: 1fr; }
      }
    `,
  ],
})
export class MyTeamTodayComponent implements OnInit {
  data: TeamToday | null = null;
  directOnly = false;
  tab: Tab = 'NotCheckedIn';
  limit = 8;

  constructor(private http: HttpService, private translate: TranslateService) {}

  /** dates in the UI language (Arabic month names in Arabic) */
  get lang(): string {
    return this.translate.currentLang === 'en' ? 'en' : 'ar';
  }

  ngOnInit(): void {
    try {
      this.directOnly = localStorage.getItem('myTeamToday.directOnly') === '1';
    } catch {}
    this.load();
  }

  toggleDirect(): void {
    this.directOnly = !this.directOnly;
    try {
      localStorage.setItem('myTeamToday.directOnly', this.directOnly ? '1' : '0');
    } catch {}
    this.load();
  }

  get filtered(): TeamPerson[] {
    const people = this.data?.people ?? [];
    if (this.tab === 'OnLeave') return people.filter((p) => p.status === 'OnLeave' || p.status === 'OffDay');
    return people.filter((p) => p.status === this.tab);
  }

  get shown(): TeamPerson[] {
    return this.filtered.slice(0, this.limit);
  }

  private load(): void {
    this.limit = 8;
    this.http.GET(DashboardController.myTeamToday, [{ key: 'directOnly', value: this.directOnly as any }]).subscribe((res) => {
      this.data = res?.isSuccess ? (res.data as TeamToday) : null;
      // open on what needs attention: not checked in when there are some, else present
      if (this.data && !this.data.notCheckedIn && this.tab === 'NotCheckedIn') this.tab = 'Present';
    });
  }
}
