import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Bill } from '../../utils/pricing';
import { CatalogService } from '../catalog.service';
import { PricingService, QuoteRequest } from '../pricing.service';

/** Mock quote (IS_MOCK=true): the same local calculation as `estimate`, priced from the mock catalog. */
@Injectable()
export class MockPricingService extends PricingService {
  private readonly catalog = inject(CatalogService);

  quote(request: QuoteRequest): Observable<Bill> {
    const lines = request.lines.flatMap((l) => {
      const item = this.catalog.getById(l.itemId);
      return item ? [{ price: item.price, mrp: item.mrp, qty: l.qty }] : [];
    });
    return of(this.estimate(lines, request.couponCode, request.mode));
  }
}
