import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Bill } from '../../utils/pricing';
import { PricingService, QuoteRequest } from '../pricing.service';
import { API_URL, friendlyErrors } from './api';

/** Authoritative bill from the backend (POST /api/quote): current prices, coupon validity, fee rules. */
@Injectable()
export class HttpPricingService extends PricingService {
  private readonly http = inject(HttpClient);

  quote(request: QuoteRequest): Observable<Bill> {
    return this.http.post<Bill>(`${API_URL}/quote`, request).pipe(friendlyErrors);
  }
}
