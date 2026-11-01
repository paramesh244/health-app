import { WritableSignal, effect, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

/** A signal that hydrates from and writes back to localStorage. Call in an injection context. */
export function persistedSignal<T>(key: string, initial: T | (() => T)): WritableSignal<T> {
  const storage = inject(StorageService);
  const fallback = typeof initial === 'function' ? (initial as () => T)() : initial;
  const state = signal<T>(storage.get(key, fallback));
  effect(() => storage.set(key, state()));
  return state;
}
