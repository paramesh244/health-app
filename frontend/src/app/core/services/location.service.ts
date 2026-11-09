import { Injectable, computed } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { CENTRES, CITIES } from '../../data/mock/cities-centres';
import { City } from '../models/centre.model';
import { persistedSignal } from './persisted-signal';

export interface Serviceability {
  serviceable: boolean;
  city?: City;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class LocationService {
  readonly cities = CITIES;
  readonly citySlug = persistedSignal<string | null>('city', null);
  readonly city = computed(() => CITIES.find((c) => c.slug === this.citySlug()) ?? CITIES[0]);
  readonly hasChosen = computed(() => this.citySlug() !== null);
  readonly centres = computed(() => CENTRES.filter((c) => c.city === this.city().slug));

  setCity(slug: string): void {
    this.citySlug.set(slug);
  }

  centresIn(slug: string) {
    return CENTRES.filter((c) => c.city === slug);
  }

  checkPincode(pincode: string): Observable<Serviceability> {
    const city = /^\d{6}$/.test(pincode) ? CITIES.find((c) => c.pincodePrefixes.some((p) => pincode.startsWith(p))) : undefined;
    const result: Serviceability = city
      ? { serviceable: true, city, message: `We deliver to ${pincode} · ${city.name}. Express collection available.` }
      : { serviceable: false, message: /^\d{6}$/.test(pincode) ? `We don't serve ${pincode} yet. Try a nearby pincode.` : 'Enter a valid 6-digit pincode.' };
    return of(result).pipe(delay(350));
  }
}
