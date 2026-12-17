import { BreakpointObserver, MediaMatcher } from '@angular/cdk/layout';
import { Component, HostListener, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { Subscription } from 'rxjs';
import { MatSidenav, MatSidenavContent } from '@angular/material/sidenav';
import { NavigationEnd, Router } from '@angular/router';
import { NavService } from '../../services/layout/nav.service';
import { SidebarNavComponent } from './sidebar/sidebar-nav/sidebar-nav.component';
import { RouterModule } from '@angular/router';
import { MaterialModule } from 'src/app/material.module';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from './sidebar/sidebar.component';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { TablerIconsModule } from 'angular-tabler-icons';
import { HeaderComponent } from './header/header.component';
import { PageTabsComponent } from './page-tabs/page-tabs.component';
import { CommandPaletteService } from './command-palette/command-palette.component';
import { DirectionService } from '../../services/layout/direction.service';
import { HttpActivityService } from 'src/base/services/http-activity.service';
import { DashSwitcherComponent } from 'src/app/pages/dashboards/dash-switcher.component';

const MOBILE_VIEW = 'screen and (max-width: 768px)';
const TABLET_VIEW = 'screen and (min-width: 769px) and (max-width: 1024px)';
const MONITOR_VIEW = 'screen and (min-width: 1024px)';
const BELOWMONITOR = 'screen and (max-width: 1023px)';

@Component({
  selector: 'app-full',
  standalone: true,
  imports: [
    RouterModule,
    CommonModule,
    SidebarNavComponent,
    MaterialModule,
    CommonModule,
    SidebarComponent,
    NgScrollbarModule,
    TablerIconsModule,
    HeaderComponent,
    PageTabsComponent,
    DashSwitcherComponent,
  ],
  templateUrl: './full.component.html',
  styleUrls: [],
  encapsulation: ViewEncapsulation.None,
})
export class FullComponent implements OnInit {
  @ViewChild('leftsidenav')
  public sidenav: MatSidenav | any;

  /** Desktop "icons only" menu, remembered between visits. */
  mini = this.loadMini();

  private layoutChangesSubscription = Subscription.EMPTY;
  private isMobileScreen = false;
  private isContentWidthFixed = true;
  private isCollapsedWidthFixed = false;
  private htmlElement!: HTMLHtmlElement;

  get isOver(): boolean {
    return this.isMobileScreen;
  }

  /** Mini mode only applies on desktop; on mobile the menu is a full drawer. */
  get isMini(): boolean {
    return this.mini && !this.isOver;
  }

  /** Ctrl+K / ⌘K anywhere: quick search of pages, actions and employees. */
  @HostListener('document:keydown', ['$event'])
  onShortcut(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) {
      e.preventDefault();
      this.palette.open();
    }
  }

  constructor(
    private breakpointObserver: BreakpointObserver,
    private navService: NavService,
    public directionService: DirectionService,
    private palette: CommandPaletteService,
    public activity: HttpActivityService
  ) {
    this.htmlElement = document.querySelector('html')!;
    this.htmlElement.classList.add('light-theme');

    this.layoutChangesSubscription = this.breakpointObserver
      .observe([MOBILE_VIEW, TABLET_VIEW, MONITOR_VIEW])
      .subscribe((state) => {
        this.isMobileScreen = state.breakpoints[MOBILE_VIEW];
        this.isContentWidthFixed = state.breakpoints[MONITOR_VIEW];
      });
  }

  ngOnInit(): void {}

  ngOnDestroy() {
    this.layoutChangesSubscription.unsubscribe();
  }

  /** Header menu button on desktop: full menu <-> icons only. */
  toggleCollapsed() {
    this.mini = !this.mini;
    try {
      localStorage.setItem('ess.navMini', this.mini ? '1' : '0');
    } catch {}
  }

  /** Close the drawer after choosing a page on mobile. */
  onNavigated() {
    if (this.isOver) this.sidenav?.close();
  }

  onSidenavClosedStart() {
    this.isContentWidthFixed = false;
  }

  onSidenavOpenedChange(isOpened: boolean) {
    this.isCollapsedWidthFixed = !this.isOver;
  }

  private loadMini(): boolean {
    try {
      return localStorage.getItem('ess.navMini') === '1';
    } catch {
      return false;
    }
  }
}
