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
import { FormBuilder } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort, Sort } from '@angular/material/sort';
import { clearanceRequests } from 'src/base/data/Clearance-data';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { ClearanceController } from 'src/base/APIs/ClearanceController';
import { ClearanceItemsListComponent } from '../../clearance-management/clearance-requests-list/clearance-items-list/clearance-items-list.component';

@Component({
  selector: 'app-clearance-requests-all',
  templateUrl: './clearance-requests-all.component.html',
  styleUrls: ['./clearance-requests-all.component.scss'],
})
export class ClearanceRequestsAllComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  MatPaginatorSize: any = MatPaginatorSize;
  dataSource: any[] = clearanceRequests;
  totalCount: number = 0;
  private _liveAnnouncer = inject(LiveAnnouncer);
  displayedColumns: string[] = [
    'id',
    'workerCodeID',
    'workerName',
    'transDate',
    'notes',
    'codeId',
    'workflowState',
  ];

  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;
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
    this.GetAll();
  }

  ngAfterViewInit() {}

  handlePaginator(paginator: any) {
    this.GetAll();
  }
  createObject()
  {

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
    // this.spinnerService.show();
    this.httpService.GET(ClearanceController.getAllRequests).subscribe({
      next: (res: any) => {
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
    this.dialog
      .open(ClearanceItemsListComponent, { data: dto })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {});
  }

  announceSortChange(sortState: Sort) {
    this.GetAll();
    if (sortState.direction) {
      this._liveAnnouncer.announce(`Sorted ${sortState.direction}ending`);
    } else {
      this._liveAnnouncer.announce('Sorting cleared');
    }
  }
}
