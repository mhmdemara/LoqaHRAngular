import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, filter } from 'rxjs';
import { EmployeeController } from 'src/base/APIs/EmployeeController';
import { Evaluation360Controller } from 'src/base/APIs/Evaluation360Controller';
import { WorkflowApprovalController } from 'src/base/APIs/WorkflowApprovalController';
import { LocalStorageEnum } from 'src/base/enums/LocalStorageEnum';
import { HttpService } from 'src/base/services/http.service';
import { NavBadge } from 'src/app/layouts/full/sidebar/nav-item/nav-item';

export type NavCounters = Record<NavBadge, number>;

/**
 * Data the side menu needs from the server:
 *  - counters (requests waiting for my approval, evaluations I still have to fill)
 *  - whether the user is a manager = has at least one employee under him (Employee/GetMyTeam).
 *
 * Refreshed on login / page load, after navigation (at most every 20 s) and on demand:
 *   inject(NavBadgeService).refresh()   // e.g. after approving a request
 */
@Injectable({ providedIn: 'root' })
export class NavBadgeService {
  readonly counters$ = new BehaviorSubject<NavCounters>({ pendingApprovals: 0, myEvaluations: 0 });
  readonly hasTeam$ = new BehaviorSubject<boolean>(this.cachedHasTeam());

  private lastRefresh = 0;
  private teamChecked = false;

  constructor(private http: HttpService, router: Router) {
    router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
      if (Date.now() - this.lastRefresh > 20000) this.refresh();
    });
  }

  refresh(): void {
    if (!localStorage.getItem(LocalStorageEnum.Access_Token)) return;
    this.lastRefresh = Date.now();

    this.http
      .GET(WorkflowApprovalController.pendingForApprove, [
        { key: 'PageIndex', value: 1 },
        { key: 'PageSize', value: 1 },
      ])
      .subscribe((res) => {
        if (!res.isSuccess) return;
        const total = res.dataPages?.total ?? (Array.isArray(res.data) ? res.data.length : 0);
        this.set('pendingApprovals', total);
      });

    this.http.GET(Evaluation360Controller.getMyEvaluations).subscribe((res) => {
      if (!res.isSuccess || !Array.isArray(res.data)) return;
      this.set('myEvaluations', res.data.filter((e: any) => e.status !== 'Submitted').length);
    });

    if (!this.teamChecked) this.checkTeam();
  }

  /** Call after login / logout so the next user does not see the previous user's menu. */
  reset(): void {
    this.teamChecked = false;
    this.lastRefresh = 0;
    this.counters$.next({ pendingApprovals: 0, myEvaluations: 0 });
    this.hasTeam$.next(this.cachedHasTeam());
  }

  private checkTeam(): void {
    this.teamChecked = true;
    this.http
      .GET(EmployeeController.GetMyTeam, [
        { key: 'PageIndex', value: 1 },
        { key: 'PageSize', value: 1 },
      ])
      .subscribe((res) => {
        if (!res.isSuccess) {
          this.teamChecked = false; // try again on the next refresh
          return;
        }
        const total = res.dataPages?.total ?? 0;
        const has = total > 0 || (Array.isArray(res.data) && res.data.length > 0);
        try {
          localStorage.setItem(this.teamKey(), has ? '1' : '0');
        } catch {}
        this.hasTeam$.next(has);
      });
  }

  private set(key: NavBadge, value: number): void {
    const c = this.counters$.value;
    if (c[key] !== value) this.counters$.next({ ...c, [key]: value });
  }

  /** Last known answer (per user) so the "My team" section does not blink on every page load. */
  private cachedHasTeam(): boolean {
    try {
      return localStorage.getItem(this.teamKey()) === '1';
    } catch {
      return false;
    }
  }

  private teamKey(): string {
    let id: unknown = localStorage.getItem(LocalStorageEnum.userId);
    try {
      const u = JSON.parse(localStorage.getItem(LocalStorageEnum.app_user) ?? 'null');
      id = id || u?.id || u?.userId || u?.UserId || u?.employeeId || u?.userName;
    } catch {}
    return 'ess.hasTeam.' + (id ?? '');
  }
}
