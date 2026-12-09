import { BRAND_UI } from 'src/base/config/brand';
import { Component, OnInit } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpService } from 'src/base/services/http.service';
import { AuthController } from 'src/base/APIs/AuthController';
import { AuthService } from 'src/app/services/business/auth.service';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { msalConfig } from 'src/base/config/msalConfig';
import { MsalService } from '@azure/msal-angular';
import { PublicClientApplication } from '@azure/msal-browser';
import { AlertService } from 'src/base/services/alert.service';
import { NavBadgeService } from 'src/app/services/layout/nav-badge.service';
export function MSALInstanceFactory(): PublicClientApplication {
  return new PublicClientApplication(msalConfig);
}

import { NavCatalogService } from 'src/app/services/layout/nav-catalog.service';
import { NavPrefsService } from 'src/app/services/layout/nav-prefs.service';

@Component({
  selector: 'app-side-login',
  templateUrl: './side-login.component.html',
})
export class AppSideLoginComponent implements OnInit {
  readonly brand = BRAND_UI;

  constructor(
    private directionService: DirectionService,
    private authService: AuthService,
    private httpService: HttpService,
    private router: Router,
    private msalService: MsalService,
    private alert: AlertService,
    private navBadges: NavBadgeService,
    private navCatalog: NavCatalogService,
    private navPrefs: NavPrefsService
  ) {
    this.directionService.CheckLanguage();
  }
  hide = true;
  loading = false;

  ngOnInit() {
    this.initializeMsal();
  }

  async initializeMsal() {
    try {
      // Handle redirect response
      const response = await this.msalService.instance.handleRedirectPromise();
      if (response && response.account) {
        this.msalService.instance.setActiveAccount(response.account);
      }
    } catch (error) {
      console.error('MSAL initialization error:', error);
    }
  }

  form = new FormGroup({
    username: new FormControl('', Validators.compose([Validators.required])),
    password: new FormControl('', Validators.compose([Validators.required])),
  });

  get f() {
    return this.form.controls;
  }

  submit() {
    this.login();
  }

  login() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const data: any = {
      employeeId: this.form.value.username,
      password: this.form.value.password,
    };
    this.loading = true;
    this.httpService.POST(AuthController.login, data).subscribe((res) => {
      this.loading = false;
      if (res.isSuccess) {
        this.authService.storeUserDateAndToken(res.data);
        this.navBadges.reset(); // new user: re-check team + counters
        this.navCatalog.rebuild(); // menu of the new user's roles
        this.navPrefs.reload(); // his favorites / recent pages
        this.router.navigate(['/dashboard']);
      } else {
        this.alert.error(res.message || 'login.failed');
      }
    });
  }

  msalLogin() {
    this.msalService.loginRedirect().subscribe({
      next: (res) => {
        console.log(res);
      },
      error: (error: Error) => {
        console.log(error);
      },
    });
  }
}
