import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, firstValueFrom, map, shareReplay, tap } from 'rxjs';
import { User } from '../../models/user.model';
import { AuthService } from '../auth.service';
import { persistedSignal } from '../persisted-signal';
import { ToastService } from '../toast.service';
import { API_URL, apiErrorMessage, friendlyErrors } from './api';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface Session extends Tokens {
  expiresIn: number;
  user: User;
}

/**
 * Login against the backend: POST /auth/otp → POST /auth/verify returns a short-lived access token and a
 * rotating refresh token (both kept in localStorage). authInterceptor attaches the access token and calls
 * refreshTokens() when it expires.
 */
@Injectable()
export class HttpAuthService extends AuthService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly tokens = persistedSignal<Tokens | null>('tokens', null);
  private refreshing: Observable<void> | null = null;

  readonly demoHint = 'Development server: sign in with';

  get accessToken(): string | null {
    return this.tokens()?.accessToken ?? null;
  }

  get hasRefreshToken(): boolean {
    return !!this.tokens()?.refreshToken;
  }

  async load(): Promise<void> {
    if (!this.tokens()) {
      this.user.set(null); // e.g. a user left over from mock mode
      return;
    }
    try {
      this.user.set(await firstValueFrom(this.http.get<User>(`${API_URL}/me`)));
    } catch (err) {
      // 401 after a failed refresh = session over. Other errors (server down): keep the saved user for now.
      if (err instanceof HttpErrorResponse && err.status === 401) this.endSession();
    }
  }

  requestOtp(phone: string): Observable<{ sent: true }> {
    return this.http.post<{ sent: boolean; devCode?: string }>(`${API_URL}/auth/otp`, { phone }).pipe(
      tap((res) => this.demoOtp.set(res.devCode ?? null)),
      map(() => ({ sent: true as const })),
      friendlyErrors,
    );
  }

  verifyOtp(phone: string, otp: string): Observable<User> {
    return this.http.post<Session>(`${API_URL}/auth/verify`, { phone, code: otp }).pipe(
      tap((s) => this.tokens.set({ accessToken: s.accessToken, refreshToken: s.refreshToken })),
      map((s) => s.user),
      friendlyErrors,
    );
  }

  updateProfile(patch: Partial<Pick<User, 'name' | 'email'>>): void {
    const before = this.user();
    if (!before) return;
    this.user.set({ ...before, ...patch });
    this.http.patch<User>(`${API_URL}/me`, { name: patch.name, email: patch.email ?? '' }).subscribe({
      next: (u) => this.user.set(u),
      error: (err) => {
        this.user.set(before);
        this.toast.show(`Couldn't update your profile: ${apiErrorMessage(err)}`, 'error', undefined, 6000);
      },
    });
  }

  logout(): void {
    const refreshToken = this.tokens()?.refreshToken;
    if (refreshToken) this.http.post(`${API_URL}/auth/logout`, { refreshToken }).subscribe({ error: () => undefined });
    this.endSession();
  }

  /** Swaps the refresh token for a new pair. Concurrent callers share one request. */
  refreshTokens(): Observable<void> {
    const refreshToken = this.tokens()?.refreshToken;
    if (!refreshToken) throw new Error('No refresh token');
    this.refreshing ??= this.http.post<Session>(`${API_URL}/auth/refresh`, { refreshToken }).pipe(
      tap((s) => {
        this.tokens.set({ accessToken: s.accessToken, refreshToken: s.refreshToken });
        this.user.set(s.user);
      }),
      map(() => undefined),
      finalize(() => (this.refreshing = null)),
      shareReplay(1),
    );
    return this.refreshing;
  }

  /** Forgets the session locally (no server call). */
  endSession(): void {
    this.tokens.set(null);
    this.user.set(null);
  }
}
