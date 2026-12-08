
import { AfterViewInit, Component, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { AlertService } from 'src/base/services/alert.service';

@Component({
  selector: 'app-add-edit-profile',
  templateUrl: './add-edit-profile.component.html',
  styleUrls: ['./add-edit-profile.component.scss'],
})
export class AddEditProfileComponent
  extends BaseService
  implements OnInit, AfterViewInit {
  form: FormGroup = null;
  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private alert: AlertService,
  ) {
    super(injector);
  }
  ngAfterViewInit(): void {
  }


  ngOnInit() {
    this.initForm();
    this.setFormData();
  }

  initForm() {
    this.form = this.fb.group({
      userName: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      phoneNumber: new FormControl<string>(
        null,
        Validators.compose([Validators.required])
      ),
    });
  }

  submit() {
    this.create();
  }

  setFormData() {
    this.form.patchValue({
      userName: this.form.value['userName'],
      phoneNumber: this.form.value['phoneNumber'],
    });
  }

  create() {
    var data: any = {
      userName: this.form.value['userName'],
      phoneNumber: this.form.value['phoneNumber'],
    };
    this.httpService.POST(EmployeeController.UpdateProfile, data).subscribe((res) => this.alert.fromResponse(res, 'shared.savedSuccessfully'));
  }
}
