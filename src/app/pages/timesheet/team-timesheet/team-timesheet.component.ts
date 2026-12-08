import { SelectionModel } from '@angular/cdk/collections';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TimesheetController } from 'src/base/APIs/TimesheetController';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { TimesheetSummary, currentMonth, hm, monthKey, shiftMonth } from '../timesheet.utils';

/**
 * /timesheet/team — monthly timesheets of my direct reports (everyone for HR):
 * totals per employee, then approve / reject the month (HR can reopen an approved month).
 * An approved month is locked: no new punch corrections or overtime requests for it.
 */
@Component({
  selector: 'app-team-timesheet',
  templateUrl: './team-timesheet.component.html',
  styleUrls: ['../timesheet.scss'],
})
export class TeamTimesheetComponent implements OnInit {
  year = currentMonth().year;
  month = currentMonth().month;
  status = '';
  search = '';
  comment = '';
  rows: TimesheetSummary[] = [];
  loading = false;
  saving = false;
  selection = new SelectionModel<TimesheetSummary>(true, []);
  readonly isHr: boolean;
  readonly statuses = ['Open', 'Approved', 'Rejected'];
  readonly columns = ['select', 'worker', 'present', 'absent', 'missing', 'leave', 'worked', 'late', 'overtime', 'pending', 'status'];

  hm = hm;

  constructor(
    private http: HttpService,
    private alert: AlertService,
    private router: Router,
    private route: ActivatedRoute,
    auth: AuthService
  ) {
    this.isHr = auth.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.SuperAdmin]);
  }

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    if (q.get('year') && q.get('month')) {
      this.year = +q.get('year')!;
      this.month = +q.get('month')!;
    }
    this.load();
  }

  get monthValue(): string {
    return monthKey(this.year, this.month);
  }

  get visible(): TimesheetSummary[] {
    const s = this.search.trim().toLowerCase();
    return !s ? this.rows : this.rows.filter((r) => `${r.workerName} ${r.workerCode} ${r.departmentCode}`.toLowerCase().includes(s));
  }

  /** the month has ended (it can be approved) */
  get monthEnded(): boolean {
    return new Date(this.year, this.month, 1) <= new Date();
  }

  get selectedOpen(): TimesheetSummary[] {
    return this.selection.selected.filter((r) => r.periodStatus !== 'Approved');
  }

  get selectedApproved(): TimesheetSummary[] {
    return this.selection.selected.filter((r) => r.periodStatus === 'Approved');
  }

  get totals() {
    const v = this.visible;
    return {
      open: v.filter((r) => r.periodStatus === 'Open').length,
      approved: v.filter((r) => r.periodStatus === 'Approved').length,
      pending: v.reduce((a, r) => a + r.pendingCorrections + r.pendingOvertime, 0),
      missing: v.reduce((a, r) => a + r.missingPunchDays, 0),
    };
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
    this.loading = true;
    this.selection.clear();
    const params = [
      { key: 'year', value: this.year },
      { key: 'month', value: this.month },
      { key: 'status', value: this.status },
    ];
    this.http.GET(TimesheetController.team, params).subscribe((res) => {
      this.loading = false;
      this.rows = res.isSuccess && Array.isArray(res.data) ? res.data : [];
      if (!res.isSuccess) this.alert.fromResponse(res);
    });
  }

  open(r: TimesheetSummary): void {
    this.router.navigate(['/timesheet/employee', r.userId], { queryParams: { year: this.year, month: this.month } });
  }

  // ------------------------------------------------------------------ selection

  canSelect(r: TimesheetSummary): boolean {
    return r.periodStatus !== 'Approved' || this.isHr;
  }

  allSelected(): boolean {
    const sel = this.visible.filter((r) => this.canSelect(r));
    return sel.length > 0 && sel.every((r) => this.selection.isSelected(r));
  }

  toggleAll(): void {
    if (this.allSelected()) this.selection.clear();
    else this.visible.filter((r) => this.canSelect(r)).forEach((r) => this.selection.select(r));
  }

  // ------------------------------------------------------------------ decisions

  async approve(): Promise<void> {
    const rows = this.selectedOpen;
    if (!rows.length) return;
    const blocked = rows.filter((r) => r.pendingCorrections + r.pendingOvertime > 0);
    if (blocked.length) {
      this.alert.error('timesheet.msg.hasPending', blocked.map((r) => r.workerName ?? String(r.userId)));
      return;
    }
    const ok = await this.alert.confirm('timesheet.confirmApprove', { count: rows.length });
    if (ok) this.decide(TimesheetController.approve, rows, 'timesheet.msg.approved');
  }

  async reject(): Promise<void> {
    const rows = this.selectedOpen;
    if (!rows.length) return;
    if (!this.comment.trim()) {
      this.alert.error('timesheet.msg.commentRequired');
      return;
    }
    const ok = await this.alert.confirm('timesheet.confirmReject', { count: rows.length }, 'timesheet.reject', true);
    if (ok) this.decide(TimesheetController.reject, rows, 'timesheet.msg.rejected');
  }

  async reopen(): Promise<void> {
    const rows = this.selectedApproved;
    if (!rows.length) return;
    const ok = await this.alert.confirm('timesheet.confirmReopen', { count: rows.length });
    if (ok) this.decide(TimesheetController.reopen, rows, 'timesheet.msg.reopened');
  }

  private decide(url: string, rows: TimesheetSummary[], successKey: string): void {
    const body = { year: this.year, month: this.month, userIds: rows.map((r) => r.userId), comment: this.comment.trim() || null };
    this.saving = true;
    this.http.POST(url, body).subscribe((res) => {
      this.saving = false;
      if (this.alert.fromResponse(res, successKey)) {
        this.comment = '';
        this.load();
      }
    });
  }

  private setMonth(year: number, month: number): void {
    this.year = year;
    this.month = month;
    this.router.navigate([], { relativeTo: this.route, queryParams: { year, month }, replaceUrl: true });
    this.load();
  }
}
