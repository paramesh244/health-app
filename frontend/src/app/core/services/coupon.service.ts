import { Coupon } from '../models/coupon.model';

/** Coupons shown to customers. MockCouponService or HttpCouponService, chosen by IS_MOCK. */
export abstract class CouponService {
  abstract readonly coupons: Coupon[];

  /** Loads coupons; called once by the app initializer. */
  abstract load(): Promise<void>;
}
