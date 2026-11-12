import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, signal, viewChildren } from '@angular/core';
import { Router } from '@angular/router';
import { BRAND } from '../../core/config/brand';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Logo } from '../../shared/components/logo';

@Component({
  selector: 'app-login',
  imports: [Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly brand = inject(BRAND);
  readonly returnUrl = input<string>('/account/bookings');

  protected readonly step = signal<'phone' | 'otp'>('phone');
  protected readonly phone = signal('');
  protected readonly otp = signal<string[]>(Array(6).fill(''));
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly resendIn = signal(0);
  private readonly boxes = viewChildren<ElementRef<HTMLInputElement>>('box');
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected onPhone(e: Event): void {
    const el = e.target as HTMLInputElement;
    el.value = el.value.replace(/\D/g, '');
    this.phone.set(el.value);
    this.error.set('');
  }

  protected sendOtp(): void {
    this.error.set('');
    this.busy.set(true);
    this.auth.requestOtp(this.phone()).subscribe({
      next: () => {
        this.busy.set(false);
        this.step.set('otp');
        this.otp.set(Array(6).fill(''));
        this.startTimer();
        setTimeout(() => this.boxes()[0]?.nativeElement.focus(), 50);
      },
      error: (e: Error) => {
        this.busy.set(false);
        this.error.set(e.message);
      },
    });
  }

  protected onDigit(i: number, e: Event): void {
    const el = e.target as HTMLInputElement;
    const digits = el.value.replace(/\D/g, '');
    const next = [...this.otp()];
    if (digits.length > 1) {
      digits.slice(0, 6 - i).split('').forEach((d, k) => (next[i + k] = d));
      this.otp.set(next);
      this.boxes()[Math.min(i + digits.length, 5)]?.nativeElement.focus();
    } else {
      next[i] = digits;
      this.otp.set(next);
      el.value = digits;
      if (digits && i < 5) this.boxes()[i + 1].nativeElement.focus();
    }
    this.error.set('');
    if (next.every((d) => d)) this.verify();
  }

  protected onBackspace(i: number, e: KeyboardEvent): void {
    if (e.key === 'Backspace' && !this.otp()[i] && i > 0) this.boxes()[i - 1].nativeElement.focus();
  }

  protected fillDemo(code: string): void {
    this.otp.set(code.split(''));
    this.verify();
  }

  protected verify(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.auth.verifyOtp(this.phone(), this.otp().join('')).subscribe({
      next: (user) => {
        this.auth.login(user);
        const first = user.name.trim().split(' ')[0];
        this.toast.show(first ? `Welcome, ${first}!` : 'Welcome! Add your name in your profile.');
        this.router.navigateByUrl(this.returnUrl() || '/account/bookings');
      },
      error: (e: Error) => {
        this.busy.set(false);
        this.error.set(e.message);
      },
    });
  }

  protected resend(): void {
    if (this.resendIn() > 0) return;
    this.auth.requestOtp(this.phone()).subscribe({
      next: () => {
        this.toast.show('A new code has been sent', 'info');
        this.startTimer();
      },
      error: (e: Error) => this.error.set(e.message),
    });
  }

  private startTimer(): void {
    clearInterval(this.timer);
    this.resendIn.set(30);
    this.timer = setInterval(() => {
      this.resendIn.update((s) => Math.max(0, s - 1));
      if (this.resendIn() === 0) clearInterval(this.timer);
    }, 1000);
  }
}
