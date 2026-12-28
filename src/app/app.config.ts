import { ApplicationConfig } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { apiAuthInterceptor } from './core/api/api.service';
import { routes } from './app.routes';
export const appConfig: ApplicationConfig = { providers: [provideHttpClient(withInterceptors([apiAuthInterceptor])), provideRouter(routes, withInMemoryScrolling({scrollPositionRestoration:'top'}))] };
