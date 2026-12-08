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
import { UserController } from 'src/base/APIs/UserController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-assign-users-to-branch',
  templateUrl: './assign-users-to-branch.component.html',
  styleUrls: ['./assign-users-to-branch.component.scss'],
})
export class AssignUsersToBranchComponent
  extends BaseService
  implements OnInit
{
  form: FormGroup;
  model: 'create' | 'update' = 'create';
  users: any[] = [];
  filteredUsers: any[] = [];
  branch: any = null;
  formControl: FormControl = new FormControl();
  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AssignUsersToBranchComponent>,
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
      this.getBranchUsers(this.defaults.id);
    }
  }

  getLookups() {
    this.getAllUsersDDL();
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
      usersIDs: new FormControl<number[]>(
        [],
        Validators.compose([Validators.required])
      ),
    });
  }

  submit() {
    this.UpdateBranchUsers();
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }

  getAllUsersDDL() {
    // this.spinnerService.show();
    this.httpService.GET(UserController.getAllUsersDDL).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.users = res.data;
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

  getBranchUsers(id: number) {
    // this.spinnerService.show();
    this.httpService.GET(`${BranchController.getBranchUsers}/${id}`).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.branch = res.data;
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
      id: this.branch['id'],
      name: this.branch['name'],
      usersIDs: this.branch['users'].map((b: any) => b.id),
    });
    this.form.updateValueAndValidity();
  }

  UpdateBranchUsers() {
    // this.spinnerService.show();
    var data: any = {
      branchId: this.form.value['id'],
      usersIds: this.form.value['usersIDs'],
    };
    this.httpService.POST(BranchController.updateBranchUsers, data).subscribe({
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

  filterUsers(event: any) {
    if (!event) {
      this.filteredUsers = this.users;
    } else {
      const search = event.toLowerCase();
      this.filteredUsers = this.users.filter((emp) =>
        `${emp.name}`.toLowerCase().includes(search)
      );
    }
  }
}
