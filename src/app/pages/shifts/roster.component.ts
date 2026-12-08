import { Component, OnInit } from '@angular/core';
import { ShiftRotationController } from 'src/base/APIs/ShiftRotationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { RosterRow, ShiftRotation, addDays, day, textOn, ymd } from './shifts.models';

/** /shifts/roster — shifts per employee per day (HR: everyone, manager: own team). */
@Component({
  selector: 'app-shift-roster',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="ts-toolbar">
          <div class="month-nav">
            <button mat-icon-button type="button" (click)="move(-1)" [matTooltip]="'shifts.roster.prev' | translate"><mat-icon class="flip-rtl">chevron_left</mat-icon></button>
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="month-field">
              <mat-label>{{ 'shifts.roster.from' | translate }}</mat-label>
              <input matInput type="date" [(ngModel)]="from" (change)="load()" />
            </mat-form-field>
            <button mat-icon-button type="button" (click)="move(1)" [matTooltip]="'shifts.roster.next' | translate"><mat-icon class="flip-rtl">chevron_right</mat-icon></button>
          </div>
          <mat-button-toggle-group [(ngModel)]="span" (change)="load()" class="span-toggle">
            <mat-button-toggle [value]="7">{{ 'shifts.roster.week' | translate }}</mat-button-toggle>
            <mat-button-toggle [value]="14">{{ 'shifts.roster.twoWeeks' | translate }}</mat-button-toggle>
            <mat-button-toggle [value]="28">{{ 'shifts.roster.fourWeeks' | translate }}</mat-button-toggle>
          </mat-button-toggle-group>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="status-field" *ngIf="rotations.length">
            <mat-label>{{ 'shifts.assign.rotation' | translate }}</mat-label>
            <mat-select [(ngModel)]="rotationId" (selectionChange)="load()">
              <mat-option [value]="null">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let r of rotations" [value]="r.id">{{ r.name }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="search-field">
            <mat-label>{{ 'timesheet.search' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

        <div class="roster-wrap" *ngIf="visible.length">
          <table class="roster">
            <thead>
              <tr>
                <th class="sticky">{{ 'timesheet.col.employee' | translate }}</th>
                <th *ngFor="let d of dates" [class.weekend]="isWeekend(d)" [class.today]="d === today">
                  <div class="dow">{{ d | date: 'EEE' }}</div>
                  <div dir="ltr">{{ d | date: 'dd/MM' }}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of visible">
                <td class="sticky">
                  <div class="worker">{{ r.workerName }}</div>
                  <small class="muted-text">{{ r.workerCode }}<ng-container *ngIf="r.rotationName"> · {{ r.rotationName }}</ng-container></small>
                </td>
                <td *ngFor="let c of r.days" [class.today]="day(c.date) === today">
                  <div class="cell" *ngIf="!c.isOff" [style.background]="c.color || null" [style.color]="textOn(c.color)"
                    [class.plain]="!c.color" [class.night]="c.isNight" [matTooltip]="c.shift || ''">
                    <span class="code">{{ c.code || (c.shift ? c.shift.substring(0, 5) : '') }}</span>
                    <mat-icon *ngIf="c.isNight" class="moon">dark_mode</mat-icon>
                  </div>
                  <div class="cell off" *ngIf="c.isOff">{{ 'shifts.off' | translate }}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="empty" *ngIf="!loading && !visible.length">{{ 'shifts.roster.empty' | translate }}</div>
        <div class="muted-text m-t-12 legend">{{ 'shifts.roster.legend' | translate }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./shifts.scss'],
})
export class RosterComponent implements OnInit {
  from = ymd(new Date());
  span = 14;
  rotationId: number | null = null;
  search = '';
  rows: RosterRow[] = [];
  rotations: ShiftRotation[] = [];
  loading = false;
  readonly today = ymd(new Date());
  textOn = textOn;
  day = day;

  constructor(private http: HttpService, private alert: AlertService) {}

  get dates(): string[] {
    return Array.from({ length: this.span }, (_, i) => addDays(this.from, i));
  }

  get visible(): RosterRow[] {
    const s = this.search.trim().toLowerCase();
    return !s ? this.rows : this.rows.filter((r) => `${r.workerName} ${r.workerCode} ${r.rotationName}`.toLowerCase().includes(s));
  }

  ngOnInit(): void {
    this.http.GET(ShiftRotationController.rotations).subscribe((r) => (this.rotations = r.isSuccess && Array.isArray(r.data) ? r.data : []));
    this.load();
  }

  isWeekend(d: string): boolean {
    const w = new Date(d + 'T00:00:00').getDay();
    return w === 5 || w === 6;
  }

  move(dir: number): void {
    this.from = addDays(this.from, dir * this.span);
    this.load();
  }

  load(): void {
    if (!this.from) return;
    const params: any[] = [
      { key: 'from', value: this.from },
      { key: 'to', value: addDays(this.from, this.span - 1) },
    ];
    if (this.rotationId) params.push({ key: 'rotationId', value: this.rotationId });
    this.loading = true;
    this.http.GET(ShiftRotationController.roster, params).subscribe((res) => {
      this.loading = false;
      this.rows = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      if (!res.isSuccess) this.alert.fromResponse(res);
    });
  }
}
