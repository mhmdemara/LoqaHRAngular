import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';
import localeEn from '@angular/common/locales/en';

/**
 * Registers the Angular locale data ONCE for the whole app.
 *
 * Use the default import ("import localeAr from ..."). "import * as ar from ..." gives the module
 * object, not the locale data: registering it overwrote 'en-US' / 'ar-SA' with empty data and every
 * DatePipe call failed with NG02100 "Cannot read properties of undefined (reading '5')".
 *
 * Both the short ids used by DirectionService.lang ('ar' / 'en') and the region ids are registered.
 */
export function registerAppLocales(): void {
  registerLocaleData(localeAr, 'ar');
  registerLocaleData(localeAr, 'ar-SA');
  registerLocaleData(localeEn, 'en');
  registerLocaleData(localeEn, 'en-US');
}

