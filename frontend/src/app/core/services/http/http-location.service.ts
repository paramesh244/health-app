import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { Centre, City } from '../../models/centre.model';
import { LocationService, Serviceability } from '../location.service';
import { API_URL } from './api';

/** Locations backed by the API. Cities and centres are loaded once at startup. */
@Injectable()
export class HttpLocationService extends LocationService {
  private readonly http = inject(HttpClient);

  async load(): Promise<void> {
    const [cities, centres] = await Promise.all([
      firstValueFrom(this.http.get<City[]>(`${API_URL}/cities`)),
      firstValueFrom(this.http.get<Centre[]>(`${API_URL}/centres`)),
    ]);
    this.cityList.set(cities);
    this.centreList.set(centres);
  }

  checkPincode(pincode: string): Observable<Serviceability> {
    return this.http.get<Serviceability>(`${API_URL}/serviceability`, { params: { pincode } });
  }
}
