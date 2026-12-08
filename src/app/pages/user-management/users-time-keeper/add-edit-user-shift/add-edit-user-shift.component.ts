import { Component, Inject, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { takeUntil } from 'rxjs';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { CalendarController } from 'src/base/APIs/CalendarController';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { TimeKeeperController } from 'src/base/APIs/TimeKeeperController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-add-edit-user-shift',
  templateUrl: './add-edit-user-shift.component.html',
  styleUrls: ['./add-edit-user-shift.component.scss'],
})
export class AddEditUserShiftComponent extends BaseService implements OnInit {
  form: FormGroup;
  formControl: FormControl = new FormControl();
  model: 'create' | 'update' = 'create';
  schedules: any[] = [];
  employees: any[] = [];
  filteredEmployees: any[] = [];
  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AddEditUserShiftComponent>,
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
      this.setFormData();
    } else {
      this.model = 'create';
      //this.isCreateMode();
    }
  }

  initForm() {
    this.form = this.fb.group({
      scheduleId: new FormControl(
        null,
        Validators.compose([Validators.required])
      ),
      userId: new FormControl(null, Validators.compose([Validators.required])),
    });
  }

  getLookups() {
    this.getAllEmployees();
    this.getAllSchedules();
  }

  getAllEmployees() {
    // this.spinnerService.show();
    this.httpService.GET(EmployeeController.getDropDownList).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.employees = this.filteredEmployees = res.data;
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

  getAllSchedules() {
    // this.spinnerService.show();
    this.httpService.GET(CalendarController.getAll).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.schedules = res.data;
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
      scheduleId: this.defaults['scheduleId'],
      userId: this.defaults['userId'],
    });
  }

  create() {
    // this.spinnerService.show();
    var data: any = {
      scheduleID: this.form.value['scheduleId'],
      userId: this.form.value['userId'],
    };

    // var data:FormData = new FormData();
    // data.append('ScheduleId',this.form.value['scheduleId'].toString());
    // data.append('UserId',this.form.value['userId'].toString());

    var queries: QueryParamDTO[] = [
      { key: 'scheduleID', value: this.form.value['scheduleId'] },
      { key: 'userId', value: this.form.value['userId'] },
    ];
    this.httpService.POST(TimeKeeperController.create, data).subscribe({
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
      scheduleId: this.form.value['scheduleId'],
      userId: this.form.value['userId'],
      id: this.defaults['id'],
    };
    this.httpService.POST(TimeKeeperController.update, data).subscribe({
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

  filterEmployees(event: any) {
    if (!event) {
      this.filteredEmployees = this.employees;
    } else {
      const search = event.toLowerCase();
      this.filteredEmployees = this.employees.filter((emp) =>
        `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(search)
      );
    }
  }
}
