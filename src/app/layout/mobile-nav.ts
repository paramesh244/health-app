import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { CartService } from '../core/services/cart.service';
import { Icon } from '../shared/components/icon';

@Component({
  selector: 'app-mobile-nav',
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Mobile">
      <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }"><app-icon name="home" [size]="22" /><span>Home</span></a>
      <a routerLink="/packages" routerLinkActive="on"><app-icon name="sparkle" [size]="22" /><span>Checkups</span></a>
      <a routerLink="/cart" routerLinkActive="on" class="cart">
        <span class="ic"><app-icon name="bag" [size]="22" />@if (cart.count()) {<i>{{ cart.count() }}</i>}</span><span>Cart</span>
      </a>
      <a routerLink="/account/bookings" routerLinkActive="on"><app-icon name="calendar" [size]="22" /><span>Bookings</span></a>
      <a [routerLink]="auth.isLoggedIn() ? '/account/profile' : '/login'" routerLinkActive="on"><app-icon name="user" [size]="22" /><span>{{ auth.isLoggedIn() ? 'Account' : 'Log in' }}</span></a>
    </nav>
  `,
  styles: `
    nav {
      position: fixed; z-index: 60; left: 0; right: 0; bottom: 0;
      height: calc(var(--bottom-nav-h) + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);
      display: grid; grid-template-columns: repeat(5, 1fr);
      background: rgb(255 255 255 / 0.94); backdrop-filter: blur(14px); border-top: 1px solid var(--line);
    }
    a { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 11px; font-weight: 600; color: var(--muted); }
    a.on { color: var(--ink); }
    a.on app-icon { color: var(--coral); }
    .ic { position: relative; }
    i { position: absolute; top: -5px; right: -9px; min-width: 17px; height: 17px; border-radius: 99px; background: var(--coral); color: var(--on-accent); font-size: 10px; font-style: normal; display: grid; place-items: center; padding: 0 4px; }
    @media (min-width: 960px) { nav { display: none; } }
  `,
})
export class MobileNav {
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);
}
