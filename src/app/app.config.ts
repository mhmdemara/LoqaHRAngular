import { msalConfig } from 'src/base/config/msalConfig';
import {
  ApplicationConfig,
  provideZoneChangeDetection,
  importProvidersFrom,
} from '@angular/core';
import {
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { routes } from './app.routes';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideClientHydration } from '@angular/platform-browser';

// icons
import { TablerIconsModule } from 'angular-tabler-icons';
import * as TablerIcons from 'angular-tabler-icons/icons';

// perfect scrollbar
import { NgScrollbarModule } from 'ngx-scrollbar';
//Import all material modules
import { MaterialModule } from './material.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrandTranslateLoader } from 'src/brand/brand-translate.loader';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { TranslatedPaginatorIntl } from 'src/base/data/paginator-intl';
import {
  NgxPermissionsService,
  NgxPermissionsStore,
  USE_PERMISSIONS_STORE,
} from 'ngx-permissions';

import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { HttpActivityInterceptor } from 'src/base/services/http-activity.service';

import {
  MsalModule,
  MsalInterceptor,
  MsalService,
  MSAL_INSTANCE,
} from '@azure/msal-angular';
import { PublicClientApplication, InteractionType } from '@azure/msal-browser';

export function HttpLoaderFactory(http: HttpClient) {
  return new BrandTranslateLoader(http, './assets/i18n/', '.json');
}

export function MSALInstanceFactory(): PublicClientApplication {
  return new PublicClientApplication(msalConfig);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
      withComponentInputBinding()
    ),
    provideHttpClient(withInterceptorsFromDi()),
    provideClientHydration(),
    provideAnimationsAsync(),

    importProvidersFrom(
      FormsModule,
      ReactiveFormsModule,
      MaterialModule,
      TablerIconsModule.pick(TablerIcons),
      NgScrollbarModule,
      TranslateModule.forRoot({
        loader: {
          provide: TranslateLoader,
          useFactory: HttpLoaderFactory,
          deps: [HttpClient],
        },
      }),

      MsalModule.forRoot(
        new PublicClientApplication(msalConfig), // Initialize MSAL
        {
          interactionType: InteractionType.Redirect, // Auth flow type
          authRequest: { scopes: ['user.read'] }, // Default scopes
        },
        {
          interactionType: InteractionType.Redirect,
          protectedResourceMap: new Map([
            [
              'https://localhost:5001/api',
              [`api://${msalConfig.auth.clientId}/access_as_user`],
            ],
          ]),
        }
      )
    ),
    provideAnimationsAsync(),
    NgxPermissionsService, // ✅ Providing the main service
    NgxPermissionsStore, // ✅ Providing the store service
    { provide: USE_PERMISSIONS_STORE, useExisting: NgxPermissionsStore }, // ✅ Fixes the error
    { provide: MatPaginatorIntl, useClass: TranslatedPaginatorIntl },
    {
      provide: MSAL_INSTANCE,
      useFactory: MSALInstanceFactory,
    },
    MsalService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: MsalInterceptor,
      multi: true,
    },
    { provide: HTTP_INTERCEPTORS, useClass: HttpActivityInterceptor, multi: true },
  ],
};
