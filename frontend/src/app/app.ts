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

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, MobileNav, StickyCart, SearchOverlay, LocationPicker, ToastHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip" href="#main">Skip to content</a>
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
    { initialValue: '/' },
  );
  protected readonly showStickyCart = computed(() => !NO_STICKY_CART.test(this.url()));

  constructor() {
    const location = inject(LocationService);
    const ui = inject(UiService);
    afterNextRender(() => {
      if (!location.hasChosen()) setTimeout(() => ui.openLocation(), 1400);
    });
  }
}
