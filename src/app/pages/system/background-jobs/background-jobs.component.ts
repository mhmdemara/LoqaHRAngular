import { Component, OnDestroy, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { BackgroundJobsController } from 'src/base/APIs/BackgroundJobsController';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { AlertService } from 'src/base/services/alert.service';
import { HttpService } from 'src/base/services/http.service';
import { utc } from '../system.utils';

type JobStatus = 'Pending' | 'Processing' | 'Succeeded' | 'DeadLetter' | 'Cancelled';

interface JobRow {
  id: string;
  jobType: string;
  queue: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  runAt: string;
  lastError?: string;
  correlationId?: string;
  createdAt: string;
  completedAt?: string;
  durationMs?: number;
}

interface JobDetails extends JobRow {
  payload: string;
  result?: string;
}

interface RecurringRow {
  id: number;
  name: string;
  jobType: string;
  payload: string;
  queue?: string;
  intervalMinutes?: number;
  dailyAtUtc?: string;
  isActive: boolean;
  nextRunAt: string;
  lastRunAt?: string;
}

/**
 * /system/background-jobs — platform admin: queue health, failed jobs (retry / cancel) and recurring jobs.
 * Refreshes every 15 seconds while open.
 */
@Component({
  selector: 'app-background-jobs',
  templateUrl: './background-jobs.component.html',
  styleUrls: ['./background-jobs.component.scss'],
})
export class BackgroundJobsComponent implements OnInit, OnDestroy {
  readonly statuses: JobStatus[] = ['Pending', 'Processing', 'Succeeded', 'DeadLetter', 'Cancelled'];
  stats: any = null;
  rows: JobRow[] = [];
  total = 0;
  pageIndex = 0;
  pageSize = 25;
  status: JobStatus | '' = '';
  jobType = '';
  search = '';
  loading = false;
  recurring: RecurringRow[] = [];
  details: JobDetails | null = null;
  columns = ['createdAt', 'jobType', 'status', 'attempts', 'duration', 'actions'];
  utc = utc;
  now = () => new Date();

  private timer?: ReturnType<typeof setInterval>;

  constructor(private http: HttpService, private alert: AlertService) {}

  ngOnInit(): void {
    this.refresh();
    this.timer = setInterval(() => this.refresh(true), 15000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  refresh(silent = false) {
    this.http.GET(BackgroundJobsController.stats).subscribe((res) => {
      if (res.isSuccess) this.stats = res.data;
      else if (!silent) this.alert.fromResponse(res);
    });
    this.loadJobs(silent);
    this.http.GET(BackgroundJobsController.recurring).subscribe((res) => {
      if (res.isSuccess) this.recurring = res.data ?? [];
    });
  }

  loadJobs(silent = false) {
    const params: QueryParamDTO[] = [
      { key: 'pageIndex', value: this.pageIndex + 1 },
      { key: 'pageSize', value: this.pageSize },
      { key: 'status', value: this.status },
      { key: 'jobType', value: this.jobType },
      { key: 'search', value: this.search.trim() },
    ] as QueryParamDTO[];
    if (!silent) this.loading = true;
    this.http.GET(BackgroundJobsController.getAll, params).subscribe((res) => {
      this.loading = false;
      if (!res.isSuccess) {
        if (!silent) this.alert.fromResponse(res);
        return;
      }
      this.rows = res.data ?? [];
      this.total = res.dataPages?.total ?? this.rows.length;
    });
  }

  filterBy(status: JobStatus | '') {
    this.status = status;
    this.pageIndex = 0;
    this.loadJobs();
  }

  page(e: PageEvent) {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.loadJobs();
  }

  open(row: JobRow) {
    this.http.GET(BackgroundJobsController.getById, [{ key: 'id', value: row.id }]).subscribe((res) => {
      if (this.alert.fromResponse(res)) this.details = res.data;
    });
  }

  pretty(json?: string | null) {
    if (!json) return '';
    try {
      return JSON.stringify(JSON.parse(json), null, 2);
    } catch {
      return json;
    }
  }

  retry(row: JobRow) {
    this.http.POST(BackgroundJobsController.retry, JSON.stringify(row.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'jobs.retried')) this.refresh();
    });
  }

  async retryAllFailed() {
    if (!(await this.alert.confirm('jobs.confirmRetryAll', { count: this.stats?.deadLetter ?? 0 }))) return;
    this.http.POST(BackgroundJobsController.retryDeadLetters).subscribe((res) => {
      if (this.alert.fromResponse(res, 'jobs.retried')) this.refresh();
    });
  }

  async cancel(row: JobRow) {
    if (!(await this.alert.confirm('jobs.confirmCancel', { type: row.jobType }, 'actions.confirm', true))) return;
    this.http.POST(BackgroundJobsController.cancel, JSON.stringify(row.id)).subscribe((res) => {
      if (this.alert.fromResponse(res, 'jobs.cancelled')) this.refresh();
    });
  }

  trigger(rec: RecurringRow) {
    this.http.POST(BackgroundJobsController.triggerRecurring, rec.id).subscribe((res) => {
      if (this.alert.fromResponse(res, 'jobs.triggered')) this.refresh();
    });
  }

  toggle(rec: RecurringRow) {
    const body = { ...rec, isActive: !rec.isActive };
    this.http.POST(BackgroundJobsController.updateRecurring, body).subscribe((res) => {
      if (this.alert.fromResponse(res, 'shared.savedSuccessfully')) this.refresh();
    });
  }

  schedule(rec: RecurringRow) {
    return rec.dailyAtUtc ? { key: 'jobs.dailyAt', params: { time: rec.dailyAtUtc } } : { key: 'jobs.every', params: { minutes: rec.intervalMinutes } };
  }
}
