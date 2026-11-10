import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { CENTRES, CITIES } from '../../../data/mock/cities-centres';
import { LocationService, Serviceability } from '../location.service';

/** Mock locations (IS_MOCK=true). */
@Injectable()
export class MockLocationService extends LocationService {
  constructor() {
    super();
    this.cityList.set(CITIES);
    this.centreList.set(CENTRES);
  }

  load(): Promise<void> {
    return Promise.resolve();
  }

  checkPincode(pincode: string): Observable<Serviceability> {
    const city = /^\d{6}$/.test(pincode) ? CITIES.find((c) => c.pincodePrefixes.some((p) => pincode.startsWith(p))) : undefined;
    const result: Serviceability = city
      ? { serviceable: true, city, message: `We deliver to ${pincode} · ${city.name}. Express collection available.` }
      : { serviceable: false, message: /^\d{6}$/.test(pincode) ? `We don't serve ${pincode} yet. Try a nearby pincode.` : 'Enter a valid 6-digit pincode.' };
    return of(result).pipe(delay(350));
  }
}
