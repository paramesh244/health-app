import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { StaffApi } from '../data/staff-api';
import { AdminCentre, AdminCity } from '../data/staff.models';
import { loadable } from '../ui/load';
import { csv } from '../ui/staff-format';

/** SUPER_ADMIN: the cities we serve (by pincode prefix) and their collection centres. */
@Component({
  selector: 'st-locations',
  imports: [FormsModule, Icon, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head"><div><h1>Cities & centres</h1><p>Where we collect. A pincode is served when it starts with one of a city's prefixes.</p></div></div>

    <section class="st-panel">
      <h2>Cities <button type="button" class="btn btn--sm" (click)="editCity(null)"><app-icon name="plus" [size]="16" /> Add city</button></h2>
      <div class="st-table-wrap"><table class="st-table">
        <thead><tr><th>City</th><th>Pincode prefixes</th><th>Areas</th><th class="num">Centres</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (c of cities.data() ?? []; track c.slug) {
            <tr [class.st-off]="!c.active">
              <td><b>{{ c.name }}</b><span class="st-sub st-mono">{{ c.slug }}</span></td>
              <td class="st-mono">{{ c.pincodePrefixes.join(', ') }}</td>
              <td>{{ c.areas.slice(0, 4).join(', ') }}{{ c.areas.length > 4 ? ' +' + (c.areas.length - 4) : '' }}</td>
              <td class="num">{{ centreCount().get(c.slug) ?? 0 }}</td>
              <td><span class="st-pill" [class.on]="c.active" [class.off]="!c.active">{{ c.active ? 'Served' : 'Off' }}</span></td>
              <td><div class="st-row-actions"><button type="button" class="btn btn--ghost btn--sm" (click)="editCity(c)">Edit</button></div></td>
            </tr>
          }
        </tbody>
      </table></div>
    </section>

    <section class="st-panel">
      <h2>Centres <button type="button" class="btn btn--sm" (click)="editCentre(null)"><app-icon name="plus" [size]="16" /> Add centre</button></h2>
      <div class="st-table-wrap"><table class="st-table">
        <thead><tr><th>Centre</th><th>City</th><th>Timings</th><th>Phone</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (c of centres.data() ?? []; track c.id) {
            <tr [class.st-off]="!c.active">
              <td><b>{{ c.name }}</b><span class="st-sub">{{ c.address }}</span></td>
              <td>{{ cityName(c.city) }}<span class="st-sub">{{ c.area }}</span></td>
              <td>{{ c.timings }}</td>
              <td class="nowrap">{{ c.phone }}</td>
              <td><span class="st-pill" [class.on]="c.active" [class.off]="!c.active">{{ c.active ? 'Open' : 'Closed' }}</span></td>
              <td><div class="st-row-actions"><button type="button" class="btn btn--ghost btn--sm" (click)="editCentre(c)">Edit</button></div></td>
            </tr>
          }
        </tbody>
      </table></div>
    </section>

    <app-modal [(open)]="cityOpen" [heading]="newCity ? 'Add a city' : 'Edit ' + city.name" eyebrow="City">
      <form (ngSubmit)="saveCity()">
        <div class="st-form">
          <div><label class="st-label" for="ci-name">Name</label><input id="ci-name" class="input" name="name" [(ngModel)]="city.name" required /></div>
          <div><label class="st-label" for="ci-slug">Slug</label><input id="ci-slug" class="input st-mono" name="slug" [(ngModel)]="city.slug" [disabled]="!newCity" required pattern="[a-z0-9]+(-[a-z0-9]+)*" /></div>
          <div class="span"><label class="st-label" for="ci-pins">Pincode prefixes <span class="muted">(comma separated)</span></label><input id="ci-pins" class="input st-mono" name="pins" [(ngModel)]="pins" required placeholder="560, 562" /></div>
          <div class="span"><label class="st-label" for="ci-areas">Areas <span class="muted">(comma separated)</span></label><textarea id="ci-areas" class="textarea" rows="2" name="areas" [(ngModel)]="areas"></textarea></div>
          <div><label class="st-label" for="ci-sort">Sort order</label><input id="ci-sort" class="input" type="number" name="sort" [(ngModel)]="city.sortOrder" /></div>
          <label class="st-check span"><input type="checkbox" name="active" [(ngModel)]="city.active" /> Served (customers can pick it and book)</label>
        </div>
        <div class="st-foot"><button type="button" class="btn btn--ghost" (click)="cityOpen.set(false)">Cancel</button><button type="submit" class="btn" [disabled]="busy()">Save city</button></div>
      </form>
    </app-modal>

    <app-modal [(open)]="centreOpen" [heading]="newCentre ? 'Add a centre' : 'Edit ' + centre.name" eyebrow="Centre">
      <form (ngSubmit)="saveCentre()">
        <div class="st-form">
          <div><label class="st-label" for="ce-name">Name</label><input id="ce-name" class="input" name="name" [(ngModel)]="centre.name" required /></div>
          <div><label class="st-label" for="ce-id">Id</label><input id="ce-id" class="input st-mono" name="id" [(ngModel)]="centre.id" [disabled]="!newCentre" required pattern="[a-z0-9-]+" placeholder="c-mys-1" /></div>
          <div><label class="st-label" for="ce-city">City</label><select id="ce-city" class="select" name="city" [(ngModel)]="centre.city" required>
            @for (c of cities.data() ?? []; track c.slug) { <option [value]="c.slug">{{ c.name }}</option> }</select></div>
          <div><label class="st-label" for="ce-area">Area</label><input id="ce-area" class="input" name="area" [(ngModel)]="centre.area" required /></div>
          <div class="span"><label class="st-label" for="ce-addr">Address</label><input id="ce-addr" class="input" name="address" [(ngModel)]="centre.address" required /></div>
          <div><label class="st-label" for="ce-time">Timings</label><input id="ce-time" class="input" name="timings" [(ngModel)]="centre.timings" required placeholder="7 AM – 7 PM" /></div>
          <div><label class="st-label" for="ce-phone">Phone</label><input id="ce-phone" class="input" name="phone" [(ngModel)]="centre.phone" required /></div>
          <div class="span"><label class="st-label" for="ce-fac">Facilities <span class="muted">(comma separated)</span></label><input id="ce-fac" class="input" name="fac" [(ngModel)]="facilities" placeholder="Parking, Wheelchair access" /></div>
          <div><label class="st-label" for="ce-sort">Sort order</label><input id="ce-sort" class="input" type="number" name="sort" [(ngModel)]="centre.sortOrder" /></div>
          <label class="st-check span"><input type="checkbox" name="active" [(ngModel)]="centre.active" /> Open for lab visits</label>
        </div>
        <div class="st-foot"><button type="button" class="btn btn--ghost" (click)="centreOpen.set(false)">Cancel</button><button type="submit" class="btn" [disabled]="busy()">Save centre</button></div>
      </form>
    </app-modal>
  `,
})
export class AdminLocations {
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  protected readonly cities = loadable(() => this.api.cities());
  protected readonly centres = loadable(() => this.api.centres());
  protected readonly cityOpen = signal(false);
  protected readonly centreOpen = signal(false);
  protected readonly busy = signal(false);
  protected newCity = true;
  protected newCentre = true;
  protected city: AdminCity = { slug: '', name: '', areas: [], pincodePrefixes: [], sortOrder: 50, active: true };
  protected centre: AdminCentre = this.blankCentre();
  protected pins = '';
  protected areas = '';
  protected facilities = '';
  protected readonly centreCount = computed(() => {
    const m = new Map<string, number>();
    for (const c of this.centres.data() ?? []) m.set(c.city, (m.get(c.city) ?? 0) + 1);
    return m;
  });

  constructor() {
    this.cities.load();
    this.centres.load();
  }

  protected cityName(slug: string): string {
    return this.cities.data()?.find((c) => c.slug === slug)?.name ?? slug;
  }

  protected editCity(c: AdminCity | null): void {
    this.newCity = !c;
    this.city = c ? { ...c } : { slug: '', name: '', areas: [], pincodePrefixes: [], sortOrder: 50, active: true };
    this.pins = this.city.pincodePrefixes.join(', ');
    this.areas = this.city.areas.join(', ');
    this.cityOpen.set(true);
  }

  protected editCentre(c: AdminCentre | null): void {
    this.newCentre = !c;
    this.centre = c ? { ...c } : this.blankCentre();
    this.facilities = this.centre.facilities.join(', ');
    this.centreOpen.set(true);
  }

  protected saveCity(): void {
    this.save(this.api.saveCity({ ...this.city, pincodePrefixes: csv(this.pins), areas: csv(this.areas) }, this.newCity), () => {
      this.cityOpen.set(false);
      this.cities.load();
    });
  }

  protected saveCentre(): void {
    this.save(this.api.saveCentre({ ...this.centre, facilities: csv(this.facilities) }, this.newCentre), () => {
      this.centreOpen.set(false);
      this.centres.load();
    });
  }

  private save(call: import('rxjs').Observable<unknown>, after: () => void): void {
    this.busy.set(true);
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.show('Saved — live for customers now');
        after();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }

  private blankCentre(): AdminCentre {
    return { id: '', city: this.cities?.data()?.[0]?.slug ?? '', name: '', address: '', area: '', timings: '7 AM – 7 PM', phone: '', facilities: [], sortOrder: 50, active: true };
  }
}
