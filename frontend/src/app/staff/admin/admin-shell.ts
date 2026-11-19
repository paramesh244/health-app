import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Icon } from '../../shared/components/icon';
import { Logo } from '../../shared/components/logo';
import { StaffSession } from '../data/staff-session';

interface NavLink { path: string; label: string; icon: string; exact?: boolean }

const ADMIN_LINKS: NavLink[] = [
  { path: '/admin', label: 'Dashboard', icon: 'grid', exact: true },
  { path: '/admin/bookings', label: 'Bookings', icon: 'calendar' },
  { path: '/admin/emedics', label: 'eMedics', icon: 'scooter' },
  { path: '/admin/customers', label: 'Customers', icon: 'users' },
  { path: '/admin/coupons', label: 'Coupons', icon: 'tag' },
  { path: '/admin/slots', label: 'Slots', icon: 'clock' },
];
const SUPER_LINKS: NavLink[] = [
  { path: '/admin/catalog', label: 'Catalog', icon: 'flask' },
  { path: '/admin/locations', label: 'Cities & centres', icon: 'building' },
  { path: '/admin/admins', label: 'Admins', icon: 'shield-check' },
  { path: '/admin/audit', label: 'Audit log', icon: 'file' },
];

/** Admin console frame: sidebar (a drawer on phones), signed-in staff, and the page. */
@Component({
  selector: 'st-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../ui/staff-ui.css'],
  template: `
    <div class="st-root st-admin" [class.open]="menu()">
      <aside class="st-side" aria-label="Admin">
        <div class="st-side-brand"><app-logo class="inverse" /><span>Console</span></div>
        <nav>
          @for (l of links; track l.path) {
            <a [routerLink]="l.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: !!l.exact }"><app-icon [name]="l.icon" [size]="18" /> {{ l.label }}</a>
          }
          @if (session.isSuperAdmin()) {
            <p class="st-side-group">Super admin</p>
            @for (l of superLinks; track l.path) {
              <a [routerLink]="l.path" routerLinkActive="on"><app-icon [name]="l.icon" [size]="18" /> {{ l.label }}</a>
            }
          }
        </nav>
        <div class="st-side-me">
          <span class="av">{{ initial() }}</span>
          <div><b>{{ session.staff()?.name }}</b><small>{{ roleLabel() }} · {{ session.staff()?.username }}</small></div>
        </div>
        <div class="st-side-acts">
          <a routerLink="/staff/password" class="ghost">Change password</a>
          <button type="button" class="ghost" (click)="session.logout()"><app-icon name="logout" [size]="16" /> Sign out</button>
        </div>
      </aside>
      <button type="button" class="st-scrim" aria-label="Close menu" (click)="menu.set(false)"></button>
      <div class="st-main">
        <header class="st-topbar">
          <button type="button" class="st-burger" (click)="menu.set(true)" aria-label="Open menu"><app-icon name="menu" [size]="22" /></button>
          <app-logo />
        </header>
        <main class="st-content" id="main"><router-outlet /></main>
      </div>
    </div>
  `,
  styles: `
    .st-admin { display: grid; grid-template-columns: 252px minmax(0, 1fr); }
    .st-side { position: sticky; top: 0; height: 100dvh; overflow-y: auto; background: var(--ink); color: rgb(var(--on-ink-rgb) / .78);
      display: flex; flex-direction: column; padding: 22px 14px; gap: 6px; }
    .st-side-brand { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 0 8px 18px; }
    .st-side-brand > span { padding-left: 46px; margin-top: -6px; font-size: 10px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--accent); }
    .st-side nav { display: flex; flex-direction: column; gap: 2px; flex: 1; }
    .st-side nav a { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; font-size: var(--fs-sm); font-weight: 600; color: inherit; }
    .st-side nav a:hover { background: rgb(var(--on-ink-rgb) / .07); color: var(--ivory); }
    .st-side nav a.on { background: rgb(var(--on-ink-rgb) / .12); color: var(--ivory); box-shadow: inset 3px 0 0 var(--accent); }
    .st-side-group { margin: 16px 12px 6px; font-size: 10px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: rgb(var(--on-ink-rgb) / .45); }
    .st-side-me { display: flex; gap: 10px; align-items: center; padding: 14px 8px 8px; border-top: 1px solid rgb(var(--on-ink-rgb) / .1); }
    .st-side-me .av { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--accent); color: var(--ink); font-weight: 700; flex: none; }
    .st-side-me div { display: flex; flex-direction: column; min-width: 0; }
    .st-side-me b { color: var(--ivory); font-size: var(--fs-sm); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st-side-me small { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st-side-acts { display: flex; flex-direction: column; gap: 2px; }
    .st-side .ghost { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 10px; font-size: var(--fs-xs); font-weight: 600; color: inherit; text-align: left; }
    .st-side .ghost:hover { background: rgb(var(--on-ink-rgb) / .07); color: var(--ivory); }
    .st-main { min-width: 0; }
    .st-content { padding: clamp(18px, 3vw, 36px); max-width: 1320px; }
    .st-topbar, .st-scrim { display: none; }
    @media (max-width: 960px) {
      .st-admin { grid-template-columns: 1fr; }
      .st-side { position: fixed; inset: 0 auto 0 0; width: min(280px, 84vw); z-index: 60; transform: translateX(-100%); transition: transform var(--t) var(--ease); }
      .st-admin.open .st-side { transform: none; }
      .st-admin.open .st-scrim { display: block; position: fixed; inset: 0; z-index: 50; background: rgba(0, 0, 0, .4); border: 0; }
      .st-topbar { display: flex; align-items: center; gap: 10px; position: sticky; top: 0; z-index: 40; padding: 10px 16px; background: var(--surface); border-bottom: 1px solid var(--line); }
      .st-burger { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; color: var(--ink); }
    }
  `,
})
export class AdminShell {
  protected readonly session = inject(StaffSession);
  protected readonly links = ADMIN_LINKS;
  protected readonly superLinks = SUPER_LINKS;
  protected readonly menu = signal(false);
  protected readonly initial = computed(() => (this.session.staff()?.name ?? '?').charAt(0).toUpperCase());
  protected readonly roleLabel = computed(() => (this.session.staff()?.role === 'SUPER_ADMIN' ? 'Super admin' : 'Admin'));

  constructor() {
    // close the drawer after navigating
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.menu.set(false));
  }
}
