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
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { LeaveRequestDetailsComponent } from '../../leave-management/leave-requests-list/leave-request-details/leave-request-details.component';
import { CalendarController } from 'src/base/APIs/CalendarController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';

@Component({
  selector: 'app-work-shifts-list',
  templateUrl: './work-shifts-list.component.html',
  styleUrls: ['./work-shifts-list.component.scss'],
})
export class WorkShiftsListComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;
  dataSource: any[] = [];
  totalCount: number = 0;
  initialPageSize: number = this.MatPaginatorSize.pageSizeOptions[0];
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = [
    'NO.',
    'title',
    'description',
    'multiAttend',
    'actions',
  ];

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
  }

  ngAfterViewInit() {}

  initForm() {
    this.form = this.fb.group({
      name: new FormControl<string>(''),
      isPublic: new FormControl<number[]>([]),
      fromDate: new FormControl<Date>(null),
      toDate: new FormControl<Date>(null),
      pageIndex: new FormControl<number>(1),
      pageSize: new FormControl<number>(this.initialPageSize),
    });
    this.GetAll();
  }

  handlePaginator(paginator: any) {
    this.GetAll();
  }

  GetAll() {
    // var data = {
    //   sort: {
    //     sortKey: this.sort && this.sort.active ? this.sort.active : '',
    //     sortDirection:
    //       this.sort && this.sort.direction ? this.sort.direction : '',
    //   },
    //   paging: {
    //     pageIndex: this.paginator.pageIndex ?? 0,
    //     pageSize: this.paginator.pageSize ?? 10,
    //   },
    //   searchKey: this.form?.value['searchKey'] ?? '',
    //   fromDate: this.form?.value['fromDate']
    //     ? this.datePipe.transform(this.form?.value['fromDate'], 'yyyy-MM-dd')
    //     : null,
    //   toDate: this.form?.value['toDate']
    //     ? this.datePipe.transform(this.form?.value['toDate'], 'yyyy-MM-dd')
    //     : null,
    //   isPublic: this.form?.value['isPublic'] ?? [],
    // };
    var queryParams: QueryParamDTO[] = this.getQueryParams();

    // this.spinnerService.show();
    this.httpService.GET(CalendarController.getAll, queryParams).subscribe({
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

  viewDetails(dto: any) {
    // this.dialog
    //   .open(LeaveRequestDetailsComponent, { data: dto })
    //   .afterClosed()
    //   .pipe()
    //   .subscribe((dto: any) => {});
  }

  edit(dto: any) {
    this.router.navigateByUrl(`/work-shifts/${dto.id}`);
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
    this.router.navigateByUrl('/work-shifts/new');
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
}
