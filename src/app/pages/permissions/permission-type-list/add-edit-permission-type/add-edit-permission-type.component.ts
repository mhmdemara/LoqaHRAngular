import { Component, Inject, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { PermissionTypeController } from 'src/base/APIs/PermissionTypeController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-add-edit-permission-type',
  templateUrl: './add-edit-permission-type.component.html',
  styleUrls: ['./add-edit-permission-type.component.scss'],
})
export class AddEditPermissionTypeComponent
  extends BaseService
  implements OnInit
{
  form: FormGroup;
  model: 'create' | 'update' = 'create';

  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AddEditPermissionTypeComponent>,
    public httpService: HttpService,
    public fb: FormBuilder,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    if (this.defaults) {
      this.model = 'update';
      this.setFormData();
    } else {
      this.model = 'create';
      //this.isCreateMode();
    }
  }

  initForm() {
    this.form = this.fb.group({
      name: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      maxPerMonth: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      maxPerYear: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      maxPerRequest: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
    });
  }

  submit() {
    if (this.isCreateMode()) {
      this.create();
    } else if (this.isUpdateMode()) {
      this.update();
    }
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }

  setFormData() {
    this.form.patchValue({
      name: this.defaults['name'],
      maxPerMonth: this.defaults['maxPerMonth'],
      maxPerYear: this.defaults['maxPerYear'],
      maxPerRequest: this.defaults['maxPerRequest'],
    });
  }

  create() {
    // this.spinnerService.show();
    var data: any = {
      name: this.form.value['name'],
      maxPerMonth: this.form.value['maxPerMonth'],
      maxPerYear: this.form.value['maxPerYear'],
      maxPerRequest: this.form.value['maxPerRequest'],
    };
    this.httpService.POST(PermissionTypeController.create, data).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.dialogRef.close(true);
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  update() {
    // this.spinnerService.show();
    var data: any = {
      id: this.defaults.id,
      name: this.form.value['name'],
      maxPerMonth: this.form.value['maxPerMonth'],
      maxPerYear: this.form.value['maxPerYear'],
      maxPerRequest: this.form.value['maxPerRequest'],
    };
    this.httpService.POST(PermissionTypeController.update, data).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.dialogRef.close(true);
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }
}
