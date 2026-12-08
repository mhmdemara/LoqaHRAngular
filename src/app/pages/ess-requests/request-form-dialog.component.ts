import { DatePipe } from '@angular/common';
import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject, debounceTime, distinctUntilChanged, forkJoin, of, switchMap, takeUntil } from 'rxjs';
import { SelfServiceRequestsController as API } from 'src/base/APIs/SelfServiceRequestsController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import {
  API_DATE_FORMAT,
  FormContext,
  HR_ON_BEHALF,
  LookupItem,
  RequestField,
  RequestMode,
  RequestTypeDef,
  daysBetween,
} from './ess-requests.config';

export interface RequestFormData {
  type: RequestTypeDef;
  mode: RequestMode;
  /** edit mode: the stored request (list row merged with GetById) */
  record?: any;
  /** new request: initial values (field key -> value, dates as yyyy-MM-dd) */
  prefill?: any;
}

@Component({
  selector: 'app-request-form-dialog',
  templateUrl: './request-form-dialog.component.html',
  styleUrls: ['./request-form-dialog.component.scss'],
})
export class RequestFormDialogComponent implements OnInit, OnDestroy {
  type: RequestTypeDef;
  isEdit: boolean;
  /** HR picks the employee (only when the backend supports it) */
  pickEmployee: boolean;

  form = new FormGroup<Record<string, FormControl>>({});
  ctx: FormContext = { lookups: {} };
  loading = true;
  saving = false;
  formError: string | null = null;
  fileName = '';

  employees: LookupItem[] = [];
  employeeSearch = new FormControl<string>('');

  private destroy$ = new Subject<void>();

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: RequestFormData,
    private ref: MatDialogRef<RequestFormDialogComponent>,
    private http: HttpService,
    private alert: AlertService,
    private datePipe: DatePipe
  ) {
    this.type = data.type;
    this.isEdit = !!data.record;
    this.pickEmployee = data.mode === 'hr' && HR_ON_BEHALF.enabled && !this.isEdit;
  }

  ngOnInit(): void {
    for (const f of this.type.fields) {
      const initial = f.kind === 'checkbox' ? false : f.default ? f.default() : null;
      this.form.addControl(f.key, new FormControl(initial));
    }
    if (this.pickEmployee) {
      this.form.addControl('employeeId', new FormControl(null, Validators.required));
      this.employeeSearch.valueChanges
        .pipe(debounceTime(300), distinctUntilChanged(), switchMap((s) => this.searchEmployees(s ?? '')), takeUntil(this.destroy$))
        .subscribe((list) => (this.employees = list));
      this.searchEmployees('').subscribe((list) => (this.employees = list));
    }

    this.form.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.refresh());
    this.loadLookups();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ------------------------------------------------------------------ template helpers

  visible(f: RequestField): boolean {
    return !f.visibleIf || f.visibleIf(this.form.getRawValue());
  }

  isRequired(f: RequestField): boolean {
    if (!this.visible(f)) return false;
    if (f.requiredIf) return f.requiredIf(this.form.getRawValue(), this.ctx);
    return !!f.required;
  }

  /** options per select field, built once when the lookups arrive (stable references for mat-select) */
  optionsByField: Record<string, { value: any; label: string; translate: boolean }[]> = {};

  options(f: RequestField): { value: any; label: string; translate: boolean }[] {
    return this.optionsByField[f.key] ?? [];
  }

  trackOpt = (_: number, o: { value: any }) => o.value;

  private buildOptions_Old(): void {
    for (const f of this.type.fields.filter((x) => x.kind === 'select')) {
      if (f.options) {
        this.optionsByField[f.key] = f.options.map((o) => ({ value: o.value, label: o.label, translate: true }));
        continue;
      }
      const valueKey = f.lookupValue ?? 'id';
      this.optionsByField[f.key] = (this.ctx.lookups[f.key] ?? [])
        .filter((i) => i[valueKey] !== null && i[valueKey] !== undefined && i[valueKey] !== '')
        .map((i) => ({ value: i[valueKey], label: i.name ?? i['nameAr'] ?? i['nameEn'] ?? String(i[valueKey]), translate: false }));
    }
  }
  private buildOptions(): void {
    for (const f of this.type.fields.filter((x) => x.kind === 'select')) {
  
      if (f.options) {
        this.optionsByField[f.key] = f.options.map((o) => ({
          value: o.value,
          label: o.label,
          translate: true
        }));
        continue;
      }
  
      const valueKey = f.lookupValue ?? 'id';
      const labelKey = f.lookupLabel;
  
      this.optionsByField[f.key] = (this.ctx.lookups[f.key] ?? [])
        .filter((i) =>
          i[valueKey] !== null &&
          i[valueKey] !== undefined &&
          i[valueKey] !== ''
        )
        .map((i) => ({
          value: i[valueKey],
          label: labelKey
            ? String(i[labelKey] ?? i[valueKey])
            : String(i.name ?? i['nameAr'] ?? i['nameEn'] ?? i[valueKey]),
          translate: false
        }));
    }
  }
  /** travel: show the computed number of days under the dates */
  get travelDays(): number | null {
    if (this.type.key !== 'travel') return null;
    const v = this.form.getRawValue();
    return daysBetween(this.fmtDate(v['travelDate']), this.fmtDate(v['travelToDate']));
  }

  onFile(event: Event, f: RequestField): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.fileName = file?.name ?? '';
    this.form.controls[f.key].setValue(file);
    this.form.controls[f.key].markAsTouched();
  }

  clearFile(f: RequestField, input: HTMLInputElement): void {
    input.value = '';
    this.fileName = '';
    this.form.controls[f.key].setValue(null);
  }

  // ------------------------------------------------------------------ save

  save(): void {
    this.refresh();
    this.form.markAllAsTouched();
    if (this.form.invalid || this.formError || this.saving) return;

    const raw = this.form.getRawValue();
    const v: any = { today: this.fmtDate(new Date()) };
    for (const f of this.type.fields) {
      if (!this.visible(f)) {
        v[f.key] = null;
        continue;
      }
      const val = raw[f.key];
      v[f.key] = f.kind === 'date' ? this.fmtDate(val, this.type.dateFormat ?? API_DATE_FORMAT) : f.kind === 'time' ? this.fmtTime(val) : typeof val === 'string' ? val.trim() : val;
    }

    let body: any = this.type.toPayload(v);
    if (this.isEdit) body = { ...body, id: this.data.record.id };
    if (this.pickEmployee) body[this.type.multipart ? HR_ON_BEHALF.formField : HR_ON_BEHALF.jsonField] = raw['employeeId'];

    let payload: any = body;
    if (this.type.multipart) {
      payload = new FormData();
      Object.entries(body).forEach(([k, val]) => {
        if (val === null || val === undefined || val === '') return;
        payload.append(k, val instanceof File ? val : String(val));
      });
    }

    const url = this.isEdit ? this.type.api.update! : this.type.api.create;
    this.saving = true;
    this.http.POST(url, payload, [], !!this.type.multipart).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, this.isEdit ? 'essRequests.msg.updated' : 'essRequests.msg.created')) {
        this.ref.close(true);
      }
    });
  }

  // ------------------------------------------------------------------ internals

  private loadLookups(): void {
    const selects = this.type.fields.filter((f) => f.kind === 'select' && f.lookupUrl);
    const urls = [...new Set(selects.map((f) => f.lookupUrl!))];
    const calls = urls.map((u) => this.http.GET(u));
    (calls.length ? forkJoin(calls) : of([])).subscribe((results: any[]) => {
      urls.forEach((u, i) => {
        const list: LookupItem[] = results[i]?.isSuccess && Array.isArray(results[i].data) ? results[i].data : [];
        selects.filter((f) => f.lookupUrl === u).forEach((f) => (this.ctx.lookups[f.key] = list));
      });
      this.buildOptions();
      if (this.isEdit) this.fillFromRecord(this.data.record);
      else if (this.data.prefill) this.fillFromRecord(this.data.prefill, true);
      this.loading = false;
      this.refresh();
    });
  }

  private fillFromRecord(r: any, onlyGiven = false): void {
    for (const f of this.type.fields) {
      if (f.kind === 'file') continue;
      if (onlyGiven && !(f.key in r)) continue;
      let val = this.pick(r, f.record ?? [f.key]);
      if (f.kind === 'select') {
        const opts = this.options(f);
        const byValue = opts.find((o) => String(o.value) === String(val));
        if (byValue) val = byValue.value;
        else {
          // the API often returns the display name instead of the id
          const name = this.pick(r, f.recordName ?? []) ?? (typeof val === 'string' ? val : null);
          const byName = name ? opts.find((o) => o.label?.trim() === String(name).trim()) : undefined;
          val = byName ? byName.value : f.options ? val : null;
        }
      } else if (f.kind === 'date') val = this.parseDate(val);
      else if (f.kind === 'time') val = this.fmtTime(val);
      else if (f.kind === 'checkbox') val = val === true || val === 'true' || val === 1;
      if (val !== undefined) this.form.controls[f.key].setValue(val ?? (f.kind === 'checkbox' ? false : null), { emitEvent: false });
    }
  }

  /** toggles required validators for conditional fields and runs the cross-field check */
  private refresh(): void {
    for (const f of this.type.fields) {
      const c = this.form.controls[f.key];
      const validators: ValidatorFn[] = [];
      if (this.isRequired(f)) validators.push(f.kind === 'checkbox' ? Validators.requiredTrue : Validators.required);
      if (f.maxLength) validators.push(Validators.maxLength(f.maxLength));
      c.setValidators(validators);
      c.updateValueAndValidity({ emitEvent: false });
    }
    const raw = this.form.getRawValue();
    const fmt: any = {};
    for (const f of this.type.fields) {
      fmt[f.key] = f.kind === 'date' ? this.fmtDate(raw[f.key]) : f.kind === 'time' ? this.fmtTime(raw[f.key]) : raw[f.key];
    }
    this.formError = this.type.validate ? this.type.validate(fmt) : null;
  }

  private searchEmployees(search: string) {
    const params = search.trim() ? [{ key: '_serch', value: search.trim() }] : [];
    return this.http.GET(API.employees, params).pipe(
      switchMap((res) => of(res.isSuccess && Array.isArray(res.data) ? (res.data as LookupItem[]) : []))
    );
  }

  private pick(r: any, keys: string[]): any {
    for (const k of keys) {
      if (r && r[k] !== undefined && r[k] !== null && r[k] !== '') return r[k];
    }
    return undefined;
  }

  private fmtDate(d: any, format = 'yyyy-MM-dd'): string | null {
    if (!d) return null;
    return this.datePipe.transform(d, format);
  }

  /** "9:5", "09:05:00", "09:05" -> "09:05" */
  private fmtTime(t: any): string | null {
    if (!t) return null;
    const m = String(t).match(/(\d{1,2}):(\d{1,2})/);
    return m ? `${m[1].padStart(2, '0')}:${m[2].padStart(2, '0')}` : null;
  }

  /** accepts ISO strings, "yyyy-MM-dd", "dd/MM/yyyy" and "yyyy/MM/dd" */
  private parseDate(v: any): Date | null {
    if (!v) return null;
    if (v instanceof Date) return v;
    const s = String(v).trim();
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
}
