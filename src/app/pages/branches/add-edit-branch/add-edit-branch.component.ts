import { Component, Inject, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { BranchController } from 'src/base/APIs/BranchController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-add-edit-branch',
  templateUrl: './add-edit-branch.component.html',
  styleUrls: ['./add-edit-branch.component.scss'],
})
export class AddEditBranchComponent extends BaseService implements OnInit {
  form: FormGroup;
  model: 'create' | 'update' = 'create';

  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AddEditBranchComponent>,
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
      longitude: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      latitude: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      allowedMeters: new FormControl<number>(250),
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
      longitude: this.defaults['longitude'],
      latitude: this.defaults['latitude'],
      allowedMeters: this.form.value['allowedMeters'],
    });
  }

  create() {
    // this.spinnerService.show();
    var data: any = {
      name: this.form.value['name'],
      longitude: this.form.value['longitude'],
      latitude: this.form.value['latitude'],
      allowedMeters: this.form.value['allowedMeters'],
    };
    this.httpService.POST(BranchController.create, data).subscribe({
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
      longitude: this.form.value['longitude'],
      latitude: this.form.value['latitude'],
      allowedMeters: this.form.value['allowedMeters'],
    };
    //var queries: QueryParamDTO[] = [{ key: 'id', value: this.defaults.id }];
    this.httpService.POST(`${BranchController.update}/${data.id}`, data).subscribe({
      next: (res: any) => {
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
