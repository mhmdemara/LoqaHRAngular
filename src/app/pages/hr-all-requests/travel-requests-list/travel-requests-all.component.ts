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
import { TravelController } from 'src/base/APIs/TravelController';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-travel-requests-all',
  templateUrl: './travel-requests-all.component.html',
  styleUrls: ['./travel-requests-all.component.scss'],
})
export class TravelRequestsAllComponent
  extends BaseService
  implements OnInit, AfterViewInit {
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;
  dataSource: any[] = [];
  totalCount: number = 0;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = [
    'NO.',
    'workerCodeID',
    'workerName',
    'travelDate',
    'travelToDate',
    'travelTo',
    'comments',
    'createdOn',
    'status',
    'approvedBy',
    'approvedOn',
    'actions',
    //'travelDays',
  ];
  initialPageSize: any = 25;

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private exportService: ExportService,
    private datePipe: DatePipe
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    this.GetAll();
  }

  ngAfterViewInit() { }

  initForm() {
    this.form = this.fb.group({
      searchKey: new FormControl<string>(''),
      //isPublic: new FormControl<number[]>([]),
      // fromDate: new FormControl<Date>(null),
      //toDate: new FormControl<Date>(null),
      pageIndex: new FormControl<number>(1),
      pageSize: new FormControl<number>(25),
    });
  }

  handlePaginator(paginator: any) {
    this.GetAll();
  }

  GetAll() {
    var queryParams: QueryParamDTO[] = this.getQueryParams();
    this.httpService.GET(TravelController.getAllTravelRequests, queryParams).subscribe({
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
    this.router.navigate(['/hr/travel-request-details', dto.id]);
  }

  announceSortChange(sortState: Sort) {
    this.GetAll();
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }
  exportExcel() {
    this.exportService.exportExcel('data-table', 'Business Trip History.xlsx');
  }
  reset() {
    this.form.reset();
    this.GetAll();
  }
  getQueryParams(): QueryParamDTO[] {
    var queryParams: QueryParamDTO[] = [];

    if (this.form.value['searchKey']) {
      var name: QueryParamDTO = {
        key: 'SearchProperty',
        value: this.form.value['searchKey'],
      };
      queryParams.push(name);
    }
    var pageIndex: QueryParamDTO = {
      key: 'pageIndex',
      value: this.form.value['pageIndex']  ?? 1,
    };
    queryParams.push(pageIndex);

    var pageSize: QueryParamDTO = {
      key: 'pageSize',
      value: this.paginator.pageSize ?? this.initialPageSize,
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
