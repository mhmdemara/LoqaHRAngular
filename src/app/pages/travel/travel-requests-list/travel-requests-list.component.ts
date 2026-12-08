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
import { TravelController } from 'src/base/APIs/TravelController';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-travel-requests-list',
  templateUrl: './travel-requests-list.component.html',
  styleUrls: ['./travel-requests-list.component.scss'],
})
export class TravelRequestsListComponent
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
    'workerCodeID',
    'workerName',
    'travelDate',
    'travelTo',
    //'travelDays',
    'travelToDate',
    'comments',
    'createdOn',
    'status',
    'approvedBy',
    'approvedOn',
    'actions',
  ];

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
    this.GetAll();
  }

  ngAfterViewInit() {}

  initForm() {
    this.form = this.fb.group({
      searchKey: new FormControl<string>(''),
      isPublic: new FormControl<number[]>([]),
      fromDate: new FormControl<Date>(null),
      toDate: new FormControl<Date>(null),
      pageIndex: new FormControl<number>(1),
      pageSize: new FormControl<number>(10),
    });
  }

  handlePaginator(paginator: any) {
    this.GetAll();
  }

  GetAll() {
    var queryParams: QueryParamDTO[] = this.getQueryParams();
    // this.spinnerService.show();

    console.log(queryParams);
    this.httpService
      .GET(TravelController.getTravelRequests, queryParams)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            this.dataSource = res.data;
            this.totalCount = res.dataPages?.total;
          } else {
            //this.swalService.alertWithError(res.message ?? '');
          }
          //this.spinnerService.hide();
        },
        error: (error: Error) => {
        },
      });
  }

  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [];

    var pageIndex: QueryParamDTO = {
      key: 'pageIndex',
      value: this.form.value['pageIndex']  ?? 1,
    };
    
    queryParams.push(pageIndex);

    var pageSize: QueryParamDTO = {
      key: 'pageSize',
      value: this.form.value['pageSize'] ?? this.initialPageSize,
    };
    queryParams.push(pageSize);

   
    if (this.form.value['name']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['name'],
      };
      queryParams.push(name);
    }

    if (this.form.value['fromDate']) {
      var fromDate: QueryParamDTO = {
        key: 'fromDate',
        value: this.form.value['fromDate'],
      };
      queryParams.push(fromDate);
    }

    if (this.form.value['toDate']) {
      var toDate: QueryParamDTO = {
        key: 'toDate',
        value: this.form.value['toDate'],
      };
      queryParams.push(toDate);
    }

    if (this.form.value['isPublic']) {
      var isPublic: QueryParamDTO = {
        key: 'isPublic',
        value: this.form.value['isPublic'] ?? [],
      };
      queryParams.push(isPublic);
    }


    

    // Sorting parameters
    if (this.form.value['sortKey'] != null) {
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

  viewDetails(dto: any) {
    // this.dialog
    //   .open(LeaveRequestDetailsComponent, { data: dto })
    //   .afterClosed()
    //   .pipe()
    //   .subscribe((dto: any) => {});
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
}
