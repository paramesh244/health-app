import { Signal, computed } from '@angular/core';
import { Patient } from '../models/user.model';

/**
 * The signed-in user's family members. MockFamilyService (localStorage) or HttpFamilyService (backend),
 * chosen by IS_MOCK. Writes are synchronous for callers: `add` returns the new member (with its id) at once.
 */
export abstract class FamilyService {
  abstract readonly members: Signal<Patient[]>;
  readonly self = computed(() => this.members().find((m) => m.relation === 'Self'));

  /** Loads the members of the signed-in user; called by the app initializer. */
  abstract load(): Promise<void>;

  get(id: string): Patient | undefined {
    return this.members().find((m) => m.id === id);
  }

  abstract add(data: Omit<Patient, 'id'>): Patient;
  abstract update(id: string, data: Omit<Patient, 'id'>): void;
  abstract remove(id: string): void;
}
