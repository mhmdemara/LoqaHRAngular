import { Component, Inject, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-add-shift-line',
  templateUrl: './add-shift-line.component.html',
  styleUrls: ['./add-shift-line.component.scss'],
})
export class AddShiftLineComponent extends BaseService implements OnInit {
  form: FormGroup;
  model: 'create' | 'update' = 'create';

  constructor(
    @Inject(MAT_DIALOG_DATA) public defaults: any,
    public override injector: Injector,
    private dialogRef: MatDialogRef<AddShiftLineComponent>,
    public httpService: HttpService,
    public fb: FormBuilder,
    public directionService: DirectionService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.initForm();
    if (this.defaults) {
      this.model = 'update';
      this.setFormData();
    } else {
      this.model = 'create';
      //this.isCreateMode();
    }
  }

  initForm() {
    this.form = this.fb.group({
      from: new FormControl('', Validators.compose([Validators.required])),
      to: new FormControl('', Validators.compose([Validators.required])),
    });
  }

  submit() {
    var from: any = this.form.value['from'];
    var to: any = this.form.value['to'];

    const [fromHours, fromMinutes] = from.split(':').map(Number);
    const [toHours, toMinutes] = to.split(':').map(Number);

    const fromTotalMinutes = fromHours * 60 + fromMinutes;
    const toTotalMinutes = toHours * 60 + toMinutes;

    let diff = toTotalMinutes - fromTotalMinutes;

    // Optional: handle overnight ranges (e.g. 22:00 to 06:00)
    if (diff < 0) {
      diff += 24 * 60;
    }

    const hours = Math.floor(diff / 60);
    const minutes = diff % 60;

    this.dialogRef.close({ from, to, hours, minutes, totalMinutes: diff });
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }

  setFormData() {
    this.form.patchValue({
      from: this.defaults['from'],
      to: this.defaults['to'],
    });
  }
}
