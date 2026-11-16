import { BillSummary, CollectionMode } from '../models/booking.model';
import { Coupon } from '../models/coupon.model';

/**
 * Bill rules. The backend's PricingService implements the same rules (app.pricing.* in application.yml);
 * in API mode checkout shows the server's quote, so these are only used for the instant estimate.
 */
export const FREE_COLLECTION_THRESHOLD = 999;
export const COLLECTION_FEE = 99;

export interface PricedLine {
  price: number;
  mrp: number;
  qty: number;
}

export interface CouponResult {
  ok: boolean;
  discount: number;
  message: string;
  coupon?: Coupon;
}

export const discountPercent = (mrp: number, price: number) =>
  mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

/** `coupons` = the coupons currently on offer (CouponService.coupons). */
export function evaluateCoupon(code: string | null | undefined, subtotal: number, coupons: readonly Coupon[]): CouponResult {
  if (!code) return { ok: false, discount: 0, message: '' };
  const coupon = coupons.find((c) => c.code === code.trim().toUpperCase());
  if (!coupon) return { ok: false, discount: 0, message: 'This code isn’t valid. Check the spelling and try again.' };
  if (subtotal < coupon.minOrder) {
    return { ok: false, discount: 0, coupon, message: `Add ₹${(coupon.minOrder - subtotal).toLocaleString('en-IN')} more to use ${coupon.code}.` };
  }
  const raw = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  const discount = Math.min(raw, coupon.maxDiscount ?? raw, subtotal);
  return { ok: true, discount, coupon, message: `${coupon.code} applied — you save ₹${discount.toLocaleString('en-IN')}` };
}

export type Bill = BillSummary & { couponResult: CouponResult };

export function computeBill(lines: PricedLine[], couponCode: string | null, mode: CollectionMode, coupons: readonly Coupon[]): Bill {
  const mrp = lines.reduce((s, l) => s + l.mrp * l.qty, 0);
  const price = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const couponResult = evaluateCoupon(couponCode, price, coupons);
  const coupon = couponResult.ok ? couponResult.discount : 0;
  const collectionFee = mode === 'home' && price > 0 && price < FREE_COLLECTION_THRESHOLD ? COLLECTION_FEE : 0;
  return {
    mrp,
    price,
    discount: mrp - price,
    coupon,
    couponCode: couponResult.ok ? couponResult.coupon?.code : undefined,
    collectionFee,
    total: Math.max(0, price - coupon + collectionFee),
    couponResult,
  };
}
