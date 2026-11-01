import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BookingService } from '../../core/services/booking.service';
import { Icon } from '../../shared/components/icon';

const LINKS = [
  { path: 'bookings', label: 'Bookings', icon: 'calendar' },
  { path: 'reports', label: 'Reports', icon: 'report' },
  { path: 'family', label: 'Family', icon: 'users' },
  { path: 'addresses', label: 'Addresses', icon: 'home' },
  { path: 'profile', label: 'Profile', icon: 'user' },
];

@Component({
  selector: 'app-account-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="banner">
      <div class="container">
        <p class="eyebrow">My account</p>
        <h1>Hello, {{ auth.firstName() }}.</h1>
        @if (bookings.active().length; as n) {
          <p class="muted">You have {{ n }} active {{ n === 1 ? 'booking' : 'bookings' }}.</p>
        } @else {
          <p class="muted">Everything's up to date.</p>
        }
      </div>
    </div>
    <div class="container shell">
      <nav class="side" aria-label="Account">
        @for (l of links; track l.path) {
          <a [routerLink]="l.path" routerLinkActive="on"><app-icon [name]="l.icon" [size]="18" /> {{ l.label }}</a>
        }
        <button type="button" (click)="logout()"><app-icon name="logout" [size]="18" /> Log out</button>
      </nav>
      <section class="content">
        <router-outlet />
      </section>
    </div>
  `,
  styles: `
    .banner { padding: 32px 0 28px; background: linear-gradient(180deg, var(--sand), var(--ivory)); }
    h1 { font-size: var(--fs-2xl); margin: 6px 0 4px; }
    .shell { display: grid; gap: 24px; padding-bottom: var(--section-y); }
    @media (min-width: 960px) { .shell { grid-template-columns: 220px 1fr; align-items: start; } }
    .side { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin-inline: calc(var(--gutter) * -1); padding-inline: var(--gutter); }
    .side::-webkit-scrollbar { display: none; }
    .side a, .side button {
      display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-radius: var(--r-pill); white-space: nowrap;
      font-weight: 600; font-size: var(--fs-sm); color: var(--text-2); border: 1.5px solid var(--line); background: var(--white);
    }
    .side a.on { background: var(--ink); color: var(--ivory); border-color: var(--ink); }
    .side button { color: var(--danger); }
    @media (min-width: 960px) {
      .side { flex-direction: column; position: sticky; top: calc(var(--header-h) + 20px); margin: 0; padding: 0; }
      .side a, .side button { border: 0; background: none; border-radius: var(--r-md); padding: 12px 16px; }
      .side a:hover { background: var(--white); }
      .side a.on { background: var(--white); color: var(--ink); box-shadow: var(--sh-1); }
      .side a.on app-icon { color: var(--coral); }
      .side button { margin-top: 12px; border-top: 1px solid var(--line); border-radius: 0; }
    }
    @media (max-width: 959px) { .side button { display: none; } }
    @media print { .banner, .side { display: none; } .shell { display: block; } }
  `,
})
export class AccountLayout {
  protected readonly auth = inject(AuthService);
  protected readonly bookings = inject(BookingService);
  private readonly router = inject(Router);
  protected readonly links = LINKS;

  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
