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
import { PermissionTypeController } from 'src/base/APIs/PermissionTypeController';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { AddEditPermissionTypeComponent } from './add-edit-permission-type/add-edit-permission-type.component';

@Component({
  selector: 'app-permission-type-list',
  templateUrl: './permission-type-list.component.html',
  styleUrls: ['./permission-type-list.component.scss'],
})
export class PermissionTypeListComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  MatPaginatorSize: any = MatPaginatorSize;
  dataSource: any[] = [];
  totalCount: number = 0;
  private _liveAnnouncer = inject(LiveAnnouncer);
  @ViewChild(MatSort) sort: MatSort;
  @ViewChild(MatPaginator, { static: true }) paginator: MatPaginator;

  displayedColumns: string[] = [
    'NO.',
    'name',
    'maxPerMonth',
    'maxPerYear',
    'maxPerRequest',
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
    this.GetAll();
    this.initForm();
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
    var data = {
      sort: {
        sortKey: this.sort && this.sort.active ? this.sort.active : '',
        sortDirection:
          this.sort && this.sort.direction ? this.sort.direction : '',
      },
      paging: {
        pageIndex: this.paginator.pageIndex ?? 0,
        pageSize: this.paginator.pageSize ?? 10,
      },
      searchKey: this.form?.value['searchKey'] ?? '',
      fromDate: this.form?.value['fromDate']
        ? this.datePipe.transform(this.form?.value['fromDate'], 'yyyy-MM-dd')
        : null,
      toDate: this.form?.value['toDate']
        ? this.datePipe.transform(this.form?.value['toDate'], 'yyyy-MM-dd')
        : null,
      isPublic: this.form?.value['isPublic'] ?? [],
    };
    // this.spinnerService.show();
    this.httpService.GET(PermissionTypeController.getall).subscribe({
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
    this.dialog
      .open(AddEditPermissionTypeComponent)
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        if (dto) {
          this.GetAll();
        }
      });
  }

  edit(dto: any) {
    this.dialog
      .open(AddEditPermissionTypeComponent, { data: dto })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        if (dto) {
          this.GetAll();
        }
      });
  }

  remove(dto: any) {
    // this.spinnerService.show();
    this.httpService.POST(PermissionTypeController.delete, dto.id).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.GetAll();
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
