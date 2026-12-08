import { Component, Inject, Injector, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AlertService } from 'src/base/services/alert.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { RequestTypeDef, RequestTypeField } from '../../request-types.config';

export interface AddEditRequestTypeData {
  def: RequestTypeDef;
  /** row to edit; null = create */
  item: any | null;
  /** rows already loaded, to warn about a duplicate name before calling the API */
  existing: any[];
}

@Component({
  selector: 'app-add-edit-request-type',
  templateUrl: './add-edit-request-type.component.html',
  styleUrls: ['./add-edit-request-type.component.scss'],
})
export class AddEditRequestTypeComponent extends BaseService implements OnInit {
  form: FormGroup;
  model: 'create' | 'update' = 'create';
  def: RequestTypeDef;
  saving = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: AddEditRequestTypeData,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AddEditRequestTypeComponent>,
    public httpService: HttpService,
    public fb: FormBuilder,
    public directionService: DirectionService,
    private alert: AlertService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.def = this.data.def;
    this.model = this.data.item ? 'update' : 'create';
    this.initForm();
    if (this.isUpdateMode()) this.setFormData();
  }

  initForm() {
    const controls: Record<string, FormControl> = {};
    for (const f of this.def.fields) {
      controls[f.key] = new FormControl(f.default ?? (f.kind === 'text' ? '' : null), this.validators(f));
    }
    this.form = this.fb.group(controls);
  }

  private validators(f: RequestTypeField): ValidatorFn[] {
    const v: ValidatorFn[] = [];
    if (f.required && f.kind !== 'checkbox') v.push(f.kind === 'text' ? notBlank : Validators.required);
    if (f.maxLength) v.push(Validators.maxLength(f.maxLength));
    if (f.min !== undefined) v.push(Validators.min(f.min));
    if (f.max !== undefined) v.push(Validators.max(f.max));
    if (f.kind === 'number') v.push(wholeNumber);
    if (f.key === this.def.nameKey) v.push(this.uniqueName);
    return v;
  }

  /** same name (case and spaces ignored) as another row of this company */
  private uniqueName: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
    const value = String(c.value ?? '').trim().toLowerCase();
    if (!value) return null;
    const currentId = this.data.item?.id;
    const taken = (this.data.existing ?? []).some(
      (r) => r.id !== currentId && String(r?.[this.def.nameKey] ?? '').trim().toLowerCase() === value
    );
    return taken ? { duplicate: true } : null;
  };

  setFormData() {
    const patch: any = {};
    for (const f of this.def.fields) {
      const v = this.data.item?.[f.key];
      patch[f.key] = v === undefined || v === null ? f.default ?? (f.kind === 'text' ? '' : null) : v;
    }
    this.form.patchValue(patch);
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }

  /** first error of a field, as a translation key + params */
  error(f: RequestTypeField): { key: string; params?: any } | null {
    const c = this.form.get(f.key);
    if (!c || !c.errors || !(c.touched || c.dirty)) return null;
    const e = c.errors;
    if (e['required'] || e['blank']) return { key: 'errorMsg.This field is required' };
    if (e['maxlength']) return { key: 'errorMsg.maxLength', params: { max: e['maxlength'].requiredLength } };
    if (e['wholeNumber']) return { key: 'requestTypes.errors.wholeNumber' };
    if (e['min'] || e['max']) return { key: 'requestTypes.errors.range', params: { min: f.min, max: f.max } };
    if (e['duplicate']) return { key: 'requestTypes.errors.duplicate' };
    return { key: 'errorMsg.general' };
  }

  submit() {
    if (this.form.invalid || this.saving) {
      this.form.markAllAsTouched();
      return;
    }
    const body: any = {};
    for (const f of this.def.fields) {
      let v = this.form.value[f.key];
      if (f.kind === 'text') v = String(v ?? '').trim();
      if (f.kind === 'number') v = Number(v ?? 0);
      if (f.kind === 'checkbox') v = !!v;
      body[f.key] = v;
    }
    if (this.isUpdateMode()) body.id = this.data.item.id;

    this.saving = true;
    const url = this.isCreateMode() ? this.def.api.create : this.def.api.update;
    this.httpService.POST(url, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.dialogRef.close(true);
    });
  }
}

/** required text that is not only spaces */
const notBlank: ValidatorFn = (c) => (String(c.value ?? '').trim() ? null : { blank: true });

/** integers only (the API fields are int) */
const wholeNumber: ValidatorFn = (c) =>
  c.value === null || c.value === '' || Number.isInteger(Number(c.value)) ? null : { wholeNumber: true };
