import { provideHttpClient, withFetch } from '@angular/common/http';
import { EnvironmentProviders, inject, makeEnvironmentProviders, provideAppInitializer } from '@angular/core';
import { environment } from '../../../environments/environment';
import { CatalogService } from '../services/catalog.service';
import { CouponService } from '../services/coupon.service';
import { HttpCatalogService } from '../services/http/http-catalog.service';
import { HttpCouponService } from '../services/http/http-coupon.service';
import { HttpLocationService } from '../services/http/http-location.service';
import { LocationService } from '../services/location.service';
import { MockCatalogService } from '../services/mock/mock-catalog.service';
import { MockCouponService } from '../services/mock/mock-coupon.service';
import { MockLocationService } from '../services/mock/mock-location.service';

/**
 * Chooses mock or API-backed data services from IS_MOCK in .env:
 *   IS_MOCK=true          → Mock* services (in-memory data, no backend calls)
 *   IS_MOCK=false/missing → Http* services (Spring Boot backend at API_URL)
 * Components inject the abstract services and never know which one they got.
 */
export function provideDataServices(): EnvironmentProviders {
  const mock = environment.isMock;
  return makeEnvironmentProviders([
    provideHttpClient(withFetch()),
    { provide: CatalogService, useClass: mock ? MockCatalogService : HttpCatalogService },
    { provide: LocationService, useClass: mock ? MockLocationService : HttpLocationService },
    { provide: CouponService, useClass: mock ? MockCouponService : HttpCouponService },
    // Reference data the UI reads synchronously is loaded before the first render.
    provideAppInitializer(() => {
      const loads = [inject(CatalogService).load(), inject(LocationService).load(), inject(CouponService).load()];
      return Promise.all(loads).then(
        () => undefined,
        (err: unknown) => console.error(`[api] Could not load data from ${environment.apiUrl}. Is the backend running?`, err),
      );
    }),
  ]);
}
