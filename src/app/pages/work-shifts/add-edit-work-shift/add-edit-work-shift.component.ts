import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { AddShiftLineComponent } from '../add-shift-line/add-shift-line.component';
import { CalendarController } from 'src/base/APIs/CalendarController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { EmployeeController } from 'src/base/APIs/EmployeeController';

@Component({
  selector: 'app-add-edit-work-shift',
  templateUrl: './add-edit-work-shift.component.html',
  styleUrls: ['./add-edit-work-shift.component.scss'],
})
export class AddEditWorkShiftComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  model: 'create' | 'update' = 'create';
  id: any = null;
  request: any = null;
  dayShifts: any[] = [];
  employees: any[] = [];
  filteredEmployees: any[] = [];
  formControl: FormControl = new FormControl();

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
  ) {
    super(injector);
  }

  ngOnInit() {
    this.getLookups();
    this.initForm();
    this.getRouteSnapshot();
  }

  getRouteSnapshot() {
    this.id = this.activatedRoute.snapshot.paramMap.get('id');
    this.addNewList();
    if (this.id == 'new') {
      this.model = 'create';
    } else {
      //Get user by id endpoint
      this.model = 'update';
      this.getById();
    }
  }

  getById() {
    // this.spinnerService.show();
    var queryParams: QueryParamDTO[] = [{ key: 'id', value: this.id }];
    this.httpService.GET(CalendarController.getByID, queryParams).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.request = res.data;
          this.setFormData();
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

  getAllEmployees() {
    // this.spinnerService.show();
    this.httpService.GET(EmployeeController.getDropDownList).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.employees = this.filteredEmployees = res.data;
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

  filterEmployees(event: any) {
    if (!event) {
      this.filteredEmployees = this.employees;
    } else {
      const search = event.toLowerCase();
      this.filteredEmployees = this.employees.filter((emp: any) =>
        `${emp.name}`.toLowerCase().includes(search),
      );
    }
  }

  getLookups() {
    this.getAllEmployees();
  }

  ngAfterViewInit() {}

  initForm() {
    this.form = this.fb.group({
      id: new FormControl<number>(0),
      name: new FormControl<string>(
        '',
        Validators.compose([Validators.required]),
      ),
      description: new FormControl<string>(
        '',
        Validators.compose([Validators.required]),
      ),
      employeeId: new FormControl<number>(
        null,
        Validators.compose([Validators.required]),
      ),
      isNightShift: new FormControl<boolean>(false),
    });
  }

  setFormData() {
    this.form.patchValue({
      id: this.request.id,
      name: this.request.title,
      description: this.request.description,
      employeeId: this.request.employeeId,
      isNightShift: this.request.isNightShift,
    });

    this.request.scheduleLines?.forEach((element: any, i: number) => {
      var index: number = this.dayShifts.findIndex(
        (x) => x.dayId == element.dayOfWeekID,
      );
      if (index > -1) {
        this.dayShifts[index].id = element.id;
        this.dayShifts[index].isOffDay = element.isOffDay;

        var diff = this.calculateDiff(element.startTime, element.endTime);
        var shift: any = {
          id: element.id,
          scheduleId: element.scheduleId,
          from: this.removeZeroSeconds(element.startTime),
          to: this.removeZeroSeconds(element.endTime),
          hours: diff.hours,
          minutes: diff.minutes,
          // totalMinutes: element.totalMinutes,
        };
        this.dayShifts[index].shifts.push(shift);
      }
    });

    this.form.updateValueAndValidity();
  }

  addNewList() {
    this.WeekDays.forEach((element: any) => {
      var item: any = {
        dayId: element.id,
        dayName: element.name,
        isOffDay: false,
        shifts: [],
      };
      this.dayShifts.push(item);
    });
  }

  back() {
    this.router.navigateByUrl('/work-shifts/work-shifts-list');
  }

  addDayShiftLine(index: number) {
    this.dialog
      .open(AddShiftLineComponent)
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        if (dto) {
          this.dayShifts[index].shifts.push({
            from: dto.from,
            to: dto.to,
            hours: dto.hours,
            minutes: dto.minutes,
            totalMinutes: dto.totalMinutes,
          });
        }
      });
  }

  editLine(dayIndex: number, lineIndex: number, item: any) {
    this.dialog
      .open(AddShiftLineComponent, { data: item })
      .afterClosed()
      .pipe()
      .subscribe((dto: any) => {
        if (dto) {
          var line = this.dayShifts[dayIndex].shifts[lineIndex];
          line.from = dto.from;
          line.to = dto.to;
          line.hours = dto.hours;
          line.minutes = dto.minutes;
          line.totalMinutes = dto.totalMinutes;
        }
      });
  }

  removeLine(dayIndex: number, lineIndex: number) {
    this.dayShifts[dayIndex].shifts.splice(lineIndex, 1);
  }

  removeZeroSeconds(time: string): string {
    // Check if format is HH:mm:ss and ends with ":00"
    if (/^\d{2}:\d{2}:00$/.test(time)) {
      return time.slice(0, 5); // Return "HH:mm"
    }
    return time; // Return original if not ending with ":00"
  }

  submit() {
    var formValue: any = this.form.value;
    var data: any = {
      id: formValue['id'],
      title: formValue['name'],
      description: formValue['description'],
      employeeId: formValue['employeeId'],
      isNightShift: formValue['isNightShift'],
      isAutoCheckOutEnabled: true,
      scheduleLines: [],
    };

    this.dayShifts.forEach((element: any, i: number) => {
      element.shifts.forEach((shift: any, j: number) => {
        var line: any = {
          id: shift.id,
          scheduleId: shift.scheduleId,
          isOffDay: element.isOffDay,
          dayOfWeekID: element.dayId,
          startTime: this.formatTimeFromString(shift.from),
          endTime: this.formatTimeFromString(shift.to),
          autoCheckOutTime: this.formatTimeFromString(shift.to),
        };
        data.scheduleLines.push(line);
      });
    });

    if (this.isCreateMode()) this.create(data);
    else if (this.isUpdateMode()) this.update(data);
  }

  formatTimeFromString(time: string): string | null {
    const date = new Date(`1970-01-01T${time}:00`);
    return this.datePipe.transform(date, 'HH:mm:ss');
  }

  create(data: any) {
    // this.spinnerService.show();
    this.httpService.POST(CalendarController.create, data).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.back();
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

  update(data: any) {
    // this.spinnerService.show();
    this.httpService.POST(CalendarController.update+`?id=${data.id}`, data).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.back();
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

  calculateDiff(from: any, to: any) {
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

    return { hours, minutes };
  }

  isCreateMode() {
    return this.model === 'create';
  }

  isUpdateMode() {
    return this.model === 'update';
  }
}
