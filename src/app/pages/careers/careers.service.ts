import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { CareersController } from 'src/base/APIs/RecruitmentController';
import { ResponseDTO } from 'src/base/models/ResponseDTO';
import { CandidateSession, PortalCompany } from '../recruitment/recruitment.models';

const KEY = 'careers_session_';

/**
 * API access of the public careers portal.
 * - Never sends the employee token (a candidate is not an employee).
 * - Sends the candidate token + the company id as "TenantId" (the API checks that both match).
 * - One session per company, kept in localStorage until it expires.
 */
@Injectable({ providedIn: 'root' })
export class CareersService {
  code = '';
  company?: PortalCompany;
  private session$ = new BehaviorSubject<CandidateSession | null>(null);
  readonly sessionChanges = this.session$.asObservable();

  constructor(private http: HttpClient) {}

  get session(): CandidateSession | null {
    return this.session$.value;
  }

  get loggedIn(): boolean {
    return !!this.session;
  }

  /** Called by the layout when the company in the URL changes. */
  setCompany(code: string): Observable<PortalCompany | null> {
    this.code = (code || '').toLowerCase();
    this.session$.next(this.readSession());
    return this.get(CareersController.company(this.code)).pipe(
      map((r) => (r.isSuccess ? (r.data as PortalCompany) : null)),
      tap((c) => (this.company = c ?? undefined))
    );
  }

  saveSession(s: CandidateSession): void {
    localStorage.setItem(KEY + this.code, JSON.stringify(s));
    this.session$.next(s);
  }

  updateSession(patch: Partial<CandidateSession>): void {
    if (this.session) this.saveSession({ ...this.session, ...patch });
  }

  logout(): void {
    localStorage.removeItem(KEY + this.code);
    this.session$.next(null);
  }

  private readSession(): CandidateSession | null {
    try {
      const s: CandidateSession | null = JSON.parse(localStorage.getItem(KEY + this.code) || 'null');
      if (!s || new Date(s.expiresAt).getTime() < Date.now()) {
        localStorage.removeItem(KEY + this.code);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  }

  // ------------------------------------------------------------------ http

  private headers(files = false): HttpHeaders {
    let h = new HttpHeaders({ Accept: 'application/json' });
    if (!files) h = h.set('Content-Type', 'application/json');
    const s = this.session;
    const tenant = s?.tenantId ?? this.company?.id;
    if (tenant) h = h.set('TenantId', String(tenant));
    if (s) h = h.set('Authorization', `Bearer ${s.token}`);
    return h;
  }

  private params(p?: Record<string, any>): HttpParams {
    let hp = new HttpParams();
    Object.entries(p ?? {}).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') hp = hp.set(k, String(v));
    });
    return hp;
  }

  get(url: string, params?: Record<string, any>): Observable<ResponseDTO> {
    return this.handle(this.http.get<ResponseDTO>(url, { headers: this.headers(), params: this.params(params) }));
  }

  post(url: string, body: any = {}, files = false): Observable<ResponseDTO> {
    return this.handle(this.http.post<ResponseDTO>(url, body, { headers: this.headers(files) }));
  }

  file(url: string): Observable<Blob> {
    return this.http.get(url, { headers: this.headers(), responseType: 'blob' }).pipe(
      catchError((e) => {
        if (e?.status === 401) this.logout();
        return throwError(() => e);
      })
    );
  }

  private handle(req: Observable<ResponseDTO>): Observable<ResponseDTO> {
    return req.pipe(
      map((r) => r ?? new ResponseDTO()),
      catchError((err) => of(this.toError(err)))
    );
  }

  private toError(err: any): ResponseDTO {
    const dto = new ResponseDTO();
    dto.isSuccess = false;
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401) {
        this.logout();
        dto.message = 'careers.sessionExpired';
        dto.error = 'unauthorized';
        return dto;
      }
      if (err.status === 0) { dto.message = 'errorMsg.network'; return dto; }
      const inner = err.error?.data;
      if (inner && typeof inner === 'object') {
        dto.message = inner.message || err.error.message;
        dto.error = inner.data ?? null;
      } else {
        dto.message = (typeof inner === 'string' && inner) || err.error?.message || 'errorMsg.general';
      }
      if (dto.message === 'error') dto.message = 'errorMsg.general';
      return dto;
    }
    dto.message = 'errorMsg.general';
    return dto;
  }
}
