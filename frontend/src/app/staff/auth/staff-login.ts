import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/services/http/api';
import { Logo } from '../../shared/components/logo';
import { StaffSession, homeFor } from '../data/staff-session';

/** Username + password sign-in for super admins, admins and eMedics. */
@Component({
  selector: 'st-login',
  imports: [FormsModule, Logo, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../ui/staff-ui.css', './auth-card.css'],
  template: `
    <div class="st-auth">
      <form class="st-auth-card" (ngSubmit)="submit()" autocomplete="on">
        <div class="brand"><app-logo /><span class="tag">Staff</span></div>
        <h1>Sign in</h1>
        <p class="lead">For the lab team and eMedics. Customers sign in with their phone on the <a routerLink="/login" class="link">customer login</a>.</p>
        @if (error()) { <p class="st-error" role="alert">{{ error() }}</p> }
        <div class="field">
          <label class="st-label" for="st-user">Username</label>
          <input id="st-user" class="input" name="username" [(ngModel)]="username" autocomplete="username" autocapitalize="none" spellcheck="false" required />
        </div>
        <div class="field">
          <label class="st-label" for="st-pass">Password</label>
          <div class="pw">
            <input id="st-pass" class="input" name="password" [type]="show() ? 'text' : 'password'" [(ngModel)]="password" autocomplete="current-password" required />
            <button type="button" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Hide password' : 'Show password'">{{ show() ? 'Hide' : 'Show' }}</button>
          </div>
        </div>
        <button type="submit" class="btn btn--block btn--lg submit" [disabled]="busy() || !username || !password">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
        <p class="foot">Forgot your password? Ask an admin to reset it.</p>
      </form>
    </div>
  `,
})
export class StaffLogin {
  private readonly session = inject(StaffSession);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected username = '';
  protected password = '';
  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    const staff = this.session.staff();
    if (staff) void this.router.navigateByUrl(staff.mustChangePassword ? '/staff/password' : homeFor(staff.role));
  }

  protected submit(): void {
    this.busy.set(true);
    this.error.set('');
    this.session.login(this.username.trim(), this.password).subscribe({
      next: (staff) => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const fits = returnUrl && returnUrl.startsWith(homeFor(staff.role));
        void this.router.navigateByUrl(staff.mustChangePassword ? '/staff/password' : fits ? returnUrl : homeFor(staff.role));
      },
      error: (e) => {
        this.busy.set(false);
        this.password = '';
        this.error.set(apiErrorMessage(e));
      },
    });
  }
}
