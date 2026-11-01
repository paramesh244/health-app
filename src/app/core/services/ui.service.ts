import { Injectable, signal } from '@angular/core';

/** Global overlay state (search palette, location picker). */
@Injectable({ providedIn: 'root' })
export class UiService {
  readonly searchOpen = signal(false);
  readonly locationOpen = signal(false);

  /** The home hero's search bar while it is mounted. The header docks it into the navbar on scroll. */
  readonly heroSearch = signal<HTMLElement | null>(null);
  /** True while the hero search still sits below the navbar, so the navbar's own search stays hidden. */
  readonly heroSearchVisible = signal(false);
  /** True while the bar is flying between the hero and the navbar. */
  readonly searchMorphing = signal(false);

  openSearch(): void {
    this.searchOpen.set(true);
  }

  openLocation(): void {
    this.locationOpen.set(true);
  }
}
