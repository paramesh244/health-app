import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CollectionMode, PaymentMethod, Slot } from '../../core/models/booking.model';
import { Address, Patient } from '../../core/models/user.model';
import { AddressService } from '../../core/services/address.service';
import { BookingService } from '../../core/services/booking.service';
import { CartService } from '../../core/services/cart.service';
import { FamilyService } from '../../core/services/family.service';
import { LocationService } from '../../core/services/location.service';
import { ApiFailure } from '../../core/services/http/api';
import { PricingService, QuoteRequest } from '../../core/services/pricing.service';
import { ToastService } from '../../core/services/toast.service';
import { UiService } from '../../core/services/ui.service';
import { Bill } from '../../core/utils/pricing';
import { AddressForm } from '../../shared/components/address-form';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { PatientForm } from '../../shared/components/patient-form';
import { SlotPicker } from '../../shared/components/slot-picker';
import { Stepper } from '../../shared/components/stepper';
import { InrPipe, RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';

const STEPS = ['Patients', 'Collection', 'Slot', 'Review & pay'];

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, Icon, Stepper, SlotPicker, PatientForm, AddressForm, EmptyState, InrPipe, Time12Pipe, RelativeDayPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout {
  protected readonly cart = inject(CartService);
  protected readonly family = inject(FamilyService);
  protected readonly addresses = inject(AddressService);
  protected readonly location = inject(LocationService);
  protected readonly ui = inject(UiService);
  private readonly bookings = inject(BookingService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly pricing = inject(PricingService);

  protected readonly steps = STEPS;
  protected readonly step = signal(0);

  // Step 1 — patients & per-test assignment
  protected readonly selected = signal<string[]>(this.family.self() ? [this.family.self()!.id] : []);
  /** itemId → patientIds */
  protected readonly assign = signal<Record<string, string[]>>(
    Object.fromEntries(this.cart.items().map((i) => [i.id, [...this.selected()]])),
  );
  protected readonly addingPatient = signal(false);
  protected readonly selectedPatients = computed(() =>
    this.selected().map((id) => this.family.get(id)).filter((p): p is Patient => !!p),
  );
  protected readonly patientNames = computed(() => this.selectedPatients().map((p) => p.name).join(', '));

  // Step 2 — collection
  protected readonly mode = signal<CollectionMode>('home');
  protected readonly addressId = signal<string | null>(this.addresses.addresses()[0]?.id ?? null);
  protected readonly centreId = signal<string | null>(null);
  protected readonly addingAddress = signal(false);
  protected readonly address = computed(() => (this.addressId() ? this.addresses.get(this.addressId()!) : undefined));
  protected readonly centre = computed(() => this.location.centres().find((c) => c.id === this.centreId()));

  // Step 3 — slot
  protected readonly slot = signal<Slot | null>(null);

  // Step 4 — payment
  protected readonly payment = signal<PaymentMethod>('upi');
  protected readonly placing = signal(false);

  protected readonly lines = computed(() =>
    this.cart.items().map((i) => ({ item: i, patientIds: (this.assign()[i.id] ?? []).filter((id) => this.selected().includes(id)) })),
  );
  private readonly quoteRequest = computed<QuoteRequest>(() => ({
    lines: this.lines().map((l) => ({ itemId: l.item.id, qty: l.patientIds.length })),
    couponCode: this.cart.couponCode(),
    mode: this.mode(),
  }));
  /** Instant local estimate, shown until the authoritative quote for the same inputs arrives. */
  private readonly estimate = computed(() =>
    this.pricing.estimate(
      this.lines().map((l) => ({ price: l.item.price, mrp: l.item.mrp, qty: l.patientIds.length })),
      this.cart.couponCode(),
      this.mode(),
    ),
  );
  private readonly quoted = signal<{ key: string; bill: Bill } | null>(null);
  /** Bumped to force a fresh quote (e.g. after the server reports PRICE_CHANGED). */
  private readonly requote = signal(0);
  protected readonly bill = computed(() => {
    const q = this.quoted();
    return q && q.key === JSON.stringify(this.quoteRequest()) ? q.bill : this.estimate();
  });
  protected readonly maxFasting = computed(() =>
    Math.max(0, ...this.lines().filter((l) => l.patientIds.length).map((l) => l.item.fastingHours)),
  );

  protected readonly canContinue = computed(() => {
    switch (this.step()) {
      case 0:
        return this.selected().length > 0 && this.lines().every((l) => l.patientIds.length > 0);
      case 1:
        return this.mode() === 'home' ? !!this.address() : !!this.centre();
      case 2:
        return !!this.slot();
      default:
        return !this.placing();
    }
  });

  protected readonly blocker = computed(() => {
    if (this.canContinue()) return '';
    return ['Assign every test to at least one patient', this.mode() === 'home' ? 'Choose a collection address' : 'Choose a centre', 'Pick a time slot', ''][this.step()];
  });

  constructor() {
    // Refresh the authoritative quote (server prices in API mode) whenever patients, coupon or mode change.
    effect((onCleanup) => {
      const request = this.quoteRequest();
      this.requote();
      const key = JSON.stringify(request);
      let sub: { unsubscribe(): void } | undefined;
      const timer = setTimeout(() => {
        sub = this.pricing.quote(request).subscribe({
          next: (bill) => this.quoted.set({ key, bill }),
          error: (e: Error) => console.warn('[quote] using local estimate:', e.message),
        });
      }, 250);
      onCleanup(() => {
        clearTimeout(timer);
        sub?.unsubscribe();
      });
    });
  }

  protected togglePatient(id: string): void {
    const on = this.selected().includes(id);
    this.selected.update((s) => (on ? s.filter((x) => x !== id) : [...s, id]));
    this.assign.update((a) =>
      Object.fromEntries(Object.entries(a).map(([item, ids]) => [item, on ? ids.filter((x) => x !== id) : [...new Set([...ids, id])]])),
    );
  }

  protected toggleCell(itemId: string, patientId: string): void {
    this.assign.update((a) => {
      const ids = a[itemId] ?? [];
      return { ...a, [itemId]: ids.includes(patientId) ? ids.filter((x) => x !== patientId) : [...ids, patientId] };
    });
  }

  protected has(itemId: string, patientId: string): boolean {
    return (this.assign()[itemId] ?? []).includes(patientId);
  }

  protected addPatient(data: Omit<Patient, 'id'>): void {
    const p = this.family.add(data);
    this.addingPatient.set(false);
    this.togglePatient(p.id);
    this.toast.show(`${p.name} added`);
  }

  protected addAddress(data: Omit<Address, 'id'>): void {
    const a = this.addresses.add(data);
    this.addressId.set(a.id);
    this.addingAddress.set(false);
    this.toast.show('Address saved');
  }

  protected setMode(m: CollectionMode): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.slot.set(null);
  }

  protected next(): void {
    if (!this.canContinue()) return;
    if (this.step() < 3) {
      this.step.update((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.place();
    }
  }

  protected goTo(i: number): void {
    if (i < this.step()) this.step.set(i);
  }

  private place(): void {
    const slot = this.slot();
    if (!slot) return;
    this.placing.set(true);
    const { couponResult: _, ...bill } = this.bill();
    this.bookings
      .create({
        mode: this.mode(),
        slot,
        address: this.mode() === 'home' ? this.address() : undefined,
        centre: this.mode() === 'lab' ? this.centre() : undefined,
        patients: this.selectedPatients().filter((p) => this.lines().some((l) => l.patientIds.includes(p.id))),
        lines: this.lines().map((l) => ({
          itemId: l.item.id,
          name: l.item.name,
          kind: l.item.kind,
          price: l.item.price,
          mrp: l.item.mrp,
          patientIds: l.patientIds,
          fastingHours: l.item.fastingHours,
        })),
        bill,
        payment: { method: this.payment(), paid: this.payment() !== 'cash' },
      })
      .subscribe({
        next: (b) => {
          this.cart.clear();
          this.router.navigate(['/booking', b.id, 'confirmed'], { replaceUrl: true });
        },
        error: (e: ApiFailure) => {
          this.placing.set(false);
          this.toast.show(e.message, 'error', undefined, 7000);
          if (e.code === 'SLOT_FULL' || e.code === 'SLOT_UNAVAILABLE') {
            this.slot.set(null);
            this.step.set(2); // back to the slot picker, which reloads availability
          } else if (e.code === 'PRICE_CHANGED') {
            this.quoted.set(null);
            this.requote.update((n) => n + 1); // show the new total; the customer can pay again
          }
        },
      });
  }
}
