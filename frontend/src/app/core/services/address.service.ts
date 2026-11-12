import { Signal } from '@angular/core';
import { Address } from '../models/user.model';

/**
 * The signed-in user's saved addresses. MockAddressService (localStorage) or HttpAddressService (backend),
 * chosen by IS_MOCK. Writes are synchronous for callers: `add` returns the new address (with its id) at once.
 */
export abstract class AddressService {
  abstract readonly addresses: Signal<Address[]>;

  /** Loads the addresses of the signed-in user; called by the app initializer. */
  abstract load(): Promise<void>;

  get(id: string): Address | undefined {
    return this.addresses().find((a) => a.id === id);
  }

  abstract add(data: Omit<Address, 'id'>): Address;
  abstract update(id: string, data: Omit<Address, 'id'>): void;
  abstract remove(id: string): void;
}
