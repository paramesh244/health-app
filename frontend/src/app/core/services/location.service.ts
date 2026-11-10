import { computed, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Centre, City } from '../models/centre.model';
import { persistedSignal } from './persisted-signal';

export interface Serviceability {
  serviceable: boolean;
  city?: City;
  message: string;
}

/** Stand-in used only if city data could not be loaded, so templates never see `undefined`. */
const NO_CITY: City = { slug: '', name: '', areas: [], pincodePrefixes: [] };

/**
 * Cities, centres and the user's chosen city. Data comes from MockLocationService or
 * HttpLocationService (chosen by IS_MOCK); the selection logic below is shared.
 */
export abstract class LocationService {
  protected readonly cityList = signal<City[]>([]);
  protected readonly centreList = signal<Centre[]>([]);

  readonly citySlug = persistedSignal<string | null>('city', null);
  readonly city = computed(() => this.cityList().find((c) => c.slug === this.citySlug()) ?? this.cityList()[0] ?? NO_CITY);
  readonly hasChosen = computed(() => this.citySlug() !== null);
  readonly centres = computed(() => this.centreList().filter((c) => c.city === this.city().slug));

  get cities(): City[] {
    return this.cityList();
  }

  /** Every centre across all cities. */
  get allCentres(): Centre[] {
    return this.centreList();
  }

  /** Loads cities and centres; called once by the app initializer. */
  abstract load(): Promise<void>;

  abstract checkPincode(pincode: string): Observable<Serviceability>;

  setCity(slug: string): void {
    this.citySlug.set(slug);
  }

  centresIn(slug: string): Centre[] {
    return this.centreList().filter((c) => c.city === slug);
  }
}
