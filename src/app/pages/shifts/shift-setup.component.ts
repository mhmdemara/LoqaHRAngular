import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { ShiftRotationController } from 'src/base/APIs/ShiftRotationController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { RotationDialogComponent } from './rotation-dialog.component';
import { ShiftTemplateDialogComponent } from './shift-template-dialog.component';
import { ShiftRotation, ShiftTemplate, hm, textOn } from './shifts.models';

/** /shifts/setup — shifts (templates) and rotations. */
@Component({
  selector: 'app-shift-setup',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <mat-tab-group [(selectedIndex)]="tab" animationDuration="0ms">
          <!-- ------------------------------------------------ shifts -->
          <mat-tab [label]="'shifts.tabs.shifts' | translate">
            <div class="tab-head">
              <span class="muted-text">{{ 'shifts.template.intro' | translate }}</span>
              <button mat-flat-button color="primary" type="button" (click)="editTemplate()"><mat-icon>add</mat-icon>{{ 'shifts.template.add' | translate }}</button>
            </div>
            <div class="table-responsive">
              <table mat-table [dataSource]="templates" class="w-100" [hidden]="!templates.length">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.template.name' | translate }}</th>
                  <td mat-cell *matCellDef="let t" class="name-cell">
                    <span class="code-pill" [style.background]="t.color" [style.color]="textOn(t.color)">{{ t.code || '·' }}</span>
                    {{ t.name }}
                  </td>
                </ng-container>
                <ng-container matColumnDef="time">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.template.time' | translate }}</th>
                  <td mat-cell *matCellDef="let t" class="num">
                    <span dir="ltr">{{ t.startTime }} - {{ t.endTime }}</span>
                    <small class="muted-text" *ngIf="t.endsNextDay"> ({{ 'shifts.template.nextDay' | translate }})</small>
                  </td>
                </ng-container>
                <ng-container matColumnDef="duration">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.template.duration' | translate }}</th>
                  <td mat-cell *matCellDef="let t" class="num" dir="ltr">{{ hm(t.durationMinutes) }}</td>
                </ng-container>
                <ng-container matColumnDef="rules">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.template.rules' | translate }}</th>
                  <td mat-cell *matCellDef="let t">
                    <span class="ess-chip muted" *ngIf="t.graceMinutes">{{ 'shifts.template.graceShort' | translate: { m: t.graceMinutes } }}</span>
                    <span class="ess-chip" *ngIf="t.flexMinutes">{{ 'shifts.template.flexShort' | translate: { m: t.flexMinutes } }}</span>
                    <span class="ess-chip muted" *ngIf="t.autoCheckOutTime">{{ 'shifts.template.autoShort' | translate }} <span dir="ltr">{{ t.autoCheckOutTime }}</span></span>
                  </td>
                </ng-container>
                <ng-container matColumnDef="used">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.template.usedIn' | translate }}</th>
                  <td mat-cell *matCellDef="let t" class="num">{{ t.usedInRotations }}</td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.status' | translate }}</th>
                  <td mat-cell *matCellDef="let t"><span class="ess-chip" [class.muted]="!t.isActive">{{ (t.isActive ? 'shifts.active' : 'shifts.inactive') | translate }}</span></td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let t" class="nowrap">
                    <button mat-icon-button type="button" (click)="editTemplate(t)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button type="button" (click)="deleteTemplate(t)" [disabled]="t.usedInRotations > 0" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="templateCols"></tr>
                <tr mat-row *matRowDef="let r; columns: templateCols"></tr>
              </table>
            </div>
            <div class="empty" *ngIf="!loading && !templates.length">{{ 'shifts.template.empty' | translate }}</div>
          </mat-tab>

          <!-- ------------------------------------------------ rotations -->
          <mat-tab [label]="'shifts.tabs.rotations' | translate">
            <div class="tab-head">
              <span class="muted-text">{{ 'shifts.rotation.intro' | translate }}</span>
              <button mat-flat-button color="primary" type="button" (click)="editRotation()" [disabled]="!activeTemplates"><mat-icon>add</mat-icon>{{ 'shifts.rotation.add' | translate }}</button>
            </div>
            <div class="ess-note m-b-12" *ngIf="!loading && !activeTemplates">{{ 'shifts.rotation.needShift' | translate }}</div>
            <div class="table-responsive">
              <table mat-table [dataSource]="rotations" class="w-100" [hidden]="!rotations.length">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.rotation.name' | translate }}</th>
                  <td mat-cell *matCellDef="let r"><div class="worker">{{ r.name }}</div><small class="muted-text">{{ r.description }}</small></td>
                </ng-container>
                <ng-container matColumnDef="pattern">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.rotation.pattern' | translate }}</th>
                  <td mat-cell *matCellDef="let r">
                    <div class="mini-cycle">
                      <span *ngFor="let d of r.days" class="mini-day" [style.background]="color(d)" [matTooltip]="label(d)"></span>
                    </div>
                    <small class="muted-text">{{ 'shifts.rotation.summary' | translate: { work: r.workingDays, off: r.cycleDays - r.workingDays } }}</small>
                  </td>
                </ng-container>
                <ng-container matColumnDef="cycle">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.rotation.cycleDays' | translate }}</th>
                  <td mat-cell *matCellDef="let r" class="num">{{ r.cycleDays }}</td>
                </ng-container>
                <ng-container matColumnDef="employees">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.rotation.employees' | translate }}</th>
                  <td mat-cell *matCellDef="let r" class="num">{{ r.activeAssignments }}</td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.status' | translate }}</th>
                  <td mat-cell *matCellDef="let r"><span class="ess-chip" [class.muted]="!r.isActive">{{ (r.isActive ? 'shifts.active' : 'shifts.inactive') | translate }}</span></td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let r" class="nowrap">
                    <button mat-icon-button type="button" (click)="editRotation(r)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button type="button" (click)="deleteRotation(r)" [disabled]="r.activeAssignments > 0" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="rotationCols"></tr>
                <tr mat-row *matRowDef="let r; columns: rotationCols"></tr>
              </table>
            </div>
            <div class="empty" *ngIf="!loading && !rotations.length">{{ 'shifts.rotation.empty' | translate }}</div>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./shifts.scss'],
})
export class ShiftSetupComponent implements OnInit {
  templates: ShiftTemplate[] = [];
  rotations: ShiftRotation[] = [];
  loading = false;
  tab = 0;
  hm = hm;
  textOn = textOn;
  readonly templateCols = ['name', 'time', 'duration', 'rules', 'used', 'status', 'actions'];
  readonly rotationCols = ['name', 'pattern', 'cycle', 'employees', 'status', 'actions'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  get activeTemplates(): number {
    return this.templates.filter((t) => t.isActive).length;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin([this.http.GET(ShiftRotationController.templates), this.http.GET(ShiftRotationController.rotations)]).subscribe(([t, r]) => {
      this.loading = false;
      this.templates = t.isSuccess && Array.isArray(t.data) ? t.data : [];
      this.rotations = r.isSuccess && Array.isArray(r.data) ? r.data : [];
    });
  }

  color(id: number | null): string | undefined {
    return id == null ? undefined : this.templates.find((t) => t.id === id)?.color;
  }

  label(id: number | null): string {
    const t = id == null ? null : this.templates.find((x) => x.id === id);
    return t ? `${t.name} ${t.startTime}-${t.endTime}` : '';
  }

  editTemplate(t?: ShiftTemplate): void {
    this.dialog.open(ShiftTemplateDialogComponent, { data: t ?? null, width: '640px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  async deleteTemplate(t: ShiftTemplate): Promise<void> {
    if (!(await this.alert.confirm('shifts.template.confirmDelete', { name: t.name }, 'actions.delete', true))) return;
    this.http.POST(ShiftRotationController.deleteTemplate, t.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.load());
  }

  editRotation(r?: ShiftRotation): void {
    this.dialog.open(RotationDialogComponent, { data: { rotation: r ?? null, templates: this.templates }, width: '760px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  async deleteRotation(r: ShiftRotation): Promise<void> {
    if (!(await this.alert.confirm('shifts.rotation.confirmDelete', { name: r.name }, 'actions.delete', true))) return;
    this.http.POST(ShiftRotationController.deleteRotation, r.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.load());
  }
}
