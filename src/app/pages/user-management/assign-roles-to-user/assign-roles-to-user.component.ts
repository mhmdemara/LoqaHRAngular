import { Component, Inject, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { AccountController } from 'src/base/APIs/AccountController';
import { BranchController } from 'src/base/APIs/BranchController';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-assign-roles-to-user',
  templateUrl: './assign-roles-to-user.component.html',
  styleUrls: ['./assign-roles-to-user.component.scss'],
})
export class AssignRolesToUserComponent extends BaseService implements OnInit {
  form: FormGroup;
  model: 'create' | 'update' = 'create';
  roles: any[] = [];
  user: any = null;
  userRoles: any[] = [];
  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AssignRolesToUserComponent>,
    public httpService: HttpService,
    public fb: FormBuilder,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    this.getLookups();
    if (this.defaults) {
      this.model = 'update';
      this.getUser(this.defaults.id);
    }
  }

  getLookups() {
    this.getAllRolesDDL();
  }

  initForm() {
    this.form = this.fb.group({
      id: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      name: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      roleIDs: new FormControl<number[]>(
        [],
        Validators.compose([Validators.required])
      ),
    });
  }

  submit() {
    this.UpdateUserRoles();
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }

  getAllRolesDDL() {
    // this.spinnerService.show();
    this.httpService.GET(AccountController.getAllRoles).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.roles = res.data;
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

  getUser(id: number) {
    // this.spinnerService.show();
    var query: QueryParamDTO[] = [{ key: 'userId', value: id }];
    this.httpService.GET(`${EmployeeController.getById}`, query).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.user = res.data;
          this.getUserRoles(id);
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

  getUserRoles(id: number) {
    // this.spinnerService.show();
    this.httpService
      .POST(`${EmployeeController.getUserRoles}/${id}`)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            //this.spinnerService.hide();
            //this.swalService.alertWithSuccess(res.message ?? '');
            this.userRoles = res.data;
            this.setFormData();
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

  setFormData() {
    this.form.patchValue({
      id: this.user['id'],
      name: this.user['firstName'] + '' + this.user['lastName'],
      roleIDs: this.userRoles?.map((b: any) => b.roleId),
    });
    this.form.updateValueAndValidity();
  }

  UpdateUserRoles() {
    // this.spinnerService.show();
    var data: any = {
      userId: this.form.value['id'],
      userRolesIds: this.form.value['roleIDs'],
    };
    this.httpService.POST(EmployeeController.updateUserRoles, data).subscribe({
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
