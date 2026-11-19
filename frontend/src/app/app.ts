import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { LocationService } from './core/services/location.service';
import { UiService } from './core/services/ui.service';
import { Footer } from './layout/footer';
import { Header } from './layout/header';
import { LocationPicker } from './layout/location-picker';
import { MobileNav } from './layout/mobile-nav';
import { SearchOverlay } from './layout/search-overlay';
import { StickyCart } from './layout/sticky-cart';
import { ToastHost } from './shared/components/toast-host';

/** Routes where the floating mobile cart bar would clash with the page's own CTA. */
const NO_STICKY_CART = /^\/(cart|checkout|booking|login|tests\/|packages\/)/;
/** The staff area (admin console, eMedic app, staff login) has its own frame: no shop header, footer or overlays. */
const STAFF_AREA = /^\/(admin|emedic|staff)(\/|\?|$)/;

/** The path at startup (before the first NavigationEnd), so a deep link to /admin never flashes the shop header. */
const currentPath = () => (typeof window === 'undefined' ? '/' : window.location.pathname);

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, MobileNav, StickyCart, SearchOverlay, LocationPicker, ToastHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip" href="#main">Skip to content</a>
    @if (staffArea()) {
      <router-outlet />
    } @else {
      <app-header />
      <main id="main">
        <router-outlet />
      </main>
      <app-footer />
      @if (showStickyCart()) {
        <app-sticky-cart />
      }
      <app-mobile-nav />
      <app-search-overlay />
      <app-location-picker />
    }
    <app-toast-host />
  `,
  styles: `
    .skip { position: absolute; left: 12px; top: -60px; z-index: 300; padding: 10px 16px; border-radius: 10px; background: var(--ink); color: var(--ivory); font-weight: 600; }
    .skip:focus { top: 12px; }
  `,
})
export class App {
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: currentPath() },
  );
  protected readonly showStickyCart = computed(() => !NO_STICKY_CART.test(this.url()));
  protected readonly staffArea = computed(() => STAFF_AREA.test(this.url()));

  constructor() {
    const location = inject(LocationService);
    const ui = inject(UiService);
    afterNextRender(() => {
      if (!location.hasChosen() && !STAFF_AREA.test(currentPath())) setTimeout(() => ui.openLocation(), 1400);
    });
  }
}
