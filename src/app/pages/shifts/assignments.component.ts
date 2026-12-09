import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { ShiftRotationController } from 'src/base/APIs/ShiftRotationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AssignmentDialogComponent } from './assignment-dialog.component';
import { ShiftAssignment, ShiftRotation, ShiftTemplate } from './shifts.models';

/** /shifts/assignments — who is on which rotation, from when to when. */
@Component({
  selector: 'app-shift-assignments',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="ts-toolbar">
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="status-field">
            <mat-label>{{ 'shifts.assign.rotation' | translate }}</mat-label>
            <mat-select [(ngModel)]="rotationId" (selectionChange)="loadAssignments()">
              <mat-option [value]="null">{{ 'timesheet.all' | translate }}</mat-option>
              <mat-option *ngFor="let r of rotations" [value]="r.id">{{ r.name }}</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="search-field">
            <mat-label>{{ 'timesheet.search' | translate }}</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>
          <mat-slide-toggle [(ngModel)]="activeOnly" (change)="loadAssignments()" color="primary">{{ 'shifts.assign.activeOnly' | translate }}</mat-slide-toggle>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" type="button" (click)="edit()" [disabled]="!hasActiveRotation">
            <mat-icon>group_add</mat-icon>{{ 'shifts.assign.add' | translate }}
          </button>
        </div>
        <div class="ess-note m-b-12" *ngIf="!loading && !hasActiveRotation">{{ 'shifts.assign.needRotation' | translate }}</div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

        <div class="table-responsive">
          <table mat-table [dataSource]="visible" class="w-100" [hidden]="!visible.length">
            <ng-container matColumnDef="worker">
              <th mat-header-cell *matHeaderCellDef>{{ 'timesheet.col.employee' | translate }}</th>
              <td mat-cell *matCellDef="let a">
                <div class="worker">{{ a.workerName }}</div>
                <small class="muted-text">{{ a.workerCode }}<ng-container *ngIf="a.departmentCode"> · {{ a.departmentCode }}</ng-container></small>
              </td>
            </ng-container>
            <ng-container matColumnDef="rotation">
              <th mat-header-cell *matHeaderCellDef>{{ 'shifts.assign.rotation' | translate }}</th>
              <td mat-cell *matCellDef="let a">{{ a.rotationName }} <small class="muted-text">· {{ 'shifts.assign.dayN' | translate: { n: a.startDay } }}</small></td>
            </ng-container>
            <ng-container matColumnDef="from">
              <th mat-header-cell *matHeaderCellDef>{{ 'shifts.assign.from' | translate }}</th>
              <td mat-cell *matCellDef="let a" dir="ltr" class="num">{{ a.startDate | date: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="to">
              <th mat-header-cell *matHeaderCellDef>{{ 'shifts.assign.to' | translate }}</th>
              <td mat-cell *matCellDef="let a" class="num">
                <span dir="ltr" *ngIf="a.endDate">{{ a.endDate | date: 'dd/MM/yyyy' }}</span>
                <span class="muted-text" *ngIf="!a.endDate">{{ 'shifts.assign.openEnded' | translate }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="generated">
              <th mat-header-cell *matHeaderCellDef>{{ 'shifts.assign.generatedUntil' | translate }}</th>
              <td mat-cell *matCellDef="let a" dir="ltr" class="num muted-text">{{ a.generatedUntil | date: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'shifts.status' | translate }}</th>
              <td mat-cell *matCellDef="let a"><span class="ess-chip" [class.muted]="!a.isActive">{{ (a.isActive ? 'shifts.active' : 'shifts.ended') | translate }}</span></td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let a" class="nowrap">
                <button mat-icon-button type="button" (click)="edit(a)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button type="button" *ngIf="a.isActive" (click)="end(a)" [matTooltip]="'shifts.assign.end' | translate"><mat-icon>event_busy</mat-icon></button>
                <button mat-icon-button type="button" (click)="remove(a)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        </div>
        <div class="empty" *ngIf="!loading && !visible.length">{{ 'shifts.assign.empty' | translate }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./shifts.scss'],
})
export class ShiftAssignmentsComponent implements OnInit {
  rows: ShiftAssignment[] = [];
  rotations: ShiftRotation[] = [];
  templates: ShiftTemplate[] = [];
  rotationId: number | null = null;
  activeOnly = true;
  search = '';
  loading = false;
  readonly cols = ['worker', 'rotation', 'from', 'to', 'generated', 'status', 'actions'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  get hasActiveRotation(): boolean {
    return this.rotations.some((r) => r.isActive);
  }

  get visible(): ShiftAssignment[] {
    const s = this.search.trim().toLowerCase();
    return !s ? this.rows : this.rows.filter((r) => `${r.workerName} ${r.workerCode} ${r.departmentCode}`.toLowerCase().includes(s));
  }

  ngOnInit(): void {
    forkJoin([this.http.GET(ShiftRotationController.rotations), this.http.GET(ShiftRotationController.templates)]).subscribe(([r, t]) => {
      this.rotations = r.isSuccess && Array.isArray(r.data) ? r.data : [];
      this.templates = t.isSuccess && Array.isArray(t.data) ? t.data : [];
    });
    this.loadAssignments();
  }

  loadAssignments(): void {
    const params: any[] = [{ key: 'activeOnly', value: this.activeOnly }];
    if (this.rotationId) params.push({ key: 'rotationId', value: this.rotationId });
    this.loading = true;
    this.http.GET(ShiftRotationController.assignments, params).subscribe((res) => {
      this.loading = false;
      this.rows = res.isSuccess && Array.isArray(res.data) ? res.data : [];
    });
  }

  edit(a?: ShiftAssignment): void {
    this.dialog
      .open(AssignmentDialogComponent, { data: { assignment: a ?? null, rotations: this.rotations, templates: this.templates }, width: '720px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.loadAssignments());
  }

  async end(a: ShiftAssignment): Promise<void> {
    if (!(await this.alert.confirm('shifts.assign.confirmEnd', { name: a.workerName }))) return;
    this.http.POST(ShiftRotationController.endAssignment, { id: a.id, endDate: null }).subscribe((res) => this.alert.fromResponse(res) && this.loadAssignments());
  }

  async remove(a: ShiftAssignment): Promise<void> {
    if (!(await this.alert.confirm('shifts.assign.confirmDelete', { name: a.workerName }, 'actions.delete', true))) return;
    this.http.POST(ShiftRotationController.deleteAssignment, a.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.loadAssignments());
  }
}
