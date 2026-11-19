import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Logo } from '../../shared/components/logo';
import { StaffSession, homeFor } from '../data/staff-session';

/** Change the password — required after an account is created or reset by someone else. */
@Component({
  selector: 'st-change-password',
  imports: [FormsModule, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../ui/staff-ui.css', './auth-card.css'],
  template: `
    <div class="st-auth">
      <form class="st-auth-card" (ngSubmit)="submit()">
        <div class="brand"><app-logo /><span class="tag">{{ session.staff()?.username }}</span></div>
        <h1>{{ forced() ? 'Choose your password' : 'Change password' }}</h1>
        <p class="lead">{{ forced() ? 'Your account has a temporary password. Pick your own to continue.' : 'Other devices will be signed out.' }}</p>
        @if (error()) { <p class="st-error" role="alert">{{ error() }}</p> }
        <div class="field">
          <label class="st-label" for="cp-cur">{{ forced() ? 'Temporary password' : 'Current password' }}</label>
          <input id="cp-cur" class="input" type="password" name="current" [ngModel]="current()" (ngModelChange)="current.set($event)" autocomplete="current-password" required />
        </div>
        <div class="field">
          <label class="st-label" for="cp-new">New password</label>
          <input id="cp-new" class="input" type="password" name="next" [ngModel]="next()" (ngModelChange)="next.set($event)" autocomplete="new-password" required />
        </div>
        <div class="field">
          <label class="st-label" for="cp-again">Repeat new password</label>
          <input id="cp-again" class="input" type="password" name="again" [ngModel]="again()" (ngModelChange)="again.set($event)" autocomplete="new-password" required />
        </div>
        <ul class="rules" aria-label="Password rules">
          @for (r of rules(); track r.text) { <li [class.ok]="r.ok"><i>{{ r.ok ? '✓' : '' }}</i>{{ r.text }}</li> }
        </ul>
        <button type="submit" class="btn btn--block btn--lg submit" [disabled]="busy() || !valid()">{{ busy() ? 'Saving…' : 'Save and continue' }}</button>
        <p class="foot">
          @if (forced()) { <button type="button" class="link" (click)="session.logout()">Sign out</button> }
          @else { <button type="button" class="link" (click)="back()">Cancel</button> }
        </p>
      </form>
    </div>
  `,
})
export class ChangePassword {
  protected readonly session = inject(StaffSession);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly current = signal('');
  protected readonly next = signal('');
  protected readonly again = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly forced = this.session.mustChangePassword;

  /** Same rules as the server (PasswordPolicy), so problems show before submitting. */
  protected readonly rules = computed(() => {
    const p = this.next();
    const user = this.session.staff()?.username ?? '';
    return [
      { text: 'At least 10 characters', ok: p.length >= 10 },
      { text: 'A letter and a digit', ok: /\p{L}/u.test(p) && /\d/.test(p) },
      { text: "Doesn't contain your username", ok: !!p && !p.toLowerCase().includes(user.toLowerCase()) },
      { text: 'Both entries match', ok: !!p && p === this.again() },
    ];
  });
  protected readonly valid = computed(() => !!this.current() && this.rules().every((r) => r.ok));

  protected submit(): void {
    this.busy.set(true);
    this.error.set('');
    this.session.changePassword(this.current(), this.next()).subscribe({
      next: (staff) => {
        this.toast.show('Password updated');
        void this.router.navigateByUrl(homeFor(staff.role));
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(e));
      },
    });
  }

  protected back(): void {
    const staff = this.session.staff();
    void this.router.navigateByUrl(staff ? homeFor(staff.role) : '/staff/login');
  }
}
