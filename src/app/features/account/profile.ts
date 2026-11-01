import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BookingService } from '../../core/services/booking.service';
import { FamilyService } from '../../core/services/family.service';
import { ReportService } from '../../core/services/report.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { InrPipe } from '../../shared/pipes/format.pipes';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, Icon, InrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Profile</h2>
    <div class="stats">
      <div><b>{{ bookings.bookings().length }}</b><span>Bookings</span></div>
      <div><b>{{ reports.reports().length }}</b><span>Reports</span></div>
      <div><b>{{ family.members().length }}</b><span>Members</span></div>
      <div><b>{{ saved() | inr }}</b><span>Total saved</span></div>
    </div>

    <form class="panel" [formGroup]="form" (ngSubmit)="save()">
      <h3>Personal details</h3>
      <div class="form-grid">
        <div class="field span-2">
          <label for="pr-name">Full name</label>
          <input id="pr-name" class="input" formControlName="name" autocomplete="name" />
        </div>
        <div class="field">
          <label for="pr-phone">Mobile number</label>
          <input id="pr-phone" class="input" [value]="'+91 ' + (auth.user()?.phone ?? '')" disabled />
        </div>
        <div class="field">
          <label for="pr-email">Email <span class="muted">(for reports)</span></label>
          <input id="pr-email" class="input" type="email" formControlName="email" autocomplete="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) { <span class="field-error">Enter a valid email</span> }
        </div>
      </div>
      <div class="foot">
        <button type="submit" class="btn" [disabled]="form.pristine">Save changes</button>
      </div>
    </form>

    <div class="panel prefs">
      <h3>Notifications</h3>
      @for (p of prefs; track p.t) {
        <label class="pref">
          <span><b>{{ p.t }}</b><small>{{ p.s }}</small></span>
          <input type="checkbox" [checked]="p.on" class="switch" />
        </label>
      }
    </div>

    <button type="button" class="btn btn--danger logout" (click)="logout()"><app-icon name="logout" [size]="18" /> Log out</button>
  `,
  styles: `
    h2 { font-size: var(--fs-xl); margin-bottom: 16px; }
    h3 { font-family: var(--font-sans); font-size: var(--fs-md); font-weight: 700; margin-bottom: 18px; }
    .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 16px; }
    @media (min-width: 720px) { .stats { grid-template-columns: repeat(4, 1fr); } }
    .stats div { padding: 18px; border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--line); display: flex; flex-direction: column; }
    .stats b { font-family: var(--font-display); font-weight: 500; font-size: 1.8rem; color: var(--ink); line-height: 1.1; }
    .stats span { font-size: var(--fs-xs); color: var(--muted); }
    .panel + .panel { margin-top: 16px; }
    .foot { display: flex; justify-content: flex-end; margin-top: 20px; }
    .pref { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 14px 0; border-top: 1px solid var(--line); cursor: pointer; }
    .pref span { display: flex; flex-direction: column; font-size: var(--fs-sm); }
    .pref small { color: var(--muted); font-size: var(--fs-xs); }
    .switch { appearance: none; width: 44px; height: 26px; border-radius: 99px; background: var(--line-2); position: relative; cursor: pointer; transition: background var(--t); flex: none; }
    .switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--white); box-shadow: var(--sh-1); transition: transform var(--t) var(--ease); }
    .switch:checked { background: var(--teal-600); }
    .switch:checked::after { transform: translateX(18px); }
    .logout { margin-top: 24px; }
  `,
})
export class Profile {
  protected readonly auth = inject(AuthService);
  protected readonly bookings = inject(BookingService);
  protected readonly reports = inject(ReportService);
  protected readonly family = inject(FamilyService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.email]],
  });

  protected readonly saved = computed(() =>
    this.bookings.bookings().filter((b) => b.status !== 'cancelled').reduce((s, b) => s + b.bill.discount + b.bill.coupon, 0),
  );

  protected readonly prefs = [
    { t: 'WhatsApp updates', s: 'eMedic arrival and report alerts', on: true },
    { t: 'Email reports', s: 'Receive a PDF copy of every report', on: true },
    { t: 'Health reminders', s: 'Nudges for annual and follow-up checks', on: false },
  ];

  constructor() {
    effect(() => {
      const u = this.auth.user();
      if (u) this.form.reset({ name: u.name, email: u.email ?? '' });
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.auth.updateProfile(this.form.getRawValue());
    this.form.markAsPristine();
    this.toast.show('Profile updated');
  }

  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
