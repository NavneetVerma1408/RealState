import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/**
 * Attaches the admin JWT to admin and auth API calls, and logs out on 401.
 * Public calls stay anonymous: they don't need the token, and requests carrying an
 * Authorization header are skipped by the SSR HTTP transfer cache (the browser would
 * re-fetch them after hydration).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token;
  const needsAuth =
    req.url.startsWith(`${environment.apiUrl}/admin/`) || req.url.startsWith(`${environment.apiUrl}/auth/`);

  const request =
    token && needsAuth ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && token && needsAuth) auth.logout();
      return throwError(() => error);
    }),
  );
};
