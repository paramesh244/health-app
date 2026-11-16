import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CollectionMode } from '../models/booking.model';
import { Bill, CouponResult, PricedLine, computeBill, evaluateCoupon } from '../utils/pricing';
import { CouponService } from './coupon.service';

/** One cart line for a quote: the item and how many people it is booked for. */
export interface QuoteLine {
  itemId: string;
  qty: number;
}

export interface QuoteRequest {
  lines: QuoteLine[];
  couponCode: string | null;
  mode: CollectionMode;
}

/**
 * Bills. `estimate`/`evaluateCoupon` are instant local calculations (using the coupons currently on offer);
 * `quote` is the authoritative bill — MockPricingService computes it locally, HttpPricingService asks the
 * backend, which uses current server prices and coupon validity.
 */
export abstract class PricingService {
  private readonly couponService = inject(CouponService);

  estimate(lines: PricedLine[], couponCode: string | null, mode: CollectionMode): Bill {
    return computeBill(lines, couponCode, mode, this.couponService.coupons);
  }

  evaluateCoupon(code: string | null | undefined, subtotal: number): CouponResult {
    return evaluateCoupon(code, subtotal, this.couponService.coupons);
  }

  abstract quote(request: QuoteRequest): Observable<Bill>;
}
