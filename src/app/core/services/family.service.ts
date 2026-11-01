import { Injectable, computed } from '@angular/core';
import { Patient } from '../models/user.model';
import { SEED_FAMILY } from '../../data/mock/account-seed';
import { persistedSignal } from './persisted-signal';
import { uid } from '../utils/id';

@Injectable({ providedIn: 'root' })
export class FamilyService {
  readonly members = persistedSignal<Patient[]>('family', SEED_FAMILY);
  readonly self = computed(() => this.members().find((m) => m.relation === 'Self'));

  get(id: string): Patient | undefined {
    return this.members().find((m) => m.id === id);
  }

  add(data: Omit<Patient, 'id'>): Patient {
    const patient = { ...data, id: uid('pt-') };
    this.members.update((m) => [...m, patient]);
    return patient;
  }

  update(id: string, data: Omit<Patient, 'id'>): void {
    this.members.update((m) => m.map((p) => (p.id === id ? { ...data, id } : p)));
  }

  remove(id: string): void {
    this.members.update((m) => m.filter((p) => p.id !== id));
  }
}
