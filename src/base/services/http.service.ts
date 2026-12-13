import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { AuthService } from 'src/app/services/business/auth.service';
import { LocalStorageEnum } from '../enums/LocalStorageEnum';
import { QueryParamDTO } from '../models/QueryParamDTO';
import { ResponseDTO } from '../models/ResponseDTO';

/**
 * Single entry point for every API call (adds the token and the tenant header).
 *
 * Errors never break the subscriber: the stream emits a ResponseDTO with
 * isSuccess = false and the server message, so pages only need to check `res.isSuccess`.
 * BaseController.BadRequest wraps the payload as { data: <ResponseDTO | string> } - it is unwrapped here.
 */
@Injectable({
  providedIn: 'root',
})
export class HttpService {
  constructor(
    private router: Router,
    private authService: AuthService,
    private http: HttpClient
  ) {}

  setTokenExpiriation(isExpire: boolean) {
    const user = JSON.parse(localStorage.getItem(LocalStorageEnum.app_user));
    if (user) {
      user.is_token_expired = isExpire;
      localStorage.setItem(LocalStorageEnum.app_user, JSON.stringify(user));
    }
    this.authService.Logout(); // navigates to /authentication/login
  }

  /** Kept for backward compatibility. */
  prepareRequestHeaders2(containFiles: boolean = false, isExternal: boolean = false) {
    return isExternal ? new HttpHeaders() : this.headers(containFiles);
  }

  /** Kept for backward compatibility (the old version never added the headers: HttpHeaders is immutable). */
  prepareRequestHeaders(containFiles: boolean = false) {
    return this.headers(containFiles);
  }

  ReturnParameterizedUrl(params: QueryParamDTO[]): HttpParams {
    let httpParams: HttpParams = new HttpParams();
    if (!params) {
      return httpParams;
    }
    params.forEach((res) => {
      // 0 and false are valid values (the old check skipped them)
      if (res.value === null || res.value === undefined || res.value === '') return;
      if (Array.isArray(res.value)) {
        httpParams = httpParams.append(res.key, JSON.stringify(res.value.join(',')));
      } else if (res.value instanceof Date) {
        httpParams = httpParams.append(res.key, res.value.toISOString());
      } else if (typeof res.value == 'object') {
        Object.keys(res.value).forEach((k) => {
          if (res.value[k] !== null && res.value[k] !== undefined) {
            httpParams = httpParams.append(k, res.value[k]);
          }
        });
      } else {
        httpParams = httpParams.append(res.key, res.value);
      }
    });
    return httpParams;
  }

  GET(url: string, params: QueryParamDTO[] = []): Observable<ResponseDTO> {
    return this.handle(
      this.http.get(url, {
        observe: 'response',
        params: this.ReturnParameterizedUrl(params),
        headers: this.headers(),
      })
    );
  }

  POST(
    url: string,
    body: any = null,
    params: QueryParamDTO[] = [],
    containFiles: boolean = false
  ): Observable<ResponseDTO> {
    return this.handle(
      this.http.post(url, body, {
        observe: 'response',
        params: this.ReturnParameterizedUrl(params),
        headers: this.headers(containFiles),
      })
    );
  }

  PUT(
    url: string,
    body: any = null,
    params: QueryParamDTO[] = [],
    containFiles: boolean = false
  ): Observable<ResponseDTO> {
    return this.handle(
      this.http.put(url, body, {
        observe: 'response',
        params: this.ReturnParameterizedUrl(params),
        headers: this.headers(containFiles),
      })
    );
  }

  DELETE(url: string, params: QueryParamDTO[] = []): Observable<ResponseDTO> {
    return this.handle(
      this.http.delete(url, {
        observe: 'response',
        params: this.ReturnParameterizedUrl(params),
        headers: this.headers(),
      })
    );
  }

  /** POST with a JSON body that returns a file (e.g. a report export). */
  POSTFile(url: string, body: any, params: QueryParamDTO[] = []): Observable<Blob> {
    return this.http
      .post(url, body, {
        headers: this.headers(),
        params: this.ReturnParameterizedUrl(params),
        responseType: 'blob',
      })
      .pipe(catchError((err) => this.onBlobError(err)));
  }

  /** POST that returns a file (legacy endpoints). */
  ExportToExcel(url: string): Observable<Blob> {
    return this.http
      .post(url, '', { headers: this.headers(), responseType: 'blob' })
      .pipe(catchError((err) => this.onBlobError(err)));
  }

  /** GET that returns a file (e.g. Evaluation360 exportResults). */
  GETFile(url: string, params: QueryParamDTO[] = []): Observable<Blob> {
    return this.http
      .get(url, {
        headers: this.headers(),
        params: this.ReturnParameterizedUrl(params),
        responseType: 'blob',
      })
      .pipe(catchError((err) => this.onBlobError(err)));
  }

  getTenantId(): string {
    return localStorage.getItem(LocalStorageEnum.tenantId);
  }

  // ------------------------------------------------------------------ helpers

  private headers(containFiles: boolean = false): HttpHeaders {
    let headers = new HttpHeaders();
    if (containFiles) {
      // Do NOT set Content-Type for FormData (the browser adds the boundary)
      headers = headers.append('Accept', 'application/json');
    } else {
      headers = headers
        .append('Content-Type', 'application/json')
        .append('Accept', 'application/json');
    }
    const tenantId = this.getTenantId();
    if (tenantId) headers = headers.append('Tenantid', tenantId);
    const token = localStorage.getItem(LocalStorageEnum.Access_Token);
    if (token) headers = headers.append('Authorization', `Bearer ${token}`);
    return headers;
  }

  private handle(request: Observable<any>): Observable<ResponseDTO> {
    return request.pipe(
      map((res: any) => (res?.body ?? new ResponseDTO()) as ResponseDTO),
      catchError((err) => of(this.toErrorResponse(err)))
    );
  }

  private toErrorResponse(err: any): ResponseDTO {
    const dto = new ResponseDTO();
    dto.isSuccess = false;

    if (err instanceof HttpErrorResponse) {
      // 401 with a stored token = expired session. Without a token (e.g. wrong password on login)
      // fall through and show the server message.
      if (err.status === 401 && localStorage.getItem(LocalStorageEnum.Access_Token)) {
        this.setTokenExpiriation(true);
        dto.message = 'errorMsg.sessionExpired';
        return dto;
      }
      if (err.status === 403) {
        dto.message = 'errorMsg.forbidden';
        return dto;
      }
      if (err.status === 0) {
        dto.message = 'errorMsg.network';
        return dto;
      }

      const body = err.error;
      const inner = body?.data;
      if (inner && typeof inner === 'object') {
        dto.message = inner.message || body.message;
        dto.error = inner.data ?? null; // validation list when present
      } else if (typeof inner === 'string' && inner) {
        dto.message = inner;
      } else if (typeof body === 'string' && body) {
        dto.message = body;
      } else {
        dto.message = body?.message || body?.title || (err.status === 401 ? 'errorMsg.unauthorized' : 'errorMsg.general');
      }
      if (dto.message === 'error') dto.message = 'errorMsg.general';
      return dto;
    }

    console.error(err);
    dto.message = 'errorMsg.general';
    return dto;
  }

  private onBlobError(err: any) {
    if (err?.status === 401) {
      localStorage.getItem(LocalStorageEnum.Access_Token)
        ? this.setTokenExpiriation(true)
        : this.authService.Logout();
    }
    return throwError(() => err);
  }
}
