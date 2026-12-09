import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DepartmentController } from 'src/base/APIs/OrganizationController';
import { EmployeeActionController } from 'src/base/APIs/EmployeeRecordsController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { ActionKind, EmployeeAction, EmployeeJob, Person, TERMINATION_REASONS, list, todayYmd, withDetails } from './records.utils';

/** New promotion / termination / rehire: pick the employee, see his current job, set the change. */
@Component({
  selector: 'app-action-dialog',
  template: `
    <h2 mat-dialog-title>{{ ('records.actions.new.' + kind) | translate }}</h2>
    <mat-dialog-content class="rec-form">
      <mat-button-toggle-group [(ngModel)]="kind" class="m-b-12" *ngIf="data.isHr">
        <mat-button-toggle value="Promotion">{{ 'records.actions.kind.Promotion' | translate }}</mat-button-toggle>
        <mat-button-toggle value="Termination">{{ 'records.actions.kind.Termination' | translate }}</mat-button-toggle>
        <mat-button-toggle value="Rehire">{{ 'records.actions.kind.Rehire' | translate }}</mat-button-toggle>
      </mat-button-toggle-group>
      <app-employee-picker (picked)="pick($event)"></app-employee-picker>

      <div class="current" *ngIf="job">
        <div><span class="muted-text">{{ 'records.actions.jobTitle' | translate }}</span><strong>{{ job.jobTitle || '—' }}</strong></div>
        <div><span class="muted-text">{{ 'records.actions.department' | translate }}</span><strong>{{ job.departmentCode || '—' }}</strong></div>
        <div><span class="muted-text">{{ 'records.actions.manager' | translate }}</span><strong>{{ job.managerName || '—' }}</strong></div>
        <div *ngIf="job.basicSalary != null"><span class="muted-text">{{ 'records.contracts.basic' | translate }}</span><strong dir="ltr">{{ job.basicSalary | number: '1.0-2' }}</strong></div>
        <div><span class="muted-text">{{ 'records.status' | translate }}</span>
          <span class="st" [ngClass]="job.isActive ? 's-cActive' : 's-Expired'">{{ (job.isActive ? 'records.actions.active' : 'records.actions.inactive') | translate }}</span></div>
      </div>
      <div class="ess-note error m-b-12" *ngIf="job && kind !== 'Rehire' && !job.isActive">{{ 'records.actions.notActive' | translate }}</div>
      <div class="ess-note error m-b-12" *ngIf="job && kind === 'Rehire' && job.isActive">{{ 'records.actions.alreadyActive' | translate }}</div>

      <div class="grid-2">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ (kind === 'Termination' ? 'records.actions.lastDay' : 'records.actions.effective') | translate }}</mat-label>
          <input matInput type="date" [(ngModel)]="v.effectiveDate" required />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="kind === 'Termination'">
          <mat-label>{{ 'records.actions.terminationReason' | translate }}</mat-label>
          <mat-select [(ngModel)]="v.terminationReason" required>
            <mat-option *ngFor="let r of reasons" [value]="r">{{ ('records.actions.treason.' + r) | translate }}</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <ng-container *ngIf="kind !== 'Termination'">
        <div class="section-label">{{ 'records.actions.changes' | translate }}</div>
        <div class="grid-2">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.actions.newJobTitle' | translate }}</mat-label>
            <input matInput [(ngModel)]="v.newJobTitle" maxlength="100" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'records.actions.newDepartment' | translate }}</mat-label>
            <mat-select [(ngModel)]="v.newDepartmentCode">
              <mat-option [value]="null">{{ 'records.actions.noChange' | translate }}</mat-option>
              <mat-option *ngFor="let d of departments" [value]="d.code">{{ d.name }} ({{ d.code }})</mat-option>
            </mat-select>
          </mat-form-field>
          <app-employee-picker label="records.actions.newManager" [required]="false" (picked)="manager = $event"></app-employee-picker>
          <mat-form-field appearance="outline" subscriptSizing="dynamic" *ngIf="data.isHr">
            <mat-label>{{ 'records.actions.newSalary' | translate }}</mat-label>
            <input matInput type="number" min="0" [(ngModel)]="v.newBasicSalary" />
          </mat-form-field>
        </div>
      </ng-container>

      <mat-form-field appearance="outline" class="w-100" subscriptSizing="dynamic">
        <mat-label>{{ (kind === 'Termination' ? 'records.actions.detailsRequired' : 'records.actions.reason') | translate }}</mat-label>
        <textarea matInput rows="2" [(ngModel)]="v.reason" maxlength="500"></textarea>
      </mat-form-field>
      <div class="ess-note m-t-12">{{ ('records.actions.note.' + kind) | translate }}</div>
      <div class="ess-note error m-t-12" *ngIf="error">{{ error | translate }}</div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>{{ 'actions.cancel' | translate }}</button>
      <button mat-flat-button [color]="kind === 'Termination' ? 'warn' : 'primary'" type="button" (click)="save()" [disabled]="saving">{{ 'records.probation.send' | translate }}</button>
    </mat-dialog-actions>
  `,
  styleUrls: ['./records.scss'],
})
export class ActionDialogComponent implements OnInit {
  kind: ActionKind = this.data.kind;
  job: EmployeeJob | null = null;
  manager: Person | null = null;
  departments: { code: string; name: string }[] = [];
  reasons = TERMINATION_REASONS;
  saving = false;
  error = '';
  v: any = { effectiveDate: todayYmd(), terminationReason: null, newJobTitle: '', newDepartmentCode: null, newBasicSalary: null, reason: '' };

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private ref: MatDialogRef<ActionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { kind: ActionKind; isHr: boolean }
  ) {}

  ngOnInit(): void {
    this.http.GET(DepartmentController.getall).subscribe((r) => (this.departments = list<any>(r).filter((d) => d.isActive !== false)));
  }

  pick(p: Person | null): void {
    this.job = null;
    if (!p) return;
    this.http.GET(EmployeeActionController.employeeJob, [{ key: 'userId', value: p.id }]).subscribe((r) => {
      if (r.isSuccess) this.job = r.data;
      else this.alert.fromResponse(r);
    });
  }

  save(): void {
    this.error = '';
    if (!this.job) this.error = 'records.pickEmployee';
    else if (!this.v.effectiveDate) this.error = 'records.actions.dateRequired';
    else if (this.kind === 'Termination' && !this.v.terminationReason) this.error = 'records.actions.reasonRequired';
    else if (this.kind === 'Termination' && !this.v.reason.trim()) this.error = 'records.actions.detailsMissing';
    else if (this.kind === 'Promotion' && !this.v.newJobTitle.trim() && !this.v.newDepartmentCode && !this.manager && this.v.newBasicSalary == null)
      this.error = 'records.actions.changeSomething';
    if (this.error || this.saving) return;
    const changes = this.kind === 'Termination' ? {} : {
      newJobTitle: this.v.newJobTitle.trim() || null,
      newDepartmentCode: this.v.newDepartmentCode || null,
      newManagerId: this.manager?.id ?? null,
      newBasicSalary: this.v.newBasicSalary === null || this.v.newBasicSalary === '' ? null : +this.v.newBasicSalary,
    };
    const body = {
      userId: this.job!.userId,
      kind: this.kind,
      effectiveDate: this.v.effectiveDate,
      reason: this.v.reason.trim() || null,
      terminationReason: this.kind === 'Termination' ? this.v.terminationReason : null,
      ...changes,
    };
    this.saving = true;
    this.http.POST(EmployeeActionController.create, body).subscribe((r) => {
      this.saving = false;
      if (this.alert.fromResponse(withDetails(r), 'records.probation.sent')) this.ref.close(true);
    });
  }
}

/** /employee-records/actions — promotions, terminations, rehires (HR; manager: promotions of his team). */
@Component({
  selector: 'app-employee-actions',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <div class="rec-toolbar">
          <mat-button-toggle-group [(ngModel)]="kind" (change)="load()">
            <mat-button-toggle value="">{{ 'timesheet.all' | translate }}</mat-button-toggle>
            <mat-button-toggle *ngFor="let k of kinds" [value]="k">{{ ('records.actions.kind.' + k) | translate }}</mat-button-toggle>
          </mat-button-toggle-group>
          <span class="spacer"></span>
          <button mat-flat-button color="primary" type="button" (click)="create('Promotion')"><mat-icon>trending_up</mat-icon>{{ 'records.actions.new.Promotion' | translate }}</button>
          <button mat-stroked-button color="warn" type="button" *ngIf="isHr" (click)="create('Termination')"><mat-icon>person_remove</mat-icon>{{ 'records.actions.new.Termination' | translate }}</button>
          <button mat-stroked-button type="button" *ngIf="isHr" (click)="create('Rehire')"><mat-icon>person_add</mat-icon>{{ 'records.actions.new.Rehire' | translate }}</button>
        </div>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>

        <div class="table-responsive">
          <table mat-table [dataSource]="rows" class="w-100" [hidden]="!rows.length">
            <ng-container matColumnDef="worker">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.employee' | translate }}</th>
              <td mat-cell *matCellDef="let a"><div class="worker">{{ a.workerName }}</div><small class="muted-text">{{ a.workerCode }}</small></td>
            </ng-container>
            <ng-container matColumnDef="kind">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.actions.type' | translate }}</th>
              <td mat-cell *matCellDef="let a">
                <span class="kind" [ngClass]="'k-' + a.kind">{{ ('records.actions.kind.' + a.kind) | translate }}</span>
                <small class="muted-text d-block" *ngIf="a.terminationReason">{{ ('records.actions.treason.' + a.terminationReason) | translate }}</small>
              </td>
            </ng-container>
            <ng-container matColumnDef="change">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.actions.changes' | translate }}</th>
              <td mat-cell *matCellDef="let a" class="changes">
                <div *ngIf="a.newJobTitle"><span class="muted-text">{{ a.oldJobTitle || '—' }}</span> ← <strong>{{ a.newJobTitle }}</strong></div>
                <div *ngIf="a.newDepartmentCode"><span class="muted-text">{{ a.oldDepartmentCode || '—' }}</span> ← <strong>{{ a.newDepartmentCode }}</strong></div>
                <div *ngIf="a.newManagerName"><span class="muted-text">{{ a.oldManagerName || '—' }}</span> ← <strong>{{ a.newManagerName }}</strong></div>
                <div *ngIf="a.newBasicSalary != null" dir="ltr" class="ltr-line"><strong>{{ a.newBasicSalary | number: '1.0-2' }}</strong> ← <span class="muted-text">{{ a.oldBasicSalary != null ? (a.oldBasicSalary | number: '1.0-2') : '—' }}</span></div>
                <div class="muted-text small" *ngIf="a.reason">{{ a.reason }}</div>
              </td>
            </ng-container>
            <ng-container matColumnDef="effective">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.actions.effective' | translate }}</th>
              <td mat-cell *matCellDef="let a" dir="ltr" class="num">{{ a.effectiveDate | date: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>{{ 'records.status' | translate }}</th>
              <td mat-cell *matCellDef="let a">
                <span class="st" [ngClass]="a.appliedAt ? 's-cActive' : a.isScheduled ? 's-pInProgress' : 's-r' + a.status">
                  {{ (a.appliedAt ? 'records.actions.applied' : a.isScheduled ? 'records.actions.scheduled' : 'records.rstatus.' + a.status) | translate }}
                </span>
                <small class="muted-text d-block">{{ a.requestedByName }}</small>
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let a">
                <button mat-icon-button type="button" *ngIf="a.status === 'Pending' || (a.isScheduled && isHr)" (click)="cancel(a)" [matTooltip]="'records.actions.cancel' | translate"><mat-icon>block</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        </div>
        <div class="empty" *ngIf="!loading && !rows.length">{{ 'records.actions.empty' | translate }}</div>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./records.scss'],
})
export class ActionsComponent implements OnInit {
  rows: EmployeeAction[] = [];
  kind: ActionKind | '' = '';
  loading = false;
  readonly kinds: ActionKind[] = ['Promotion', 'Termination', 'Rehire'];
  readonly cols = ['worker', 'kind', 'change', 'effective', 'status', 'actions'];
  readonly isHr: boolean;

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog, auth: AuthService) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.http.GET(EmployeeActionController.list, this.kind ? [{ key: 'kind', value: this.kind }] : []).subscribe((r) => {
      this.loading = false;
      this.rows = list<EmployeeAction>(r);
    });
  }

  create(kind: ActionKind): void {
    this.dialog.open(ActionDialogComponent, { data: { kind, isHr: this.isHr }, width: '720px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  async cancel(a: EmployeeAction): Promise<void> {
    if (!(await this.alert.confirm('records.actions.confirmCancel', { name: a.workerName }))) return;
    this.http.POST(EmployeeActionController.cancel, a.id).subscribe((r) => this.alert.fromResponse(r) && this.load());
  }
}
