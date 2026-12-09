import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { BehaviorSubject, filter } from 'rxjs';
import { NavWorkspace } from 'src/app/layouts/full/sidebar/nav-item/nav-item';
import { NavCatalogService } from './nav-catalog.service';

const MAX_RECENT = 5;
const MAX_FAVORITES = 12;

interface Prefs {
  favorites: string[];   // routes
  recent: string[];      // routes, newest first
  workspace?: NavWorkspace;
}

/**
 * Per-user menu preferences kept in the browser: pinned pages (favorites), the last pages opened and the
 * chosen workspace. Recent pages are recorded on every navigation to a page of the menu catalog.
 */
@Injectable({ providedIn: 'root' })
export class NavPrefsService {
  readonly prefs$ = new BehaviorSubject<Prefs>({ favorites: [], recent: [] });

  constructor(private catalog: NavCatalogService, router: Router) {
    this.prefs$.next(this.load());
    router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.recordVisit());
    catalog.pages$.subscribe(() => this.recordVisit());
  }

  get prefs(): Prefs {
    return this.prefs$.value;
  }

  isFavorite(route: string): boolean {
    return this.prefs.favorites.includes(route);
  }

  toggleFavorite(route: string): void {
    const favorites = this.isFavorite(route)
      ? this.prefs.favorites.filter((r) => r !== route)
      : [...this.prefs.favorites, route].slice(-MAX_FAVORITES);
    this.save({ ...this.prefs, favorites });
  }

  setWorkspace(workspace: NavWorkspace): void {
    if (this.prefs.workspace !== workspace) this.save({ ...this.prefs, workspace });
  }

  clearRecent(): void {
    this.save({ ...this.prefs, recent: [] });
  }

  /** Reload for another user (after login / logout). */
  reload(): void {
    this.prefs$.next(this.load());
  }

  private recordVisit(): void {
    const page = this.catalog.current();
    if (!page || page.route === '/dashboard') return;
    const recent = [page.route, ...this.prefs.recent.filter((r) => r !== page.route)].slice(0, MAX_RECENT);
    if (recent.join() !== this.prefs.recent.join()) this.save({ ...this.prefs, recent });
  }

  private key(): string {
    let user = '';
    try {
      user = localStorage.getItem('userId') ?? '';
    } catch {}
    return 'ess.navPrefs.' + (user || 'anon');
  }

  private load(): Prefs {
    try {
      const raw = localStorage.getItem(this.key());
      if (raw) {
        const p = JSON.parse(raw);
        return { favorites: Array.isArray(p.favorites) ? p.favorites : [], recent: Array.isArray(p.recent) ? p.recent : [], workspace: p.workspace };
      }
    } catch {}
    return { favorites: [], recent: [] };
  }

  private save(p: Prefs): void {
    this.prefs$.next(p);
    try {
      localStorage.setItem(this.key(), JSON.stringify(p));
    } catch {}
  }
}
