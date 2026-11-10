import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Coupon } from '../../models/coupon.model';
import { CouponService } from '../coupon.service';
import { API_URL } from './api';

@Injectable()
export class HttpCouponService extends CouponService {
  private readonly http = inject(HttpClient);
  coupons: Coupon[] = [];

  async load(): Promise<void> {
    this.coupons = await firstValueFrom(this.http.get<Coupon[]>(`${API_URL}/coupons`));
  }
}
