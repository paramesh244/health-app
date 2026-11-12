import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, untracked } from '@angular/core';
import { Address } from '../../models/user.model';
import { AddressService } from '../address.service';
import { AuthService } from '../auth.service';
import { ToastService } from '../toast.service';
import { API_URL } from './api';
import { RemoteCollection } from './remote-collection';

/** Addresses stored on the backend (/api/me/addresses); reloads when the signed-in user changes. */
@Injectable()
export class HttpAddressService extends AddressService {
  private readonly auth = inject(AuthService);
  private readonly list = new RemoteCollection<Address>(inject(HttpClient), inject(ToastService), `${API_URL}/me/addresses`, 'address');
  readonly addresses = this.list.items.asReadonly();

  constructor() {
    super();
    effect(() => {
      const userId = this.auth.user()?.id ?? null;
      untracked(() => void this.list.loadFor(userId));
    });
  }

  load(): Promise<void> {
    return this.list.loadFor(this.auth.user()?.id ?? null);
  }

  add(data: Omit<Address, 'id'>): Address {
    return this.list.add(data);
  }

  update(id: string, data: Omit<Address, 'id'>): void {
    this.list.update(id, data);
  }

  remove(id: string): void {
    this.list.remove(id);
  }
}
