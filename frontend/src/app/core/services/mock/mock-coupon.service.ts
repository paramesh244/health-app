import { Injectable } from '@angular/core';
import { COUPONS } from '../../../data/mock/coupons';
import { CouponService } from '../coupon.service';

@Injectable()
export class MockCouponService extends CouponService {
  readonly coupons = COUPONS;

  load(): Promise<void> {
    return Promise.resolve();
  }
}
