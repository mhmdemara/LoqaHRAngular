import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import {
  ApiResponse, EvalAssignment, EvalCompetency, EvalCycle, EvalCycleDashboard, EvalEmployeeLookup, EvalForm,
  EvalJobName, EvalParticipant, EvalParticipantFilter, EvalParticipantReport, EvalRaterType, EvalTemplate,
  EvalTemplateListItem, GenerateParticipantsRequest, GenerateParticipantsResult, MyEvalResult, MyEvaluation,
  SaveEvalCycle, SaveEvaluationRequest, TeamEvalResult,
} from './evaluation360.models';
import { BaseURL } from 'src/base/config/BaseURL';

/**
 * Base URL of the ESS Web API (e.g. environment.apiUrl). Provide it once in app.config.ts / AppModule:
 *   { provide: EVAL360_API_BASE, useValue: environment.apiUrl }
 * The JWT / tenant headers are added by the application's existing HTTP interceptor.
 */
export const EVAL360_API_BASE = new InjectionToken<string>(BaseURL); //'EVAL360_API_BASE');

export interface Paged<T> { items: T[]; total: number; pageIndex: number; pageSize: number; }

@Injectable({ providedIn: 'root' })
export class Evaluation360Service {
  private readonly base: string;

  constructor(private http: HttpClient, @Optional() @Inject(EVAL360_API_BASE) apiBase: string | null) {
    const root = (apiBase ?? '').replace(/\/+$/, '');
    this.base = `${root}/Evaluation360/`;
  }

  // ------------------------------------------------ setup
  getCompetencies(activeOnly = false) { return this.get<EvalCompetency[]>('setup/getCompetencies', { activeOnly }); }
  saveCompetency(model: Partial<EvalCompetency>) { return this.post<number>('setup/saveCompetency', model); }
  deleteCompetency(id: number) { return this.postMessage(`setup/deleteCompetency/${id}`); }
  saveQuestion(model: Partial<EvalCompetency['questions'][number]>) { return this.post<number>('setup/saveQuestion', model); }
  deleteQuestion(id: number) { return this.postMessage(`setup/deleteQuestion/${id}`); }
  getTemplates() { return this.get<EvalTemplateListItem[]>('setup/getTemplates'); }
  getTemplate(id: number) { return this.get<EvalTemplate>(`setup/getTemplate/${id}`); }
  saveTemplate(model: EvalTemplate) { return this.post<number>('setup/saveTemplate', model); }
  deleteTemplate(id: number) { return this.postMessage(`setup/deleteTemplate/${id}`); }
  getJobNames() { return this.get<EvalJobName[]>('setup/getJobNames'); }
  searchEmployees(search: string) { return this.get<EvalEmployeeLookup[]>('setup/getEmployees', { search }); }

  // ------------------------------------------------ cycles
  getCycles() { return this.get<EvalCycle[]>('cycle/getCycles'); }
  getCycle(id: number) { return this.get<EvalCycle>(`cycle/getCycle/${id}`); }
  saveCycle(model: SaveEvalCycle) { return this.post<number>('cycle/saveCycle', model); }
  deleteCycle(id: number) { return this.postMessage(`cycle/deleteCycle/${id}`); }
  generateParticipants(model: GenerateParticipantsRequest) { return this.post<GenerateParticipantsResult>('cycle/generateParticipants', model); }

  getParticipants(filter: EvalParticipantFilter): Observable<Paged<EvalParticipant>> {
    return this.raw<EvalParticipant[]>('get', 'cycle/getParticipants', undefined, filter).pipe(
      map(r => ({
        items: r.data ?? [],
        total: r.dataPages?.total ?? (r.data?.length ?? 0),
        pageIndex: filter.pageIndex,
        pageSize: filter.pageSize,
      })),
    );
  }

  removeParticipant(id: number) { return this.postMessage(`cycle/removeParticipant/${id}`); }
  getAssignments(participantId: number) { return this.get<EvalAssignment[]>(`cycle/getAssignments/${participantId}`); }
  addAssignment(participantId: number, raterId: number, raterType: EvalRaterType) {
    return this.post<number>('cycle/addAssignment', { participantId, raterId, raterType });
  }
  removeAssignment(id: number) { return this.postMessage(`cycle/removeAssignment/${id}`); }
  launch(id: number) { return this.postMessage(`cycle/launch/${id}`); }
  close(id: number) { return this.postMessage(`cycle/close/${id}`); }
  reopen(id: number) { return this.postMessage(`cycle/reopen/${id}`); }
  publish(id: number) { return this.postMessage(`cycle/publish/${id}`); }
  cancel(id: number) { return this.postMessage(`cycle/cancel/${id}`); }
  sendReminders(id: number) { return this.postMessage(`cycle/sendReminders/${id}`); }
  getDashboard(id: number) { return this.get<EvalCycleDashboard>(`cycle/dashboard/${id}`); }
  exportResults(id: number): Observable<Blob> {
    return this.http.get(this.base + `cycle/exportResults/${id}`, { responseType: 'blob' })
      .pipe(catchError(e => throwError(() => this.toError(e))));
  }

  // ------------------------------------------------ rater / employee / manager
  getMyEvaluations() { return this.get<MyEvaluation[]>('getMyEvaluations'); }
  getForm(assignmentId: number) { return this.get<EvalForm>(`getForm/${assignmentId}`); }
  saveEvaluation(model: SaveEvaluationRequest) { return this.postMessage('saveEvaluation', model); }
  getMyResults() { return this.get<MyEvalResult[]>('getMyResults'); }
  getTeamResults(cycleId?: number) { return this.get<TeamEvalResult[]>('getTeamResults', cycleId ? { cycleId } : undefined); }
  getReport(participantId: number) { return this.get<EvalParticipantReport>(`getReport/${participantId}`); }

  // ------------------------------------------------ helpers
  private get<T>(url: string, params?: object): Observable<T> {
    return this.raw<T>('get', url, undefined, params).pipe(map(r => r.data));
  }

  private post<T>(url: string, body?: unknown): Observable<T> {
    return this.raw<T>('post', url, body ?? {}).pipe(map(r => r.data));
  }

  /** For actions where only the server message matters (launch, delete...). */
  private postMessage(url: string, body?: unknown): Observable<string> {
    return this.raw<unknown>('post', url, body ?? {}).pipe(map(r => r.message));
  }

  private raw<T>(method: 'get' | 'post', url: string, body?: unknown, params?: object): Observable<ApiResponse<T>> {
    const httpParams = this.toParams(params);
    const req = method === 'get'
      ? this.http.get<ApiResponse<T>>(this.base + url, { params: httpParams })
      : this.http.post<ApiResponse<T>>(this.base + url, body, { params: httpParams });
    return req.pipe(
      map(r => {
        if (r && r.isSuccess === false) throw { message: r.message, details: r.data };
        return r;
      }),
      catchError(e => throwError(() => this.toError(e))),
    );
  }

  private toParams(params?: object): HttpParams {
    let p = new HttpParams();
    if (!params) return p;
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
    });
    return p;
  }

  /**
   * BaseController.BadRequest wraps the payload: { isSuccess:false, message:'error', data: <ResponseDTO | string> }.
   * Returns { message, details } where details may hold the validation list.
   */
  toError(e: unknown): Eval360Error {
    if (e instanceof HttpErrorResponse) {
      const body = e.error;
      const inner = body?.data;
      if (inner && typeof inner === 'object') return { message: inner.message || body.message, details: toList(inner.data) };
      if (typeof inner === 'string') return { message: inner };
      if (typeof body === 'string') return { message: body };
      if (e.status === 403) return { message: 'You are not allowed to perform this action' };
      return { message: body?.message || e.message };
    }
    const anyE = e as Eval360Error;
    return { message: anyE?.message ?? 'Unexpected error', details: toList(anyE?.details) };
  }
}

export interface Eval360Error { message: string; details?: string[]; }

function toList(v: unknown): string[] | undefined {
  return Array.isArray(v) ? v.map(x => String(x)) : undefined;
}
