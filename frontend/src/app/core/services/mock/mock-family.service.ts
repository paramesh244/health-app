import { Injectable } from '@angular/core';
import { Patient } from '../../models/user.model';
import { SEED_FAMILY } from '../../../data/mock/account-seed';
import { uid } from '../../utils/id';
import { FamilyService } from '../family.service';
import { persistedSignal } from '../persisted-signal';

/** Mock family members (IS_MOCK=true), kept in localStorage. */
@Injectable()
export class MockFamilyService extends FamilyService {
  readonly members = persistedSignal<Patient[]>('family', SEED_FAMILY);

  load(): Promise<void> {
    return Promise.resolve();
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
