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
import { BranchController } from 'src/base/APIs/BranchController';
import { MatPaginatorSize } from 'src/base/data/MatPaginatorSize';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { AddEditBranchComponent } from '../add-edit-branch/add-edit-branch.component';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { AssignUsersToBranchComponent } from '../assign-users-to-branch/assign-users-to-branch.component';

@Component({
  selector: 'app-branches-list',
  templateUrl: './branches-list.component.html',
  styleUrls: ['./branches-list.component.scss'],
})
export class BranchesListComponent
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
    'longitude',
    'latitude',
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
    this.httpService.GET(BranchController.getAllBranches).subscribe({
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

  remove(dto: any) {
    var queries: QueryParamDTO[] = [{ key: 'id', value: dto.id }];
    this.httpService.DELETE(BranchController.delete, queries).subscribe({
      next: (res: any) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.GetAll();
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

  edit(dto: any) {
    this.dialog
      .open(AddEditBranchComponent, { data: dto })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        this.GetAll();
      });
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
      .open(AddEditBranchComponent)
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        this.GetAll();
      });
  }

  assignUserToBranch(dto: any) {
    this.dialog
      .open(AssignUsersToBranchComponent, { data: dto })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
      });
  }
}
