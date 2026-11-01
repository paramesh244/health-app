import { Injectable } from '@angular/core';
import { Address } from '../models/user.model';
import { SEED_ADDRESSES } from '../../data/mock/account-seed';
import { persistedSignal } from './persisted-signal';
import { uid } from '../utils/id';

@Injectable({ providedIn: 'root' })
export class AddressService {
  readonly addresses = persistedSignal<Address[]>('addresses', SEED_ADDRESSES);

  get(id: string): Address | undefined {
    return this.addresses().find((a) => a.id === id);
  }

  add(data: Omit<Address, 'id'>): Address {
    const address = { ...data, id: uid('ad-') };
    this.addresses.update((a) => [...a, address]);
    return address;
  }

  update(id: string, data: Omit<Address, 'id'>): void {
    this.addresses.update((a) => a.map((x) => (x.id === id ? { ...data, id } : x)));
  }

  remove(id: string): void {
    this.addresses.update((a) => a.filter((x) => x.id !== id));
  }
}
