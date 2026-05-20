import { HttpClient, provideHttpClient } from '@angular/common/http'
import { ApplicationConfig, provideZoneChangeDetection, importProvidersFrom } from '@angular/core'
import { provideRouter } from '@angular/router'
import { routes } from './app.routes'
import { provideAnimations } from '@angular/platform-browser/animations'

import { TranslateModule, TranslateLoader } from '@ngx-translate/core'
import { provideTranslateHttpLoader, TranslateHttpLoader } from '@ngx-translate/http-loader'

export function HttpLoaderFactory() {
  return new TranslateHttpLoader()
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideAnimations(),
    provideRouter(routes),
    provideHttpClient(),
    importProvidersFrom(
      TranslateModule.forRoot({
        loader: provideTranslateHttpLoader({
          prefix: './assets/i18n/',
          suffix: '.json',
        }),
      })
    ),
  ],
}
