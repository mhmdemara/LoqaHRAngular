import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { PerformanceController } from 'src/base/APIs/PerformanceController';
import { TalentController } from 'src/base/APIs/TalentController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { HttpService } from 'src/base/services/http.service';
import { JobProfile, PerfPerson, listOf, withDetails } from '../performance/performance.models';
import { CRITICALITY, CriticalPosition, LEVELS, READINESS, Successor, SuccessionSummary, SuccessorSuggestion, boxTone } from './talent.models';

const HR_ROLES = [RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin];

/** /talent/succession — critical positions and their successors (managers: positions of their team, nominations). */
@Component({
  selector: 'app-succession',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="tiles" *ngIf="sum">
          <div class="tile"><span class="v">{{ sum.positions }}</span><span class="l">{{ 'talent.criticalPositions' | translate }}</span></div>
          <div class="tile" [class.t-success]="sum.coverage >= 80" [class.t-warning]="sum.coverage < 80">
            <span class="v" dir="ltr">{{ sum.coverage | number: '1.0-0' }}%</span><span class="l">{{ 'talent.coverage' | translate }}</span>
          </div>
          <div class="tile t-danger"><span class="v">{{ sum.withoutSuccessor }}</span><span class="l">{{ 'talent.withoutSuccessor' | translate }}</span></div>
          <div class="tile t-warning" *ngIf="isHr"><span class="v">{{ sum.proposedToApprove }}</span><span class="l">{{ 'talent.toApprove' | translate }}</span></div>
        </div>
        <div class="rec-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="f-lg">
            <mat-label>{{ 'talent.searchPosition' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <mat-checkbox [(ngModel)]="uncoveredOnly">{{ 'talent.uncoveredOnly' | translate }}</mat-checkbox>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" *ngIf="isHr" (click)="edit(null)"><mat-icon>add</mat-icon>{{ 'talent.addPosition' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <div class="cards" *ngIf="shown.length; else none">
          <div class="card" *ngFor="let p of shown" [style.opacity]="p.isActive ? 1 : 0.6">
            <div class="c-top">
              <span class="c-title">{{ p.jobTitle }}</span>
              <span class="pst" [ngClass]="p.isCovered ? 'ok' : 'bad'">{{ (p.isCovered ? 'talent.covered' : 'talent.notCovered') | translate }}</span>
            </div>
            <div class="c-meta">
              {{ p.departmentName || '—' }} · {{ ('talent.criticality.' + p.criticality) | translate }} · {{ 'talent.vacancyRisk' | translate }}: {{ ('talent.level.' + p.vacancyRisk) | translate }}
            </div>
            <div class="c-meta">{{ 'talent.incumbent' | translate }}: {{ p.incumbentName || '—' }}</div>
            <div class="c-meta pre" *ngIf="p.notes">{{ p.notes }}</div>
            <div class="succ">
              <div class="succ-row" *ngFor="let s of p.successors">
                <b>{{ s.employee.name }}</b>
                <span class="pst" [ngClass]="s.readiness === 'ReadyNow' ? 'ok' : s.readiness === 'OneYear' ? 'info' : 'warn'">{{ ('talent.readiness.' + s.readiness) | translate }}</span>
                <span class="pst warn" *ngIf="s.status === 'Proposed'">{{ 'talent.proposed' | translate }}</span>
                <span class="box-pill" [ngClass]="tone(s.box)" *ngIf="s.box" [title]="('talent.box.' + s.box) | translate">{{ s.box }}</span>
                <small class="muted-text" *ngIf="s.competencyFit != null">{{ 'talent.fit' | translate }} {{ s.competencyFit }}%</small>
                <span class="spacer"></span>
                <button mat-button *ngIf="isHr && s.status === 'Proposed'" (click)="approve(s)">{{ 'actions.approve' | translate }}</button>
                <button mat-icon-button color="warn" *ngIf="s.canRemove" (click)="removeSuccessor(p, s)"><mat-icon>close</mat-icon></button>
              </div>
              <div class="muted-text small" *ngIf="!p.successors.length">{{ 'talent.noSuccessors' | translate }}</div>
            </div>
            <div class="c-actions">
              <button mat-stroked-button *ngIf="p.isActive" (click)="nominate(p)"><mat-icon>person_add</mat-icon>{{ 'talent.nominate' | translate }}</button>
              <ng-container *ngIf="isHr">
                <button mat-button (click)="edit(p)">{{ 'actions.edit' | translate }}</button>
                <button mat-button color="warn" (click)="remove(p)">{{ 'actions.delete' | translate }}</button>
              </ng-container>
            </div>
          </div>
        </div>
        <ng-template #none><div class="empty" *ngIf="!loading">{{ 'talent.noPositions' | translate }}</div></ng-template>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./talent.scss'],
})
export class SuccessionComponent implements OnInit {
  sum: SuccessionSummary | null = null;
  loading = false;
  isHr = false;
  search = '';
  uncoveredOnly = false;
  tone = boxTone;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists(HR_ROLES);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(TalentController.succession).subscribe((res) => {
      this.loading = false;
      if (res?.isSuccess) this.sum = res.data;
    });
  }

  get shown(): CriticalPosition[] {
    const s = this.search.trim().toLowerCase();
    return (this.sum?.items ?? []).filter(
      (p) => (!s || p.jobTitle.toLowerCase().includes(s) || (p.incumbentName ?? '').toLowerCase().includes(s)) && (!this.uncoveredOnly || !p.isCovered),
    );
  }

  edit(p: CriticalPosition | null): void {
    this.dialog.open(PositionDialogComponent, { width: '600px', data: p }).afterClosed().subscribe((ok) => ok && this.load());
  }

  nominate(p: CriticalPosition): void {
    this.dialog.open(NominateDialogComponent, { width: '640px', data: { position: p, isHr: this.isHr } }).afterClosed().subscribe((ok) => ok && this.load());
  }

  async remove(p: CriticalPosition): Promise<void> {
    if (!(await this.alert.confirm('talent.confirmDeletePosition', { name: p.jobTitle }, 'actions.delete', true))) return;
    this.http.POST(TalentController.deletePosition, p.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }

  approve(s: Successor): void {
    this.http.POST(TalentController.approveSuccessor, s.id).subscribe((res) => this.alert.fromResponse(res, 'shared.savedSuccessfully') && this.load());
  }

  async removeSuccessor(p: CriticalPosition, s: Successor): Promise<void> {
    if (!(await this.alert.confirm('talent.confirmRemoveSuccessor', { name: s.employee.name, job: p.jobTitle }, 'actions.delete', true))) return;
    this.http.POST(TalentController.removeSuccessor, s.id).subscribe((res) => this.alert.fromResponse(res) && this.load());
  }
}

/** Add / edit a critical position (HR). */
@Component({
  selector: 'app-position-dialog',
  template: `
    <h2 mat-dialog-title>{{ (data ? 'talent.editPosition' : 'talent.addPosition') | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.jobPosition' | translate }}</mat-label>
        <mat-select [(ngModel)]="m.jobPositionId" required>
          <mat-option *ngFor="let j of jobs" [value]="j.jobPositionId">{{ j.title }}<small class="muted-text" *ngIf="j.departmentName"> · {{ j.departmentName }}</small></mat-option>
        </mat-select>
      </mat-form-field>
      <div class="m-b-12">
        <div class="muted-text small" *ngIf="data?.incumbentName && !changeIncumbent">
          {{ 'talent.incumbent' | translate }}: <b>{{ data?.incumbentName }}</b> <button mat-button (click)="changeIncumbent = true">{{ 'actions.edit' | translate }}</button>
        </div>
        <app-perf-person-picker *ngIf="!data?.incumbentName || changeIncumbent" label="talent.incumbent" (picked)="m.incumbentUserId = $event?.id ?? null"></app-perf-person-picker>
      </div>
      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.criticalityLabel' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.criticality">
            <mat-option *ngFor="let c of criticality" [value]="c">{{ ('talent.criticality.' + c) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'talent.vacancyRisk' | translate }}</mat-label>
          <mat-select [(ngModel)]="m.vacancyRisk">
            <mat-option *ngFor="let l of levels" [value]="l">{{ ('talent.level.' + l) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.notes' | translate }}</mat-label>
        <textarea matInput rows="3" [(ngModel)]="m.notes" maxlength="1000"></textarea>
      </mat-form-field>
      <mat-slide-toggle [(ngModel)]="m.isActive">{{ 'talent.active' | translate }}</mat-slide-toggle>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!m.jobPositionId || saving" (click)="save()">{{ 'actions.save' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./talent.scss'],
})
export class PositionDialogComponent implements OnInit {
  m: any;
  jobs: JobProfile[] = [];
  criticality = CRITICALITY;
  levels = LEVELS;
  changeIncumbent = false;
  saving = false;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<PositionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: CriticalPosition | null) {
    this.m = data
      ? { id: data.id, jobPositionId: data.jobPositionId, incumbentUserId: data.incumbentUserId ?? null, criticality: data.criticality,
          vacancyRisk: data.vacancyRisk, notes: data.notes ?? '', isActive: data.isActive }
      : { id: 0, jobPositionId: null, incumbentUserId: null, criticality: 'High', vacancyRisk: 'Medium', notes: '', isActive: true };
  }

  ngOnInit(): void {
    this.http.GET(PerformanceController.jobProfiles).subscribe((r) => (this.jobs = listOf<JobProfile>(r)));
  }

  save(): void {
    this.saving = true;
    this.http.POST(TalentController.savePosition, this.m).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(res), 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}

/** Nominate a successor: suggestions (box / competency fit) or any employee of my scope. */
@Component({
  selector: 'app-nominate-dialog',
  template: `
    <h2 mat-dialog-title>{{ 'talent.nominateFor' | translate: { job: data.position.jobTitle } }}</h2>
    <mat-dialog-content class="rec-form">
      <div class="ess-note m-b-12" *ngIf="!data.isHr">{{ 'talent.nominateHint' | translate }}</div>
      <div class="section-label">{{ 'talent.suggestions' | translate }}</div>
      <table class="lines m-b-12" *ngIf="suggestions.length; else noSug">
        <tbody>
          <tr *ngFor="let s of suggestions" [style.background]="picked?.id === s.employee.id ? 'var(--brand-hover)' : ''">
            <td><b>{{ s.employee.name }}</b> <small class="muted-text">{{ s.employee.jobName }}</small></td>
            <td><span class="box-pill" [ngClass]="tone(s.box)" *ngIf="s.box">{{ s.box }}</span></td>
            <td class="small">{{ s.competencyFit != null ? ('talent.fit' | translate) + ' ' + s.competencyFit + '%' : '' }}</td>
            <td class="act"><button mat-button (click)="picked = s.employee">{{ 'talent.choose' | translate }}</button></td>
          </tr>
        </tbody>
      </table>
      <ng-template #noSug><div class="muted-text small m-b-12">{{ 'talent.noSuggestions' | translate }}</div></ng-template>
      <app-perf-person-picker label="talent.orPick" (picked)="picked = $event"></app-perf-person-picker>
      <div class="m-t-12 m-b-12" *ngIf="picked">{{ 'talent.selected' | translate }}: <b>{{ picked.name }}</b></div>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.readinessLabel' | translate }}</mat-label>
        <mat-select [(ngModel)]="readiness">
          <mat-option *ngFor="let r of readinessList" [value]="r">{{ ('talent.readiness.' + r) | translate }}</mat-option>
        </mat-select>
      </mat-form-field>
      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ 'talent.notes' | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="notes" maxlength="1000"></textarea>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button color="primary" [disabled]="!picked || saving" (click)="save()">{{ (data.isHr ? 'talent.addSuccessor' : 'talent.propose') | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./talent.scss'],
})
export class NominateDialogComponent implements OnInit {
  suggestions: SuccessorSuggestion[] = [];
  picked: PerfPerson | null = null;
  readiness = 'OneYear';
  readinessList = READINESS;
  notes = '';
  saving = false;
  tone = boxTone;

  constructor(private http: HttpService, private alert: AlertService, private ref: MatDialogRef<NominateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { position: CriticalPosition; isHr: boolean }) {}

  ngOnInit(): void {
    this.http.GET(TalentController.suggestions, [{ key: 'positionId', value: this.data.position.id }]).subscribe((r) => (this.suggestions = listOf(r)));
  }

  save(): void {
    this.saving = true;
    const body = { positionId: this.data.position.id, userId: this.picked!.id, readiness: this.readiness, notes: this.notes };
    this.http.POST(TalentController.nominate, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.ref.close(true);
    });
  }
}
