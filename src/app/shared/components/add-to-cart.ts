import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CatalogItem } from '../../core/models/catalog.model';
import { CartService } from '../../core/services/cart.service';
import { Icon } from './icon';

@Component({
  selector: 'app-add-to-cart',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="add"
      [class.in]="inCart()"
      [class.lg]="size() === 'lg'"
      [attr.aria-pressed]="inCart()"
      [attr.aria-label]="(inCart() ? 'Remove ' : 'Add ') + item().name + (inCart() ? ' from cart' : ' to cart')"
      (click)="$event.preventDefault(); $event.stopPropagation(); cart.toggle(item())"
    >
      @if (inCart()) {
        <app-icon name="check" [size]="16" [stroke]="2.4" />
        <span class="label-in">Added</span>
        <span class="label-remove">Remove</span>
      } @else {
        <app-icon name="plus" [size]="16" [stroke]="2.4" />
        <span>{{ size() === 'lg' ? 'Add to cart' : 'Add' }}</span>
      }
    </button>
  `,
  styles: `
    .add {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      height: 40px; min-width: 92px; padding: 0 16px;
      border-radius: var(--r-pill);
      background: var(--ink); color: var(--ivory);
      font-weight: 600; font-size: var(--fs-sm);
      transition: background var(--t) var(--ease), transform var(--t-fast) var(--ease), color var(--t);
    }
    .add:hover { background: var(--teal-700); }
    .add:active { transform: scale(0.95); }
    .add.in {
      background: var(--teal-50); color: var(--teal-700);
      box-shadow: inset 0 0 0 1.5px var(--teal-200);
      animation: pop 360ms var(--ease-spring);
    }
    .add.in:hover { background: var(--danger-100); color: var(--danger); box-shadow: inset 0 0 0 1.5px var(--danger-100); }
    .label-remove { display: none; }
    .add.in:hover .label-in { display: none; }
    .add.in:hover .label-remove { display: inline; }
    .add.lg { height: 52px; min-width: 180px; font-size: var(--fs-md); padding: 0 24px; }
    @keyframes pop { 0% { transform: scale(0.9); } 60% { transform: scale(1.06); } 100% { transform: scale(1); } }
  `,
})
export class AddToCart {
  protected readonly cart = inject(CartService);
  readonly item = input.required<CatalogItem>();
  readonly size = input<'md' | 'lg'>('md');
  protected readonly inCart = computed(() => this.cart.items().some((i) => i.id === this.item().id));
}
