import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth.service';
import { API_URL } from './api';
import { HttpAuthService } from './http-auth.service';
import { STAFF_CALL } from '../../../staff/data/staff-session';

/** Login/refresh calls never carry (or refresh) a token. */
const isAuthCall = (url: string) => /\/auth\/(otp|verify|refresh|logout)$/.test(url);

/**
 * API mode only; staff calls (STAFF_CALL) are left to staffInterceptor. Adds `Authorization: Bearer <access token>` to backend calls. On a 401 it refreshes the
 * tokens once and retries; if that fails the session is ended, the call is retried without a token
 * (fine for public endpoints), and a protected call sends the user to /login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_URL) || isAuthCall(req.url) || req.context.get(STAFF_CALL)) return next(req);
  const auth = inject(AuthService) as HttpAuthService;
  const router = inject(Router);

  const withToken = (r: HttpRequest<unknown>) => {
    const token = auth.accessToken;
    return token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : r;
  };
  const toLogin = (err: unknown) => {
    if (err instanceof HttpErrorResponse && err.status === 401) {
      const returnUrl = router.routerState.snapshot.url || '/';
      if (!returnUrl.startsWith('/login')) router.navigate(['/login'], { queryParams: { returnUrl } });
    }
    return throwError(() => err);
  };

  return next(withToken(req)).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || err.status !== 401) return throwError(() => err);
      if (!auth.hasRefreshToken) return toLogin(err);
      return auth.refreshTokens().pipe(
        switchMap(() => next(withToken(req))),
        catchError((refreshErr: unknown) => {
          if (refreshErr instanceof HttpErrorResponse && refreshErr.status === 0) return throwError(() => refreshErr);
          auth.endSession();
          return next(req).pipe(catchError(toLogin));
        }),
      );
    }),
  );
};
