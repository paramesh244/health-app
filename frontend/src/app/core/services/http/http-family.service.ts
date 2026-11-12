import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, untracked } from '@angular/core';
import { Patient } from '../../models/user.model';
import { AuthService } from '../auth.service';
import { FamilyService } from '../family.service';
import { ToastService } from '../toast.service';
import { API_URL } from './api';
import { RemoteCollection } from './remote-collection';

/** Family members stored on the backend (/api/me/patients); reloads when the signed-in user changes. */
@Injectable()
export class HttpFamilyService extends FamilyService {
  private readonly auth = inject(AuthService);
  private readonly list = new RemoteCollection<Patient>(inject(HttpClient), inject(ToastService), `${API_URL}/me/patients`, 'family member');
  readonly members = this.list.items.asReadonly();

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

  add(data: Omit<Patient, 'id'>): Patient {
    return this.list.add(data);
  }

  update(id: string, data: Omit<Patient, 'id'>): void {
    this.list.update(id, data);
  }

  remove(id: string): void {
    this.list.remove(id);
  }
}
