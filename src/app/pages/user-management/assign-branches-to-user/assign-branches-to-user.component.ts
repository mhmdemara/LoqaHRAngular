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
  selector: 'app-assign-branches-to-user',
  templateUrl: './assign-branches-to-user.component.html',
  styleUrls: ['./assign-branches-to-user.component.scss'],
})
export class AssignBranchesToUserComponent
  extends BaseService
  implements OnInit
{
  form: FormGroup;
  model: 'create' | 'update' = 'create';
  branches: any[] = [];
  user: any = null;
  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AssignBranchesToUserComponent>,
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
      this.getUserBranches(this.defaults.id);
    }
  }

  getLookups() {
    this.getAllBranchesDDL();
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
      branchesIDs: new FormControl<number[]>(
        [],
        Validators.compose([Validators.required])
      ),
    });
  }

  submit() {
    this.UpdateUserBranch();
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }

  getAllBranchesDDL() {
    // this.spinnerService.show();
    this.httpService.GET(BranchController.getAllBranchesDDL).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.branches = res.data;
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

  getUserBranches(id: number) {
    // this.spinnerService.show();
    this.httpService
      .GET(`${BranchController.getUserBranches}/${id}`)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            //this.spinnerService.hide();
            //this.swalService.alertWithSuccess(res.message ?? '');
            this.user = res.data;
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
      name: this.user['name'],
      branchesIDs: this.user['branches'].map((b: any) => b.id),
    });
    this.form.updateValueAndValidity();
  }

  UpdateUserBranch() {
    // this.spinnerService.show();
    var data: any = {
      userId: this.form.value['id'],
      userBranchIds: this.form.value['branchesIDs'],
    };
    this.httpService.POST(BranchController.updateUserBranch, data).subscribe({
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
