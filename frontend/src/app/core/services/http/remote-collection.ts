import { HttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../toast.service';
import { apiErrorMessage } from './api';

/**
 * A per-user list stored on the server (family members, addresses) with optimistic writes:
 * add/update/remove change the list immediately (ids are generated here, so callers can use them
 * right away), then PUT/DELETE in the background. If the server rejects a change it is rolled back
 * and an error toast explains why.
 */
export class RemoteCollection<T extends { id: string }> {
  readonly items = signal<T[]>([]);
  private loadedFor: string | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly toast: ToastService,
    private readonly url: string,
    private readonly noun: string,
  ) {}

  /** Loads the list for this user (no-op if already loaded); clears it when `userId` is null. */
  async loadFor(userId: string | null): Promise<void> {
    if (userId === this.loadedFor) return;
    this.loadedFor = userId;
    this.items.set([]);
    if (!userId) return;
    try {
      const list = await firstValueFrom(this.http.get<T[]>(this.url));
      if (this.loadedFor === userId) this.items.set(list);
    } catch (err) {
      this.loadedFor = null; // allow a retry on the next call
      console.error(`[api] Could not load ${this.noun}s`, err);
    }
  }

  add(data: Omit<T, 'id'>): T {
    const item = { ...data, id: crypto.randomUUID() } as T;
    this.items.update((list) => [...list, item]);
    this.save(item, () => this.items.update((list) => list.filter((x) => x.id !== item.id)));
    return item;
  }

  update(id: string, data: Omit<T, 'id'>): void {
    const before = this.items().find((x) => x.id === id);
    if (!before) return;
    const item = { ...data, id } as T;
    this.replace(item);
    this.save(item, () => this.replace(before));
  }

  remove(id: string): void {
    const index = this.items().findIndex((x) => x.id === id);
    if (index < 0) return;
    const removed = this.items()[index];
    this.items.update((list) => list.filter((x) => x.id !== id));
    this.http.delete(`${this.url}/${id}`).subscribe({
      error: (err) => {
        this.items.update((list) => [...list.slice(0, index), removed, ...list.slice(index)]);
        this.fail(err);
      },
    });
  }

  private save(item: T, rollback: () => void): void {
    const { id, ...body } = item;
    this.http.put<T>(`${this.url}/${id}`, body).subscribe({
      next: (saved) => this.replace(saved), // the server may normalise fields (e.g. city from pincode)
      error: (err) => {
        rollback();
        this.fail(err);
      },
    });
  }

  private replace(item: T): void {
    this.items.update((list) => list.map((x) => (x.id === item.id ? item : x)));
  }

  private fail(err: unknown): void {
    this.toast.show(`Couldn't save ${this.noun}: ${apiErrorMessage(err)}`, 'error', undefined, 6000);
  }
}
