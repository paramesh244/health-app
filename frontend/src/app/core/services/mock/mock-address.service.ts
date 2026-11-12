import { Injectable } from '@angular/core';
import { Address } from '../../models/user.model';
import { SEED_ADDRESSES } from '../../../data/mock/account-seed';
import { uid } from '../../utils/id';
import { AddressService } from '../address.service';
import { persistedSignal } from '../persisted-signal';

/** Mock addresses (IS_MOCK=true), kept in localStorage. */
@Injectable()
export class MockAddressService extends AddressService {
  readonly addresses = persistedSignal<Address[]>('addresses', SEED_ADDRESSES);

  load(): Promise<void> {
    return Promise.resolve();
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
