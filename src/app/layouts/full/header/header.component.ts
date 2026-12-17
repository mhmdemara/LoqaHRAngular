import {
  Component,
  Output,
  EventEmitter,
  Input,
  ViewEncapsulation,
} from '@angular/core';
import { MaterialModule } from 'src/app/material.module';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NgScrollbarModule } from 'ngx-scrollbar';
import { MatButtonModule } from '@angular/material/button';
import { Languages } from 'src/base/data/Languages';
import { DirectionService } from '../../../services/layout/direction.service';
import { AuthService } from 'src/app/services/business/auth.service';
import { TranslateModule } from '@ngx-translate/core';
import { TablerIconsModule } from 'angular-tabler-icons';
import { LocalStorageEnum } from 'src/base/enums/LocalStorageEnum';
import { RolesEnum } from 'src/base/enums/RolesEnum.enum';
import { REQUEST_TYPES } from 'src/app/pages/ess-requests/ess-requests.config';
import { CommandPaletteService } from '../command-palette/command-palette.component';
import { NotificationBellComponent } from './notification-bell.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterModule,
    CommonModule,
    NgScrollbarModule,
    MaterialModule,
    MatButtonModule,
    TranslateModule,
    TablerIconsModule,
    NotificationBellComponent,
  ],
  templateUrl: './header.component.html',
  encapsulation: ViewEncapsulation.None,
})
export class HeaderComponent {
  @Input() showToggle = true;
  @Input() toggleChecked = false;
  @Output() toggleMobileNav = new EventEmitter<void>();
  @Output() toggleCollapsed = new EventEmitter<void>();

  Languages = Languages;
  acceptedLangauge: any = null;
  dir: string = '';
  username: string = '';

  readonly requestTypes = REQUEST_TYPES;
  /** Employees (and HR / admins, for themselves) can file self-service requests. */
  readonly canRequest: boolean;

  constructor(
    private directionService: DirectionService,
    private authService: AuthService,
    private router:Router,
    private palette: CommandPaletteService
  ) {
    this.canRequest = this.authService.checkIfRoleExists([RolesEnum.Admin, RolesEnum.HR, RolesEnum.User]);
    this.directionService.CheckLanguage();
    this.acceptedLangauge = this.Languages.find(
      (x) => x.dir == this.directionService.dir
    );
    this.CheckLanguage();
    this.ChangeDirection();
    this.username = this.getUsername();
  }

  openSearch(): void {
    this.palette.open();
  }

  /** Opens the request page with its form already open (?add=1). */
  newRequest(type: string): void {
    this.router.navigate(['/requests', type], { queryParams: { add: '1' } });
  }

  setLanguage(lang: any) {
    this.acceptedLangauge = lang;
    this.directionService.ChooseLang(lang.lang, lang.dir);
  }

  ChangeDirection() {
    this.directionService.dir$.subscribe((lang) => {
      this.dir = lang;
      this.CheckDirections();
    });
  }

  CheckLanguage() {
    this.dir = this.directionService.RetrieveDir();
    this.CheckDirections();
  }

  CheckDirections() {
    this.directionService.CheckDirection(this.dir);
  }

  logout() {
    this.authService.Logout();
  }

  getUsername(): string {
    var user: any = JSON.parse(localStorage.getItem(LocalStorageEnum.app_user));
    if (user) {
      const username: string = `${user.firstName} ${user.lastName}`;
      return username;
    }
    return '';
  }

  changePassword(){
    this.router.navigateByUrl('/authentication/change-password')
  }
}
