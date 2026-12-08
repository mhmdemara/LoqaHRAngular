import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { AccountController } from 'src/base/APIs/AccountController';
import { BranchController } from 'src/base/APIs/BranchController';
import { CalendarController } from 'src/base/APIs/CalendarController';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { LeaveController } from 'src/base/APIs/LeaveController';
import { TeamController } from 'src/base/APIs/TeamController';
import { Genders } from 'src/base/data/Genders';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-add-edit-user',
  templateUrl: './add-edit-user.component.html',
  styleUrls: ['./add-edit-user.component.scss'],
})
export class AddEditUserComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  model: 'create' | 'update' = 'create';
  profileImage: string | ArrayBuffer | null = null;
  file: File | null = null;
  roles: any[] = [];
  branches: any[] = [];
  managers: any[] = [];
  filteredManagers: any[] = [];
  teams: any[] = [];
  schedules: any[] = [];
  leaves: any[] = [];
  Genders: any[] = Genders;
  id: any = null;
  employee: any = null;
  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    this.getLookups();
    this.getRouteSnapshot();

    this.form.controls['parentId'].valueChanges.subscribe((value) => {
      this.filterManagers(value);
    });
  }

  getRouteSnapshot() {
    this.id = this.activatedRoute.snapshot.paramMap.get('id');
    if (this.id == 'new') {
      this.model = 'create';
    } else {
      //Get user by id endpoint
      this.model = 'update';
      this.getEmployeeById();
    }
  }

  ngAfterViewInit() {}

  initForm() {
    const formControls: any = {
      username: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      designation: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      jobName: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      roleIDs: new FormControl<number[]>(
        [],
        Validators.compose([Validators.required])
      ),
      branchIDs: new FormControl<number[]>(
        [],
        Validators.compose([Validators.required])
      ),
      parentId: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      leaveTypeId: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      teamId: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      scheduleId: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      firstName: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      lastName: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      gender: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      phoneNumber: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      email: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      address: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      profilePic: new FormControl<File>(
        null,
        Validators.compose([Validators.required])
      ),
    };

    // Add password fields only in create mode
    if (this.model === 'create') {
      formControls.password = new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      );
      formControls.confirmPassword = new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      );

      // Make profile picture required only in create mode
      formControls.profilePic = new FormControl<File>(
        null,
        Validators.compose([Validators.required])
      );
    }

    this.form = this.fb.group(formControls);
  }

  getEmployeeById() {
    // this.spinnerService.show();
    var query: QueryParamDTO[] = [{ key: 'userId', value: this.id }];
    this.httpService.GET(EmployeeController.getById, query).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.employee = res.data;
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

  getLookups() {
    this.getAllBranchesDDL();
    this.getAllRoles();
    this.getAllManagers();
    this.getAllTeams();
    this.getAllSchedules();
    this.getAllLeaves();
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

  getAllRoles() {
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

  getAllManagers() {
    // this.spinnerService.show();
    this.httpService.GET(EmployeeController.getall).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.managers = this.filteredManagers = res.data;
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

  getAllTeams() {
    // this.spinnerService.show();
    this.httpService.GET(TeamController.getall).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.teams = res.data;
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

  getAllLeaves() {
    // this.spinnerService.show();
    this.httpService.GET(LeaveController.getLeaveTypes).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.leaves = res.data;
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

  ofFileSelected(event: Event) {
    this.file = (event.target as HTMLInputElement).files?.[0];
    if (this.file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.profileImage = reader.result; // Update image preview
        this.form.patchValue({ profilePic: this.file });
      };
      reader.readAsDataURL(this.file);
    }
  }

  setFormData() {
    this.form.patchValue({
      username: this.employee.userName,
      designation: this.employee.designation,
      jobName: this.employee.jobName,
      roleIDs: this.employee.roleIDs,
      branchIDs: this.employee.branchIDs,
      parentId: this.employee.parentId,
      leaveTypeId: this.employee.leaveTypeId,
      teamId: this.employee.teamId,
      scheduleId: this.employee.scheduleId,
      firstName: this.employee.firstName,
      lastName: this.employee.lastName,
      gender: this.employee.gender,
      phoneNumber: this.employee.phoneNumber,
      email: this.employee.email,
      address: this.employee.address,
    });
    this.form.updateValueAndValidity();
  }

  back() {
    this.router.navigateByUrl('/users/list');
  }

  submit() {
    var formValue: any = this.form.value;
    var formData: FormData = new FormData();

    formData.append('Id', '0');
    formData.append('AvailableLeaveCount', '0');
    formData.append('PrimarySalesTarget', '0');
    formData.append('SecondarySalesTarget', '0');
    formData.append('TeamId', formValue.teamId);
    formData.append('UserName', formValue.username);
    formData.append('Designation', formValue.designation);
    formData.append('ScheduleId', formValue.scheduleId);
    formData.append('FirstName', formValue.firstName);
    formData.append('LastName', formValue.lastName);
    formData.append('Address', formValue.address);
    formData.append('LeaveTypeId', formValue.leaveTypeId);
    formData.append('JobName', formValue.jobName);
    formData.append('AlternateNumber', '');
    formData.append('UniqueId', '');
    formData.append(
      'DateOfJoin',
      this.datePipe.transform(new Date(), 'yyyy-MM-dd')
    );
    formData.append('Dob', this.datePipe.transform(new Date(), 'yyyy-MM-dd'));
    formData.append('Email', formValue.email);
    formData.append('ParentId', formValue.parentId);
    formData.append('Gender', formValue.gender);
    formData.append('PhoneNumber', formValue.phoneNumber);
    formData.append('roleId', formValue.roleIDs);
    if (this.file) formData.append('File', this.file, this.file.name);

    if (this.model === 'create') {
      formData.append('Password', formValue.password);
      formData.append('ConfirmPassword', formValue.confirmPassword);
    }

    if (this.model === 'create') {
      this.addEmployee(formData);
    } else {
      this.updateEmployee(formData);
    }
  }

  addEmployee(data: any) {
    // this.spinnerService.show();
    this.httpService.POST(EmployeeController.create, data, [], true).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.back();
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

  updateEmployee(data: any) {
    // this.spinnerService.show();
    this.httpService.POST(EmployeeController.update, data, [], true).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.back();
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

  filterManagers(event: any) {

    if (!event) {
      this.filteredManagers = this.managers;
    } else {
      const search = event.toLowerCase();
      this.filteredManagers = this.managers.filter((emp) =>
        `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(search)
      );
    }
  }
}
