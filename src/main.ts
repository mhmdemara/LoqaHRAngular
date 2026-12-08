import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { registerAppLocales } from './base/config/locales';

registerAppLocales(); // ar / en locale data for DatePipe, formatDate and localizedDate
bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error(err)
);
