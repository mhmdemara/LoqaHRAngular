import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { TimesheetController } from 'src/base/APIs/TimesheetController';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { TimesheetDay, TimesheetDetails, currentMonth, dayKey, hm, monthKey, shiftMonth } from '../timesheet.utils';

/**
 * A month of one employee, day by day.
 *   /timesheet/my                    my month (with "request a correction / overtime" on each day)
 *   /timesheet/employee/:id          a team member's month (manager / HR), read only
 * ?year=&month= picks the month.
 */
@Component({
  selector: 'app-timesheet-month-view',
  templateUrl: './month-view.component.html',
  styleUrls: ['../timesheet.scss'],
})
export class MonthViewComponent implements OnInit, OnDestroy {
  year = currentMonth().year;
  month = currentMonth().month;
  userId: number | null = null;
  data: TimesheetDetails | null = null;
  loading = false;
  readonly columns = ['date', 'status', 'scheduled', 'in', 'out', 'worked', 'late', 'early', 'overtime', 'actions'];

  hm = hm;
  dayKey = dayKey;
  private destroy$ = new Subject<void>();

  constructor(private route: ActivatedRoute, private router: Router, private http: HttpService, private alert: AlertService) {}

  get isMine(): boolean {
    return this.userId == null;
  }

  get locked(): boolean {
    return this.data?.periodStatus === 'Approved';
  }

  get monthValue(): string {
    return monthKey(this.year, this.month);
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((p) => {
      const id = p.get('id');
      this.userId = id ? +id : null;
      const q = this.route.snapshot.queryParamMap;
      if (q.get('year') && q.get('month')) {
        this.year = +q.get('year')!;
        this.month = +q.get('month')!;
      }
      this.load();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  move(by: number): void {
    const m = shiftMonth(this.year, this.month, by);
    this.setMonth(m.year, m.month);
  }

  pick(value: string): void {
    const [y, m] = (value || '').split('-').map(Number);
    if (y && m) this.setMonth(y, m);
  }

  load(): void {
    const params = [
      { key: 'year', value: this.year },
      { key: 'month', value: this.month },
    ];
    if (!this.isMine) params.push({ key: 'userId', value: this.userId! });
    this.loading = true;
    this.http.GET(this.isMine ? TimesheetController.mine : TimesheetController.employee, params).subscribe((res) => {
      this.loading = false;
      this.data = res.isSuccess ? res.data : null;
      if (!res.isSuccess) this.alert.fromResponse(res);
    });
  }

  /** opens the request form of the ESS screens with the day filled in */
  requestCorrection(d: TimesheetDay): void {
    this.router.navigate(['/requests/attendanceCorrection'], { queryParams: { add: 1, attendanceDate: dayKey(d.date) } });
  }

  requestOvertime(d: TimesheetDay): void {
    this.router.navigate(['/requests/overtime'], { queryParams: { add: 1, workDate: dayKey(d.date) } });
  }

  canCorrect(d: TimesheetDay): boolean {
    return this.isMine && !this.locked && !d.hasPendingCorrection && ['Absent', 'MissingPunch', 'Present'].includes(d.status);
  }

  canAskOvertime(d: TimesheetDay): boolean {
    return this.isMine && !this.locked && d.status !== 'Leave';
  }

  isWeekend(d: TimesheetDay): boolean {
    return d.status === 'OffDay' || d.status === 'Holiday';
  }

  back(): void {
    this.router.navigate(['/timesheet/team'], { queryParams: { year: this.year, month: this.month } });
  }

  private setMonth(year: number, month: number): void {
    this.year = year;
    this.month = month;
    this.router.navigate([], { relativeTo: this.route, queryParams: { year, month }, replaceUrl: true });
    this.load();
  }
}
