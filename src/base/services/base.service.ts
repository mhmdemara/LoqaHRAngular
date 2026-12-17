import { ChangeDetectorRef, Injectable, Injector } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LocalStorageEnum } from '../enums/LocalStorageEnum';
import { WeekDays } from '../data/WeekDays';

@Injectable({
  providedIn: 'root',
})
export class BaseService {
  userId: string = '';
  public _ref: ChangeDetectorRef;
  public router: Router;
  public activatedRoute: ActivatedRoute;

  username: string = '';
  WeekDays = WeekDays;

  public copyIcon: string = 'assets/images/actions/copy.png';
  public csvIcon: string = 'assets/images/actions/csv.png';
  public printIcon: string = 'assets/images/actions/print.png';
  public excelIcon: string = 'assets/images/actions/excel.png';
  public pdfIcon: string = 'assets/images/actions/pdf.png';
  public editIcon: string = '/assets/images/actions/line/edit.svg';

  public pending: string = 'Pending';
  public pendingApproval: string = 'PendingApproval';
  public submitted: string = 'Submitted';
  public approved: string = 'Approved';
  public rejected: string = 'Rejected';

  constructor(public injector: Injector) {
    this.userId = localStorage.getItem(LocalStorageEnum.userId);
    this._ref = this.injector.get(ChangeDetectorRef);
    this.router = this.injector.get(Router);
    this.activatedRoute = this.injector.get(ActivatedRoute);
  }

  getUsername(): string {
    var user: any = JSON.parse(localStorage.getItem(LocalStorageEnum.app_user));
    if (user) {
      this.username = `${user.firstName} ${user.lastName}`;
    }
    return this.username;
  }
  getUserId(): string {
    var user: any = JSON.parse(localStorage.getItem(LocalStorageEnum.app_user));
    if (user) {
      this.userId = user.id;
    }
    return this.userId;
  }
}
