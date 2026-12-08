import { Component, Inject, Injector, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { DEPARTMENT_CLEARANCE_SECTIONS } from 'src/base/data/DEPARTMENT_CLEARANCE_SECTIONS';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-clearance-items-list',
  templateUrl: './clearance-items-list.component.html',
  styleUrls: ['./clearance-items-list.component.scss'],
})
export class ClearanceItemsListComponent extends BaseService implements OnInit {
  clearanceItems: any[] = DEPARTMENT_CLEARANCE_SECTIONS;
  record: any = null;
  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<ClearanceItemsListComponent>,
    public httpService: HttpService,
    public fb: FormBuilder,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.record = this.getItems();
  }

  getItems() {
    var items: any = this.clearanceItems.filter(
      (x) => x.title == this.defaults.department
    )[0];
    return items;
  }
}
