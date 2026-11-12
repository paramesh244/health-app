import { computed, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import { persistedSignal } from './persisted-signal';

export const DEMO_OTP = '123456';

/**
 * Phone + one-time-code login. MockAuthService (any code works) or HttpAuthService (backend, JWT),
 * chosen by IS_MOCK. Components use only this API.
 */
export abstract class AuthService {
  readonly user = persistedSignal<User | null>('user', null);
  readonly isLoggedIn = computed(() => this.user() !== null);
  /** First name for greetings; "there" until the user has set their name ("Hi, there"). */
  readonly firstName = computed(() => this.user()?.name.trim().split(' ')[0] || 'there');

  /** Code to offer on the login screen — only in mock mode or against a development backend. */
  readonly demoOtp = signal<string | null>(null);
  abstract readonly demoHint: string;

  /** Restores/validates the saved session; called once by the app initializer. */
  abstract load(): Promise<void>;

  /** Errors are plain `Error`s with a user-facing message. */
  abstract requestOtp(phone: string): Observable<{ sent: true }>;
  abstract verifyOtp(phone: string, otp: string): Observable<User>;

  login(user: User): void {
    this.user.set(user);
  }

  abstract updateProfile(patch: Partial<Pick<User, 'name' | 'email'>>): void;
  abstract logout(): void;
}
