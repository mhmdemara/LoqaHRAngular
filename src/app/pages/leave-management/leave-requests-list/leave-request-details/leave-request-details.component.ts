import { Component, Inject, Injector, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { BaseImageURL } from 'src/base/config/BaseURL';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-leave-request-details',
  templateUrl: './leave-request-details.component.html',
  styleUrls: ['./leave-request-details.component.scss'],
})
export class LeaveRequestDetailsComponent
  extends BaseService
  implements OnInit
{
  imageBaseUrl: string;
  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<LeaveRequestDetailsComponent>,
    public httpService: HttpService,
    public fb: FormBuilder,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.imageBaseUrl = BaseImageURL;
  }
}
