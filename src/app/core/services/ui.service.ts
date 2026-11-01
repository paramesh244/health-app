import { Injectable, signal } from '@angular/core';

/** Global overlay state (search palette, location picker). */
@Injectable({ providedIn: 'root' })
export class UiService {
  readonly searchOpen = signal(false);
  readonly locationOpen = signal(false);

  openSearch(): void {
    this.searchOpen.set(true);
  }

  openLocation(): void {
    this.locationOpen.set(true);
  }
}
