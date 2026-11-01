import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Address } from '../../core/models/user.model';
import { AddressService } from '../../core/services/address.service';
import { ToastService } from '../../core/services/toast.service';
import { AddressForm } from '../../shared/components/address-form';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';

@Component({
  selector: 'app-addresses',
  imports: [Icon, Modal, AddressForm, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <div>
        <h2>Saved addresses</h2>
        <p class="muted small">Where our eMedics collect your samples.</p>
      </div>
      <button type="button" class="btn btn--sm" (click)="openNew()"><app-icon name="plus" [size]="16" /> Add address</button>
    </div>

    <div class="grid">
      @for (a of addresses.addresses(); track a.id) {
        <div class="addr">
          <div class="top">
            <span class="ic"><app-icon [name]="a.label === 'Home' ? 'home' : a.label === 'Work' ? 'building' : 'pin'" [size]="20" /></span>
            <b>{{ a.label }}</b>
            <div class="acts">
              <button type="button" class="ib" (click)="edit(a)" aria-label="Edit address"><app-icon name="edit" [size]="16" /></button>
              <button type="button" class="ib del" (click)="remove(a)" aria-label="Delete address"><app-icon name="trash" [size]="16" /></button>
            </div>
          </div>
          <p>{{ a.line1 }}</p>
          @if (a.line2) { <p>{{ a.line2 }}</p> }
          <p>{{ a.city }} – {{ a.pincode }}</p>
          @if (a.landmark) { <small>Landmark: {{ a.landmark }}</small> }
        </div>
      } @empty {
        <app-empty-state class="span" icon="pin" heading="No saved addresses" text="Add an address to speed up home collection bookings." />
      }
    </div>

    <app-modal [(open)]="open" [heading]="editing() ? 'Edit address' : 'Add address'" eyebrow="Home collection">
      <app-address-form [initial]="editing()" (saved)="save($event)">
        <button type="button" class="btn btn--ghost" (click)="open.set(false)">Cancel</button>
      </app-address-form>
    </app-modal>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
    h2 { font-size: var(--fs-xl); }
    .grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 12px; }
    .addr { padding: 20px; border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--line); font-size: var(--fs-sm); color: var(--text-2); }
    .top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; color: var(--ink); }
    .top b { flex: 1; }
    .ic { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--teal-50); color: var(--teal-600); }
    small { color: var(--muted); font-size: var(--fs-xs); }
    .acts { display: flex; gap: 4px; }
    .ib { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: var(--muted); }
    .ib:hover { background: var(--sand); color: var(--ink); }
    .ib.del:hover { background: var(--danger-100); color: var(--danger); }
    .span { grid-column: 1 / -1; }
  `,
})
export class Addresses {
  protected readonly addresses = inject(AddressService);
  private readonly toast = inject(ToastService);
  protected readonly open = signal(false);
  protected readonly editing = signal<Address | null>(null);

  protected openNew(): void {
    this.editing.set(null);
    this.open.set(true);
  }

  protected edit(a: Address): void {
    this.editing.set(a);
    this.open.set(true);
  }

  protected save(data: Omit<Address, 'id'>): void {
    const e = this.editing();
    if (e) this.addresses.update(e.id, data);
    else this.addresses.add(data);
    this.open.set(false);
    this.toast.show(e ? 'Address updated' : 'Address added');
  }

  protected remove(a: Address): void {
    if (!confirm(`Delete the ${a.label} address?`)) return;
    this.addresses.remove(a.id);
    this.toast.show('Address deleted', 'info');
  }
}
