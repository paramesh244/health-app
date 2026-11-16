import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogItem } from '../../core/models/catalog.model';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CatalogService } from '../../core/services/catalog.service';
import { CouponService } from '../../core/services/coupon.service';
import { PricingService } from '../../core/services/pricing.service';
import { FREE_COLLECTION_THRESHOLD } from '../../core/utils/pricing';
import { AddToCart } from '../../shared/components/add-to-cart';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { CountPipe, InrPipe, TatPipe } from '../../shared/pipes/format.pipes';

const SUGGESTED = [
  't-complete-blood-count-cbc',
  't-vitamin-d-total',
  't-glycosylated-haemoglobin-hba1c',
  't-thyroid-function-test-tft',
  't-vitamin-b12',
  't-lipid-profile',
];

@Component({
  selector: 'app-cart',
  imports: [RouterLink, Icon, EmptyState, AddToCart, InrPipe, TatPipe, CountPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class Cart {
  protected readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  protected readonly coupons = inject(CouponService).coupons;
  private readonly pricing = inject(PricingService);
  protected readonly threshold = FREE_COLLECTION_THRESHOLD;
  protected readonly couponInput = signal(this.cart.couponCode() ?? '');
  protected readonly couponError = signal('');
  protected readonly showCoupons = signal(false);

  protected readonly suggestions = computed(() =>
    SUGGESTED.map((id) => this.catalog.getById(id))
      .filter((i) => !!i && !this.cart.has(i.id))
      .slice(0, 3) as CatalogItem[],
  );
  protected readonly toFree = computed(() => Math.max(0, this.threshold - this.cart.bill().price));

  protected apply(code: string): void {
    const result = this.pricing.evaluateCoupon(code, this.cart.bill().price);
    if (result.ok) {
      this.cart.applyCoupon(code);
      this.couponInput.set(code.toUpperCase());
      this.couponError.set('');
      this.showCoupons.set(false);
    } else {
      this.couponError.set(result.message || 'Enter a coupon code');
    }
  }

  protected removeCoupon(): void {
    this.cart.applyCoupon(null);
    this.couponInput.set('');
  }

  protected checkout(): void {
    this.router.navigateByUrl(this.auth.isLoggedIn() ? '/checkout' : '/login?returnUrl=%2Fcheckout');
  }
}
