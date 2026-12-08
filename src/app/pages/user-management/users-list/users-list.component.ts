import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DatePipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  inject,
  Injector,
  OnInit,
  ViewChild,
} from '@angular/core';
import { FormGroup, FormBuilder, FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { ExportService } from 'src/app/services/business/export.service';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { ImageBaseURL } from 'src/base/config/ImageURL';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';
import { AssignBranchesToUserComponent } from '../assign-branches-to-user/assign-branches-to-user.component';
import { AssignRolesToUserComponent } from '../assign-roles-to-user/assign-roles-to-user.component';
@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.scss'],
})
export class UsersListComponent
  extends BaseService
  implements OnInit, AfterViewInit {
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;
  dataSource: any[] = [];
  totalCount: number = 0;
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  sortActive: string = '';
  sortDirection: 'asc' | 'desc' | '' = '';
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;
  ImageBaseURL: string = ImageBaseURL;
  noImagePlaceholder: string = 'assets/images/profile/No-Image-Placeholder.png';
  displayedColumns: string[] = [
    'NO.',
    'workerCodeID',
    'firstName',
    //'lastName',
    'userName',
    //'email',
    'phoneNumber',
    'actions',
  ];
  excelFile: File | null = null;

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private exportService: ExportService,
    private alert: AlertService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    this.handlePaginator(this.paginator);
  }

  ngAfterViewInit() {
    // Initialize sort if needed
    if (this.sort) {
      this.sort.sortChange.subscribe(() => {
        this.handleSort(this.sort);
      });
    }
  }
  initForm() {
    this.form = this.fb.group({
      name: new FormControl<string>(null),
      isPublic: new FormControl<number[]>([]),
      fromDate: new FormControl<Date>(null),
      toDate: new FormControl<Date>(null),
      pageIndex: new FormControl<number>(1),
      pageSize: new FormControl<number>(this.initialPageSize),
      sortKey: new FormControl<string>(null),
      sortDirection: new FormControl<string>(null),
    });
  }

  handlePaginator(paginator: any) {
    this.form.patchValue({
      pageIndex: paginator.pageIndex + 1,
      pageSize: paginator.pageSize,
    });
    this.GetAll();
  }

  GetAll() {
    var queryParams: QueryParamDTO[] = this.getQueryParams();
    // this.spinnerService.show();
    this.httpService.GET(EmployeeController.getall, queryParams).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.dataSource = res.data;
          this.totalCount = res.dataPages?.total;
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

  handleSort(sort: Sort) {
    this.sortActive = sort.active;
    this.sortDirection = sort.direction as 'asc' | 'desc' | '';

    // Update form with sort values
    this.form.patchValue({
      sortKey: sort.active,
      sortDirection: sort.direction,
    });

    // Reset to first page when sorting changes
    if (this.paginator) {
      this.paginator.pageIndex = 0;
    }

    this.GetAll();
  }

  announceSortChange(sortState: Sort) {
    this.GetAll();
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }

  reset() {
    this.form.reset();
    this.GetAll();
  }

  createObject() {
    this.router.navigateByUrl('users/user/new');
  }

  importExcelUsers(event: any) {
    this.excelFile = (event.target as HTMLInputElement).files?.[0];
    if (this.excelFile) {
      const reader = new FileReader();
      reader.onload = () => { };
      reader.readAsDataURL(this.excelFile);
    }
  }

  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [];

    if (this.form.value['name']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['name'],
      };
      queryParams.push(name);
    }

    var pageIndex: QueryParamDTO = {
      key: 'PageIndex',
      value: this.form.value['pageIndex'] ?? 1,
    };
    queryParams.push(pageIndex);

    var pageSize: QueryParamDTO = {
      key: 'PageSize',
      value: this.form.value['pageSize'] ?? this.initialPageSize,
    };
    queryParams.push(pageSize);

    // Sorting parameters
    if (
      this.form.value['sortKey'] != null &&
      this.form.value['sortDirection'] != null
    ) {
      var sortKey: QueryParamDTO = {
        key: 'SortProperty',
        value: this.form.value['sortKey'],
      };
      queryParams.push(sortKey);

      var sortDirection: QueryParamDTO = {
        key: 'IsAscending',
        value: this.form.value['sortDirection'] === 'asc' ? 'true' : 'false',
      };
      queryParams.push(sortDirection);
    }

    return queryParams;
  }

  assignBranches(user: any) {
    this.dialog
      .open(AssignBranchesToUserComponent, { data: user })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        this.GetAll();
      });
  }

  editEmployee(user: any) {
    this.router.navigateByUrl(`users/user/${user.id}`);
  }

  assignRoles(user: any) {
    this.dialog
      .open(AssignRolesToUserComponent, { data: user })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        this.GetAll();
      });
  }

  exportExcel() {
    this.exportService.exportExcel('data-table', 'Users.xlsx');
  }

  async blockUser(user: any) {
    if (!(await this.alert.confirm('users.confirmBlock', { name: user.lastName ?? user.userName ?? '' }, 'actions.block', true))) return;
    const queryParams: QueryParamDTO[] = [{ key: 'userId', value: user.id }];
    this.httpService.GET(EmployeeController.block, queryParams).subscribe((res) => {
      if (this.alert.fromResponse(res, 'users.blocked')) this.GetAll();
    });
  }

  async DeleteDevice(workerCodeID: any) {
    if (!(await this.alert.confirm('users.confirmDeleteDevice', null, 'actions.DeleteDevice', true))) return;
    const data: any = { deviceId: '', userID: workerCodeID };
    this.httpService
      .POST(EmployeeController.DeleteByUserID, data)
      .subscribe((res) => this.alert.fromResponse(res, 'users.deviceDeleted'));
  }
}
