import { Injectable, computed } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { User } from '../models/user.model';
import { persistedSignal } from './persisted-signal';

export const DEMO_OTP = '123456';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = persistedSignal<User | null>('user', null);
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly firstName = computed(() => this.user()?.name.split(' ')[0] ?? '');

  requestOtp(phone: string): Observable<{ sent: true }> {
    if (!/^[6-9]\d{9}$/.test(phone)) return throwError(() => new Error('Enter a valid 10-digit mobile number'));
    return of({ sent: true as const }).pipe(delay(700));
  }

  /** Mock verification: any 6-digit code works. */
  verifyOtp(phone: string, otp: string): Observable<User> {
    if (!/^\d{6}$/.test(otp)) return throwError(() => new Error('Enter the 6-digit code'));
    const existing = this.user();
    const user: User = existing?.phone === phone ? existing : { id: 'u-' + phone.slice(-4), phone, name: 'Aarav Mehta', email: 'aarav.mehta@example.com' };
    return of(user).pipe(delay(800));
  }

  login(user: User): void {
    this.user.set(user);
  }

  updateProfile(patch: Partial<Pick<User, 'name' | 'email'>>): void {
    this.user.update((u) => (u ? { ...u, ...patch } : u));
  }

  logout(): void {
    this.user.set(null);
  }
}
