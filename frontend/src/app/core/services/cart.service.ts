import { Injectable, computed, inject } from '@angular/core';
import { CatalogItem } from '../models/catalog.model';
import { CatalogService } from './catalog.service';
import { ToastService } from './toast.service';
import { persistedSignal } from './persisted-signal';
import { PricingService } from './pricing.service';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly catalog = inject(CatalogService);
  private readonly toast = inject(ToastService);
  private readonly pricing = inject(PricingService);

  private readonly ids = persistedSignal<string[]>('cart', []);
  readonly couponCode = persistedSignal<string | null>('coupon', null);

  readonly items = computed(() =>
    this.ids()
      .map((id) => this.catalog.getById(id))
      .filter((i): i is CatalogItem => !!i),
  );
  readonly count = computed(() => this.items().length);
  readonly isEmpty = computed(() => this.count() === 0);
  readonly maxFasting = computed(() => Math.max(0, ...this.items().map((i) => i.fastingHours)));

  /** Single-patient estimate shown in the cart (checkout multiplies per patient). */
  readonly bill = computed(() =>
    this.pricing.estimate(this.items().map((i) => ({ price: i.price, mrp: i.mrp, qty: 1 })), this.couponCode(), 'home'),
  );

  has(id: string): boolean {
    return this.ids().includes(id);
  }

  add(item: CatalogItem): void {
    if (this.has(item.id)) return;
    this.ids.update((ids) => [...ids, item.id]);
    this.toast.show(`${item.name} added to cart`, 'success', { label: 'View cart', link: '/cart' });
  }

  remove(id: string): void {
    this.ids.update((ids) => ids.filter((x) => x !== id));
  }

  toggle(item: CatalogItem): void {
    this.has(item.id) ? this.remove(item.id) : this.add(item);
  }

  applyCoupon(code: string | null): void {
    this.couponCode.set(code ? code.trim().toUpperCase() : null);
  }

  clear(): void {
    this.ids.set([]);
    this.couponCode.set(null);
  }
}
