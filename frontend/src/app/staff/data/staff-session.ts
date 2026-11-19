import { HttpClient, HttpContext, HttpContextToken, HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_URL } from '../../core/services/http/api';
import { persistedSignal } from '../../core/services/persisted-signal';
import { StaffAccount, StaffRole, StaffSessionData } from './staff.models';

/** Marks a request as a staff call: it carries the staff token, never the customer's (see authInterceptor). */
export const STAFF_CALL = new HttpContextToken<boolean>(() => false);
export const staffContext = () => new HttpContext().set(STAFF_CALL, true);

const AUTH = `${API_URL}/staff/auth`;

/** Where each role lands after logging in. */
export const homeFor = (role: StaffRole) => (role === 'EMEDIC' ? '/emedic' : '/admin');

/**
 * The staff member's session (super admin, admin or eMedic), kept apart from the customer's. Username + password
 * login; a temporary password must be changed before the token opens anything else.
 */
@Injectable({ providedIn: 'root' })
export class StaffSession {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly state = persistedSignal<StaffSessionData | null>('staff-session', null);
  private refreshing: Observable<void> | null = null;

  readonly staff = computed(() => this.state()?.staff ?? null);
  readonly isSuperAdmin = computed(() => this.staff()?.role === 'SUPER_ADMIN');
  readonly mustChangePassword = computed(() => !!this.staff()?.mustChangePassword);

  get accessToken(): string | null {
    return this.state()?.accessToken ?? null;
  }

  get hasRefreshToken(): boolean {
    return !!this.state()?.refreshToken;
  }

  login(username: string, password: string): Observable<StaffAccount> {
    return this.http
      .post<StaffSessionData>(`${AUTH}/login`, { username, password }, { context: staffContext() })
      .pipe(tap((s) => this.state.set(s)), map((s) => s.staff));
  }

  /** One refresh at a time; concurrent 401s share it. */
  refresh(): Observable<void> {
    if (!this.refreshing) {
      const token = this.state()?.refreshToken;
      this.refreshing = this.http.post<StaffSessionData>(`${AUTH}/refresh`, { refreshToken: token }, { context: staffContext() }).pipe(
        tap((s) => this.state.set(s)),
        map(() => undefined),
        finalize(() => (this.refreshing = null)),
        shareReplay(1),
      );
    }
    return this.refreshing;
  }

  changePassword(currentPassword: string, newPassword: string): Observable<StaffAccount> {
    return this.http
      .post<StaffSessionData>(`${API_URL}/staff/me/password`, { currentPassword, newPassword }, { context: staffContext() })
      .pipe(tap((s) => this.state.set(s)), map((s) => s.staff));
  }

  logout(): void {
    const token = this.state()?.refreshToken;
    if (token) this.http.post(`${AUTH}/logout`, { refreshToken: token }, { context: staffContext() }).subscribe({ error: () => undefined });
    this.end();
    void this.router.navigateByUrl('/staff/login');
  }

  end(): void {
    this.state.set(null);
  }
}

/**
 * API mode only. For staff calls: adds the staff token, refreshes once on 401 and retries; if the session can't be
 * renewed (or the account was disabled) it ends and the user is sent to the staff login.
 */
export const staffInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.context.get(STAFF_CALL) || /\/staff\/auth\/(login|refresh|logout)$/.test(req.url)) return next(req);
  const session = inject(StaffSession);
  const router = inject(Router);
  const withToken = (r: HttpRequest<unknown>) => {
    const token = session.accessToken;
    return token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : r;
  };
  const toLogin = (err: unknown) => {
    session.end();
    const returnUrl = router.routerState.snapshot.url;
    if (!returnUrl.startsWith('/staff/login')) void router.navigate(['/staff/login'], { queryParams: { returnUrl } });
    return throwError(() => err);
  };
  const disabled = (err: unknown) =>
    err instanceof HttpErrorResponse && err.status === 403 && (err.error as { code?: string } | null)?.code === 'ACCOUNT_DISABLED';

  return next(withToken(req)).pipe(
    catchError((err: unknown) => {
      if (disabled(err)) return toLogin(err);
      if (!(err instanceof HttpErrorResponse) || err.status !== 401) return throwError(() => err);
      if (!session.hasRefreshToken) return toLogin(err);
      return session.refresh().pipe(
        switchMap(() => next(withToken(req))),
        catchError((refreshErr: unknown) =>
          refreshErr instanceof HttpErrorResponse && refreshErr.status === 0 ? throwError(() => refreshErr) : toLogin(refreshErr),
        ),
      );
    }),
  );
};
