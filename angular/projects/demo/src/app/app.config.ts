import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideToastcraft, toastcraftHttpErrors } from 'ngx-toastcraft';
// The demo lets you switch between every design, so it loads them all
import { allDesigns } from 'toastcraft/designs';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([toastcraftHttpErrors()])),
    provideToastcraft({ designs: allDesigns, design: 'glass', position: 'bottom-right', progress: true }),
  ],
};
