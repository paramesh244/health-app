import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/services/cart.service';
import { Icon } from '../shared/components/icon';
import { InrPipe } from '../shared/pipes/format.pipes';

@Component({
  selector: 'app-sticky-cart',
  imports: [RouterLink, Icon, InrPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!cart.isEmpty()) {
      <a routerLink="/cart" class="bar">
        <span class="n">{{ cart.count() }}</span>
        <span class="t">
          <b>{{ cart.bill().price | inr }}</b>
          <small>You save {{ cart.bill().discount | inr }}</small>
        </span>
        <span class="go">View cart <app-icon name="arrow-right" [size]="16" /></span>
      </a>
    }
  `,
  styles: `
    .bar {
      position: fixed; z-index: 55; left: 12px; right: 12px;
      bottom: calc(var(--bottom-nav-h) + 10px + env(safe-area-inset-bottom));
      display: flex; align-items: center; gap: 12px; padding: 10px 10px 10px 12px;
      border-radius: var(--r-lg); background: var(--ink); color: var(--ivory); box-shadow: var(--sh-3);
      animation: up 360ms var(--ease-spring);
    }
    .n { width: 34px; height: 34px; border-radius: 10px; background: var(--coral); display: grid; place-items: center; font-weight: 700; }
    .t { flex: 1; display: flex; flex-direction: column; line-height: 1.2; }
    .t small { color: var(--success-glow); font-size: 11px; font-weight: 600; }
    .go { display: inline-flex; align-items: center; gap: 6px; padding: 10px 14px; border-radius: 99px; background: var(--ivory); color: var(--ink); font-weight: 700; font-size: var(--fs-sm); }
    @keyframes up { from { transform: translateY(120%); } }
    @media (min-width: 960px) { .bar { display: none; } }
  `,
})
export class StickyCart {
  protected readonly cart = inject(CartService);
}
