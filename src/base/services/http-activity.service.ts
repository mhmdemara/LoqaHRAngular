import { Injectable, signal } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, finalize } from 'rxjs';

/** Background polls that must not flash the loading bar. */
const QUIET = [/unreadCount/i, /navBadges|badgeCounts|counts$/i, /\/i18n\//i, /\.json(\?|$)/i];

/**
 * Counts the API calls in flight. While any call is slower than 250ms the layout shows a thin loading bar
 * at the top and hides "no data" placeholders (body.http-busy), so an empty list is not announced before
 * it has loaded.
 */
@Injectable({ providedIn: 'root' })
export class HttpActivityService {
  readonly busy = signal(false);
  private pending = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  start(): void {
    this.pending++;
    if (this.pending === 1) {
      document.body.classList.add('http-busy');
      this.timer = setTimeout(() => this.busy.set(true), 250);
    }
  }

  stop(): void {
    this.pending = Math.max(0, this.pending - 1);
    if (this.pending === 0) {
      if (this.timer) clearTimeout(this.timer);
      this.timer = null;
      this.busy.set(false);
      document.body.classList.remove('http-busy');
    }
  }
}

@Injectable()
export class HttpActivityInterceptor implements HttpInterceptor {
  constructor(private activity: HttpActivityService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (QUIET.some((r) => r.test(req.url))) return next.handle(req);
    this.activity.start();
    return next.handle(req).pipe(finalize(() => this.activity.stop()));
  }
}
