import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { User } from '../../models/user.model';
import { AuthService, DEMO_OTP } from '../auth.service';

/** Mock login (IS_MOCK=true): any 6-digit code works; the user lives in localStorage only. */
@Injectable()
export class MockAuthService extends AuthService {
  readonly demoHint = 'Demo mode: any 6 digits work.';

  constructor() {
    super();
    this.demoOtp.set(DEMO_OTP);
  }

  load(): Promise<void> {
    return Promise.resolve();
  }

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

  updateProfile(patch: Partial<Pick<User, 'name' | 'email'>>): void {
    this.user.update((u) => (u ? { ...u, ...patch } : u));
  }

  logout(): void {
    this.user.set(null);
  }
}
