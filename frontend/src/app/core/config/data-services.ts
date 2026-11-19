import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { EnvironmentProviders, inject, makeEnvironmentProviders, provideAppInitializer } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AddressService } from '../services/address.service';
import { AuthService } from '../services/auth.service';
import { BookingService } from '../services/booking.service';
import { CatalogService } from '../services/catalog.service';
import { CouponService } from '../services/coupon.service';
import { FamilyService } from '../services/family.service';
import { authInterceptor } from '../services/http/auth.interceptor';
import { staffInterceptor } from '../../staff/data/staff-session';
import { HttpAddressService } from '../services/http/http-address.service';
import { HttpAuthService } from '../services/http/http-auth.service';
import { HttpBookingService } from '../services/http/http-booking.service';
import { HttpCatalogService } from '../services/http/http-catalog.service';
import { HttpCouponService } from '../services/http/http-coupon.service';
import { HttpFamilyService } from '../services/http/http-family.service';
import { HttpLocationService } from '../services/http/http-location.service';
import { HttpPricingService } from '../services/http/http-pricing.service';
import { HttpReportService } from '../services/http/http-report.service';
import { HttpSlotService } from '../services/http/http-slot.service';
import { LocationService } from '../services/location.service';
import { MockAddressService } from '../services/mock/mock-address.service';
import { MockAuthService } from '../services/mock/mock-auth.service';
import { MockBookingService } from '../services/mock/mock-booking.service';
import { MockCatalogService } from '../services/mock/mock-catalog.service';
import { MockCouponService } from '../services/mock/mock-coupon.service';
import { MockFamilyService } from '../services/mock/mock-family.service';
import { MockLocationService } from '../services/mock/mock-location.service';
import { MockPricingService } from '../services/mock/mock-pricing.service';
import { MockReportService } from '../services/mock/mock-report.service';
import { MockSlotService } from '../services/mock/mock-slot.service';
import { PricingService } from '../services/pricing.service';
import { ReportService } from '../services/report.service';
import { SlotService } from '../services/slot.service';

/**
 * Chooses mock or API-backed data services from IS_MOCK in .env:
 *   IS_MOCK=true          → Mock* services (in-memory/localStorage data, no backend calls)
 *   IS_MOCK=false/missing → Http* services (Spring Boot backend at API_URL, JWT auth)
 * Components inject the abstract services and never know which one they got.
 */
export function provideDataServices(): EnvironmentProviders {
  const mock = environment.isMock;
  return makeEnvironmentProviders([
    provideHttpClient(withFetch(), withInterceptors(mock ? [] : [authInterceptor, staffInterceptor])),
    { provide: CatalogService, useClass: mock ? MockCatalogService : HttpCatalogService },
    { provide: LocationService, useClass: mock ? MockLocationService : HttpLocationService },
    { provide: CouponService, useClass: mock ? MockCouponService : HttpCouponService },
    { provide: AuthService, useClass: mock ? MockAuthService : HttpAuthService },
    { provide: FamilyService, useClass: mock ? MockFamilyService : HttpFamilyService },
    { provide: AddressService, useClass: mock ? MockAddressService : HttpAddressService },
    { provide: SlotService, useClass: mock ? MockSlotService : HttpSlotService },
    { provide: PricingService, useClass: mock ? MockPricingService : HttpPricingService },
    { provide: BookingService, useClass: mock ? MockBookingService : HttpBookingService },
    { provide: ReportService, useClass: mock ? MockReportService : HttpReportService },
    // Data the UI reads synchronously is loaded before the first render.
    provideAppInitializer(() => {
      const [catalog, location, coupons] = [inject(CatalogService), inject(LocationService), inject(CouponService)];
      const [auth, family, addresses] = [inject(AuthService), inject(FamilyService), inject(AddressService)];
      const [bookings, reports] = [inject(BookingService), inject(ReportService)];
      const reference = Promise.all([catalog.load(), location.load(), coupons.load()]);
      const account = auth.load().then(() => Promise.all([family.load(), addresses.load(), bookings.load(), reports.load()]));
      return Promise.all([reference, account]).then(
        () => undefined,
        (err: unknown) => console.error(`[api] Could not load data from ${environment.apiUrl}. Is the backend running?`, err),
      );
    }),
  ]);
}
