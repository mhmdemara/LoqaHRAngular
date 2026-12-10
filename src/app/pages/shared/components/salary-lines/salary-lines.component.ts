import { Component, Input, OnInit } from '@angular/core';
import { HttpService } from 'src/base/services/http.service';
import { SalaryCodeController } from 'src/base/APIs/EmployeeRecordsController';

/** Salary code (setup): basic salary or an allowance. One code is the basic salary. */
export interface SalaryCodeOption { id: number; code: string; name: string; isBasic: boolean; isActive: boolean; sortOrder: number; }
/** A saved salary line (code and name as saved). */
export interface SalaryLineView { salaryCodeId: number; code: string; name: string; isBasic: boolean; amount: number; }
/** A line being edited. */
export interface SalaryLineEdit { salaryCodeId: number | null; amount: number | null; }

/**
 * Salary by salary code: one line per code (basic salary first, then allowances) with the totals. Used by
 * employee contracts, job offers and hiring records.
 * - edit: pass [lines] (edited in place); call error() before saving and payload() for the request.
 * - read only: pass [view] (saved lines).
 */
@Component({
  selector: 'app-salary-lines',
  template: `
    <ng-container *ngIf="view; else edit">
      <table class="sal-table" *ngIf="view.length; else none">
        <thead>
          <tr>
            <th>{{ 'records.salary.code' | translate }}</th>
            <th class="num">{{ 'records.salary.amount' | translate }}</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let l of view" [class.basic]="l.isBasic">
            <td>
              <span dir="ltr" class="code">{{ l.code }}</span> {{ l.name }}
              <span class="basic-tag" *ngIf="l.isBasic">{{ 'records.salary.basic' | translate }}</span>
            </td>
            <td class="num" dir="ltr">{{ l.amount | number: '1.0-2' }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td>{{ 'records.salary.basicTotal' | translate }}</td>
            <td class="num" dir="ltr">{{ viewBasic | number: '1.0-2' }}</td>
          </tr>
          <tr>
            <td>{{ 'records.salary.allowancesTotal' | translate }}</td>
            <td class="num" dir="ltr">{{ viewTotal - viewBasic | number: '1.0-2' }}</td>
          </tr>
          <tr class="grand">
            <td>{{ 'records.contracts.total' | translate }}</td>
            <td class="num" dir="ltr">{{ viewTotal | number: '1.0-2' }}</td>
          </tr>
        </tfoot>
      </table>
      <ng-template #none><div class="muted-text m-b-12">—</div></ng-template>
    </ng-container>

    <ng-template #edit>
      <div class="ess-note m-b-12" *ngIf="codesLoaded && !codes.length">{{ 'records.salary.noCodes' | translate }}</div>
      <table class="sal-table" *ngIf="lines.length">
        <thead>
          <tr>
            <th>{{ 'records.salary.code' | translate }}</th>
            <th class="num">{{ 'records.salary.amount' | translate }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let l of lines; let i = index" [class.basic]="isBasic(l.salaryCodeId)">
            <td>
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <mat-select [(ngModel)]="l.salaryCodeId" [disabled]="disabled" [placeholder]="'records.salary.pickCode' | translate">
                  <mat-select-trigger>
                    <span dir="ltr" class="code">{{ codeOf(l.salaryCodeId)?.code }}</span> {{ codeOf(l.salaryCodeId)?.name }}
                  </mat-select-trigger>
                  <mat-option *ngFor="let c of optionsFor(l)" [value]="c.id" [disabled]="usedElsewhere(c.id, l)">
                    <span dir="ltr" class="code">{{ c.code }}</span> {{ c.name }}
                    <span class="basic-tag" *ngIf="c.isBasic">{{ 'records.salary.basic' | translate }}</span>
                  </mat-option>
                </mat-select>
              </mat-form-field>
            </td>
            <td class="num">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-100">
                <input matInput type="number" min="0" step="0.01" [(ngModel)]="l.amount" [disabled]="disabled" dir="ltr" />
              </mat-form-field>
            </td>
            <td class="act">
              <span class="basic-tag" *ngIf="isBasic(l.salaryCodeId)">{{ 'records.salary.basic' | translate }}</span>
              <button mat-icon-button type="button" (click)="removeLine(i)" *ngIf="!disabled" [attr.aria-label]="'actions.delete' | translate">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td>{{ 'records.salary.basicTotal' | translate }}</td>
            <td class="num" dir="ltr">{{ basicTotal | number: '1.0-2' }}</td>
            <td></td>
          </tr>
          <tr>
            <td>{{ 'records.salary.allowancesTotal' | translate }}</td>
            <td class="num" dir="ltr">{{ total - basicTotal | number: '1.0-2' }}</td>
            <td></td>
          </tr>
          <tr class="grand">
            <td>{{ 'records.contracts.total' | translate }}</td>
            <td class="num" dir="ltr">{{ total | number: '1.0-2' }}</td>
            <td></td>
          </tr>
        </tfoot>
      </table>
      <div class="m-b-12" *ngIf="!disabled">
        <button mat-stroked-button type="button" (click)="addLine()" [disabled]="!canAddLine">
          <mat-icon>add</mat-icon>{{ (lines.length ? 'records.salary.addAllowance' : 'records.salary.addSalary') | translate }}
        </button>
      </div>
    </ng-template>
  `,
  styles: [
    `
      .sal-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
      }
      .sal-table th {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--brand-text-muted);
        text-align: start;
        padding: 4px 6px;
      }
      .sal-table td { padding: 4px 6px; vertical-align: middle; }
      .sal-table th.num, .sal-table td.num { width: 34%; }
      .sal-table td.act { width: 1%; white-space: nowrap; text-align: end; }
      .sal-table tbody td.num[dir='ltr'] { text-align: start; }
      .sal-table tr.basic td:first-child { border-inline-start: 3px solid var(--brand-primary); }
      .sal-table tfoot td { font-size: 13.5px; color: var(--brand-text-muted); padding-top: 6px; }
      .sal-table tfoot td.num { font-weight: 600; color: var(--brand-text); padding-inline-start: 18px; }
      .sal-table tfoot tr.grand td { border-top: 1px solid var(--brand-border); font-weight: 700; color: var(--brand-text); }
      .code { font-weight: 600; margin-inline-end: 6px; }
      .basic-tag {
        display: inline-block;
        margin-inline-start: 6px;
        padding: 1px 8px;
        border-radius: 10px;
        font-size: 11px;
        font-weight: 600;
        background: color-mix(in srgb, var(--brand-primary) 12%, transparent);
        color: var(--brand-primary);
      }
    `,
  ],
})
export class SalaryLinesComponent implements OnInit {
  /** Lines to edit (changed in place). */
  @Input() lines: SalaryLineEdit[] = [];
  /** Saved lines to show (read only). */
  @Input() view: SalaryLineView[] | null = null;
  /** Add the basic salary line when there is no line. */
  @Input() startWithBasic = false;
  @Input() disabled = false;

  codes: SalaryCodeOption[] = [];
  codesLoaded = false;

  constructor(private http: HttpService) {}

  ngOnInit(): void {
    if (this.view) return;
    this.http.GET(SalaryCodeController.getall).subscribe((r) => {
      this.codesLoaded = true;
      this.codes = r?.isSuccess && Array.isArray(r.data) ? r.data : [];
      const basic = this.codes.find((x) => x.isBasic && x.isActive);
      if (this.startWithBasic && !this.lines.length && basic) this.lines.push({ salaryCodeId: basic.id, amount: null });
    });
  }

  static fromView(lines: SalaryLineView[] | null | undefined): SalaryLineEdit[] {
    return (lines ?? []).map((l) => ({ salaryCodeId: l.salaryCodeId, amount: l.amount }));
  }

  static payload(lines: SalaryLineEdit[]): { salaryCodeId: number; amount: number }[] {
    return lines.map((l) => ({ salaryCodeId: l.salaryCodeId!, amount: +l.amount! }));
  }

  /** Translation key of the first problem, or ''. */
  error(required = false): string {
    if (!this.lines.length) return required ? 'records.salary.basicRequired' : '';
    if (this.lines.some((l) => !l.salaryCodeId)) return 'records.salary.codeRequired';
    if (this.lines.some((l) => !(+l.amount! > 0))) return 'records.salary.amountRequired';
    if (this.codesLoaded && !this.lines.some((l) => this.isBasic(l.salaryCodeId))) return 'records.salary.basicRequired';
    return '';
  }

  /** Active codes, plus the code already on this line (it may have been deactivated since). */
  optionsFor(l: SalaryLineEdit): SalaryCodeOption[] {
    return this.codes.filter((c) => c.isActive || c.id === l.salaryCodeId);
  }

  usedElsewhere(codeId: number, l: SalaryLineEdit): boolean {
    return this.lines.some((x) => x !== l && x.salaryCodeId === codeId);
  }

  codeOf(codeId: number | null): SalaryCodeOption | undefined {
    return this.codes.find((c) => c.id === codeId);
  }

  isBasic(codeId: number | null): boolean {
    return !!this.codes.find((c) => c.id === codeId)?.isBasic;
  }

  get canAddLine(): boolean {
    return this.codes.some((c) => c.isActive && !this.lines.some((l) => l.salaryCodeId === c.id));
  }

  addLine(): void {
    const unused = this.codes.filter((c) => c.isActive && !this.lines.some((l) => l.salaryCodeId === c.id));
    const next = unused.find((c) => c.isBasic) ?? unused[0];
    this.lines.push({ salaryCodeId: next?.id ?? null, amount: null });
  }

  removeLine(i: number): void {
    this.lines.splice(i, 1);
  }

  get basicTotal(): number {
    return this.lines.filter((l) => this.isBasic(l.salaryCodeId)).reduce((a, l) => a + (+l.amount! || 0), 0);
  }

  get total(): number {
    return this.lines.reduce((a, l) => a + (+l.amount! || 0), 0);
  }

  get viewBasic(): number {
    return (this.view ?? []).filter((l) => l.isBasic).reduce((a, l) => a + l.amount, 0);
  }

  get viewTotal(): number {
    return (this.view ?? []).reduce((a, l) => a + l.amount, 0);
  }
}
