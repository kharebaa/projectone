
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = localStorage.getItem('accessToken');

  const headers: Record<string, string> = {
    'X-STEP-KEY': environment.key
  };

  const isAuthRequest = req.url.includes('/api/auth/');
  if (token && !isAuthRequest) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const authReq = req.clone({
    setHeaders: headers
  });

  return next(authReq).pipe(
    catchError(error => {
      if (
        error.status === 401 &&
        token &&
        !isAuthRequest &&
        localStorage.getItem('accessToken') === token
      ) {
        auth.logout();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }

      return throwError(() => error);
    })
  );
};
