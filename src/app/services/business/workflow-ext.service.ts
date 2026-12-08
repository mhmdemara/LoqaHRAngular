import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { Observable, catchError, map, shareReplay, throwError } from 'rxjs';
import {
  ApiResponse, ConditionField, CreateDelegation, MyDelegations, TargetEntity, UserLookup,
  ValidateConditionResult, WorkflowDelegation,
} from '../../pages/workflow-ext/workflow-ext.models';
import { BaseURL } from 'src/base/config/BaseURL';

/** Base URL of the ESS Web API, e.g. { provide: WF_API_BASE, useValue: environment.apiUrl } */
export const WF_API_BASE = new InjectionToken<string>(BaseURL); //'WF_API_BASE');

export interface WfError { message: string; details?: string[]; }

@Injectable({ providedIn: 'root' })
export class WorkflowExtService {
  private readonly root: string;
  private targets$?: Observable<TargetEntity[]>;
  private fieldsCache = new Map<string, Observable<ConditionField[]>>();

  constructor(private http: HttpClient, @Optional() @Inject(WF_API_BASE) apiBase: string | null) {
    this.root = (apiBase ?? '').replace(/\/+$/, '') + '/';
  }

  // ------------------------------------------------ delegation
  getMyDelegations() { return this.get<MyDelegations>('WorkflowDelegation/getMyDelegations'); }

  getAllDelegations(state?: string, userId?: number, pageIndex = 1, pageSize = 25) {
    return this.raw<WorkflowDelegation[]>('get', 'WorkflowDelegation/getAll', undefined, { state, userId, pageIndex, pageSize })
      .pipe(map(r => ({ items: r.data ?? [], total: r.dataPages?.total ?? r.data?.length ?? 0 })));
  }

  createDelegation(model: CreateDelegation) { return this.post<number>('WorkflowDelegation/create', model); }
  revokeDelegation(id: number) { return this.raw<unknown>('post', `WorkflowDelegation/revoke/${id}`, {}).pipe(map(r => r.message)); }
  searchUsers(search: string) { return this.get<UserLookup[]>('WorkflowDelegation/searchUsers', { search }); }

  // ------------------------------------------------ conditions
  getTargetEntities(): Observable<TargetEntity[]> {
    return (this.targets$ ??= this.get<TargetEntity[]>('WorkflowType/getTargetEntities').pipe(shareReplay(1)));
  }

  getConditionFields(targetEntity: string): Observable<ConditionField[]> {
    if (!this.fieldsCache.has(targetEntity)) {
      this.fieldsCache.set(targetEntity, this.get<ConditionField[]>('WorkflowType/getConditionFields', { targetEntity }).pipe(shareReplay(1)));
    }
    return this.fieldsCache.get(targetEntity)!;
  }

  validateCondition(targetEntity: string, condition: string, testEntityId?: number | null) {
    return this.post<ValidateConditionResult>('WorkflowType/validateCondition', { targetEntity, condition, testEntityId: testEntityId || null });
  }

  // ------------------------------------------------ helpers
  private get<T>(url: string, params?: object) { return this.raw<T>('get', url, undefined, params).pipe(map(r => r.data)); }
  private post<T>(url: string, body: unknown) { return this.raw<T>('post', url, body).pipe(map(r => r.data)); }

  private raw<T>(method: 'get' | 'post', url: string, body?: unknown, params?: object): Observable<ApiResponse<T>> {
    let p = new HttpParams();
    Object.entries(params ?? {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v)); });
    const req = method === 'get'
      ? this.http.get<ApiResponse<T>>(this.root + url, { params: p })
      : this.http.post<ApiResponse<T>>(this.root + url, body, { params: p });
    return req.pipe(
      map(r => { if (r && r.isSuccess === false) throw { message: r.message, details: r.data }; return r; }),
      catchError(e => throwError(() => toError(e))),
    );
  }
}

/** BaseController.BadRequest wraps the payload: { isSuccess:false, message:'error', data: ResponseDTO | string }. */
export function toError(e: unknown): WfError {
  if (e instanceof HttpErrorResponse) {
    const inner = e.error?.data;
    if (inner && typeof inner === 'object') return { message: inner.message || e.error.message, details: Array.isArray(inner.data) ? inner.data : undefined };
    if (typeof inner === 'string') return { message: inner };
    if (e.status === 403) return { message: 'You are not allowed to perform this action' };
    return { message: e.error?.message || e.message };
  }
  const x = e as { message?: string; details?: unknown };
  return { message: x?.message ?? 'Unexpected error', details: Array.isArray(x?.details) ? x.details.map(String) : undefined };
}
