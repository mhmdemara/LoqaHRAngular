import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { AttendancePayrollController } from 'src/base/APIs/AttendancePayrollController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { PayCode, PayRule, rangeText, usesMinutes } from './attendance-payroll.models';
import { PayCodeDialogComponent } from './pay-code-dialog.component';
import { PayRuleDialogComponent } from './pay-rule-dialog.component';

/**
 * /shifts/pay-setup — attendance deductions / additions setup (HR):
 *   pay codes  = D365 transaction types and the salary items (and % of each) their day value is built from;
 *   rules      = conditions on attendance events and the cost of each occurrence in the month.
 */
@Component({
  selector: 'app-pay-setup',
  template: `
    <app-page-header></app-page-header>
    <mat-card class="cardWithShadow theme-card">
      <mat-card-content>
        <mat-progress-bar mode="indeterminate" *ngIf="loading"></mat-progress-bar>
        <mat-tab-group [(selectedIndex)]="tab" animationDuration="0ms">
          <!-- ------------------------------------------------ pay codes -->
          <mat-tab [label]="'attPay.tabs.payCodes' | translate">
            <div class="tab-head">
              <span class="muted-text">{{ 'attPay.code.intro' | translate }}</span>
              <button mat-flat-button color="primary" type="button" (click)="editCode()"><mat-icon>add</mat-icon>{{ 'attPay.code.add' | translate }}</button>
            </div>
            <div class="table-responsive">
              <table mat-table [dataSource]="codes" class="w-100" [hidden]="!codes.length">
                <ng-container matColumnDef="code">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.code.code' | translate }}</th>
                  <td mat-cell *matCellDef="let c"><div class="worker" dir="ltr">{{ c.code }}</div><small class="muted-text">{{ c.name }}</small></td>
                </ng-container>
                <ng-container matColumnDef="type">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.code.type' | translate }}</th>
                  <td mat-cell *matCellDef="let c"><span class="ess-chip" [class.muted]="c.type === 'Earning'">{{ 'attPay.payType.' + c.type | translate }}</span></td>
                </ng-container>
                <ng-container matColumnDef="items">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.code.items' | translate }}</th>
                  <td mat-cell *matCellDef="let c">
                    <span class="ess-chip muted" *ngFor="let l of c.lines">{{ l.salaryCodeName || l.salaryCode }} {{ l.percent }}%</span>
                  </td>
                </ng-container>
                <ng-container matColumnDef="calc">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.code.calc' | translate }}</th>
                  <td mat-cell *matCellDef="let c">
                    <small>{{ 'attPay.code.calcText' | translate: { days: c.monthDays, rate: c.rate } }}</small>
                    <small class="muted-text" *ngIf="c.maxDaysPerMonth"><br />{{ 'attPay.code.maxText' | translate: { days: c.maxDaysPerMonth } }}</small>
                  </td>
                </ng-container>
                <ng-container matColumnDef="used">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.code.usedIn' | translate }}</th>
                  <td mat-cell *matCellDef="let c" class="num">{{ c.usedInRules }}</td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.status' | translate }}</th>
                  <td mat-cell *matCellDef="let c"><span class="ess-chip" [class.muted]="!c.isActive">{{ (c.isActive ? 'shifts.active' : 'shifts.inactive') | translate }}</span></td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let c" class="nowrap">
                    <button mat-icon-button type="button" (click)="editCode(c)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button type="button" (click)="deleteCode(c)" [disabled]="c.usedInRules > 0" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="codeCols"></tr>
                <tr mat-row *matRowDef="let r; columns: codeCols"></tr>
              </table>
            </div>
            <div class="empty" *ngIf="!loading && !codes.length">{{ 'attPay.code.empty' | translate }}</div>
          </mat-tab>

          <!-- ------------------------------------------------ rules -->
          <mat-tab [label]="'attPay.tabs.rules' | translate">
            <div class="tab-head">
              <span class="muted-text">{{ 'attPay.rule.intro' | translate }}</span>
              <button mat-flat-button color="primary" type="button" (click)="editRule()" [disabled]="!activeCodes"><mat-icon>add</mat-icon>{{ 'attPay.rule.add' | translate }}</button>
            </div>
            <div class="ess-note m-b-12" *ngIf="!loading && !activeCodes">{{ 'attPay.rule.needCode' | translate }}</div>
            <div class="table-responsive">
              <table mat-table [dataSource]="rules" class="w-100" [hidden]="!rules.length">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.rule.name' | translate }}</th>
                  <td mat-cell *matCellDef="let r"><div class="worker">{{ r.name }}</div></td>
                </ng-container>
                <ng-container matColumnDef="event">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.rule.event' | translate }}</th>
                  <td mat-cell *matCellDef="let r">
                    {{ 'attPay.event.' + r.eventType | translate }}
                    <small class="muted-text" *ngIf="usesMinutes(r.eventType)" dir="ltr"><br />{{ rangeText(r.fromMinutes, r.toMinutes) }} {{ 'attPay.min' | translate }}</small>
                  </td>
                </ng-container>
                <ng-container matColumnDef="steps">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.rule.steps' | translate }}</th>
                  <td mat-cell *matCellDef="let r">
                    <div *ngFor="let s of r.steps; let last = last">
                      <small>{{ 'attPay.rule.occurrenceN' | translate: { n: s.occurrence } }}{{ last ? '+' : '' }}:</small>
                      <small> {{ 'attPay.actionText.' + s.action | translate: { v: s.value } }}</small>
                    </div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="payCode">
                  <th mat-header-cell *matHeaderCellDef>{{ 'attPay.rule.payCode' | translate }}</th>
                  <td mat-cell *matCellDef="let r"><span dir="ltr">{{ r.payCode }}</span> <small class="muted-text">{{ r.payCodeName }}</small></td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>{{ 'shifts.status' | translate }}</th>
                  <td mat-cell *matCellDef="let r"><span class="ess-chip" [class.muted]="!r.isActive">{{ (r.isActive ? 'shifts.active' : 'shifts.inactive') | translate }}</span></td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let r" class="nowrap">
                    <button mat-icon-button type="button" (click)="editRule(r)" [matTooltip]="'actions.edit' | translate"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button type="button" (click)="deleteRule(r)" [matTooltip]="'actions.delete' | translate"><mat-icon>delete</mat-icon></button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="ruleCols"></tr>
                <tr mat-row *matRowDef="let r; columns: ruleCols"></tr>
              </table>
            </div>
            <div class="empty" *ngIf="!loading && !rules.length">{{ 'attPay.rule.empty' | translate }}</div>
          </mat-tab>
        </mat-tab-group>
      </mat-card-content>
    </mat-card>
  `,
  styleUrls: ['./shifts.scss'],
})
export class PaySetupComponent implements OnInit {
  codes: PayCode[] = [];
  rules: PayRule[] = [];
  loading = false;
  tab = 0;
  usesMinutes = usesMinutes;
  rangeText = rangeText;
  readonly codeCols = ['code', 'type', 'items', 'calc', 'used', 'status', 'actions'];
  readonly ruleCols = ['name', 'event', 'steps', 'payCode', 'status', 'actions'];

  constructor(private http: HttpService, private alert: AlertService, private dialog: MatDialog) {}

  get activeCodes(): number {
    return this.codes.filter((c) => c.isActive).length;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin([this.http.GET(AttendancePayrollController.payCodes), this.http.GET(AttendancePayrollController.rules)]).subscribe(([c, r]) => {
      this.loading = false;
      this.codes = c.isSuccess && Array.isArray(c.data) ? c.data : [];
      this.rules = r.isSuccess && Array.isArray(r.data) ? r.data : [];
    });
  }

  editCode(c?: PayCode): void {
    this.dialog.open(PayCodeDialogComponent, { data: c ?? null, width: '720px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  async deleteCode(c: PayCode): Promise<void> {
    if (!(await this.alert.confirm('attPay.code.confirmDelete', { name: c.code }, 'actions.delete', true))) return;
    this.http.POST(AttendancePayrollController.deletePayCode, c.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.load());
  }

  editRule(r?: PayRule): void {
    this.dialog.open(PayRuleDialogComponent, { data: { rule: r ?? null, codes: this.codes }, width: '760px', maxWidth: '95vw' })
      .afterClosed().subscribe((ok) => ok && this.load());
  }

  async deleteRule(r: PayRule): Promise<void> {
    if (!(await this.alert.confirm('attPay.rule.confirmDelete', { name: r.name }, 'actions.delete', true))) return;
    this.http.POST(AttendancePayrollController.deleteRule, r.id).subscribe((res) => this.alert.fromResponse(res, 'shared.deletedSuccessfully') && this.load());
  }
}
