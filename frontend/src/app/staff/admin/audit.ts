import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StaffApi } from '../data/staff-api';
import { AuditEntry } from '../data/staff.models';
import { Pager } from '../ui/pager';
import { loadable } from '../ui/load';

const ENTITIES = ['booking', 'catalog_item', 'city', 'centre', 'coupon', 'emedic', 'lab_report', 'slot_template', 'slot_blackout', 'staff_account'];

/** SUPER_ADMIN: who changed what. Expand a row to see the fields that changed. */
@Component({
  selector: 'st-audit',
  imports: [FormsModule, DatePipe, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head"><div><h1>Audit log</h1><p>Every change made in the console, newest first.</p></div></div>
    <div class="st-filters">
      <select class="select" [ngModel]="entity()" (ngModelChange)="entity.set($event); search()" aria-label="Record type">
        <option value="">Everything</option>
        @for (e of entities; track e) { <option [value]="e">{{ e.replace('_', ' ') }}</option> }
      </select>
      <input class="input grow" placeholder="Record id (e.g. booking code, item id)" [ngModel]="entityId()" (ngModelChange)="entityId.set($event)" (keyup.enter)="search()" aria-label="Record id" />
      <button type="button" class="btn btn--ghost btn--sm" (click)="search()">Search</button>
    </div>
    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap"><table class="st-table">
      <thead><tr><th>When</th><th>Who</th><th>What</th><th>Record</th><th></th></tr></thead>
      <tbody>
        @for (a of list.data()?.items ?? []; track a.id) {
          <tr>
            <td class="nowrap">{{ a.at | date: 'd MMM y, h:mm:ss a' }}</td>
            <td class="st-mono">{{ a.staffUsername }}</td>
            <td><span class="st-pill">{{ a.action }}</span></td>
            <td>{{ a.entity.replace('_', ' ') }} <span class="st-mono">{{ a.entityId }}</span></td>
            <td><div class="st-row-actions"><button type="button" class="btn btn--ghost btn--sm" (click)="toggle(a.id)">{{ open() === a.id ? 'Hide' : 'Changes' }}</button></div></td>
          </tr>
          @if (open() === a.id) {
            <tr class="diff"><td colspan="5">
              @for (c of changes(a); track c.key) {
                <div class="chg"><span class="k st-mono">{{ c.key }}</span><span class="b">{{ c.before }}</span><span class="arrow">→</span><span class="a">{{ c.after }}</span></div>
              } @empty { <p class="st-sub">No field values recorded for this action.</p> }
            </td></tr>
          }
        } @empty { <tr><td colspan="5"><p class="st-empty">{{ list.loading() ? 'Loading…' : 'Nothing recorded yet.' }}</p></td></tr> }
      </tbody>
    </table></div>
    @if (list.data(); as p) { <st-pager [page]="p.page" [size]="p.size" [total]="p.total" [totalPages]="p.totalPages" (go)="page.set($event); list.load()" /> }
  `,
  styles: `
    .diff td { background: var(--canvas-2); }
    .chg { display: grid; grid-template-columns: minmax(120px, 200px) 1fr 20px 1fr; gap: 10px; padding: 4px 0; font-size: var(--fs-xs); align-items: start; }
    .chg .b { color: var(--danger); text-decoration: line-through; overflow-wrap: anywhere; }
    .chg .a { color: var(--success); overflow-wrap: anywhere; }
    .chg .arrow { color: var(--muted); }
  `,
})
export class AdminAudit {
  private readonly api = inject(StaffApi);
  protected readonly entities = ENTITIES;
  protected readonly entity = signal('');
  protected readonly entityId = signal('');
  protected readonly page = signal(0);
  protected readonly open = signal<string | null>(null);
  protected readonly list = loadable(() => this.api.audit({ entity: this.entity(), entityId: this.entityId().trim(), page: this.page() }));

  constructor() {
    this.list.load();
  }

  protected search(): void {
    this.page.set(0);
    this.list.load();
  }

  protected toggle(id: string): void {
    this.open.set(this.open() === id ? null : id);
  }

  /** Fields whose values differ (flattened one level, e.g. item.price). */
  protected changes(a: AuditEntry): { key: string; before: string; after: string }[] {
    const before = flatten(a.before ?? {}), after = flatten(a.after ?? {});
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
    return keys.filter((k) => before[k] !== after[k]).map((k) => ({ key: k, before: before[k] ?? '—', after: after[k] ?? '—' }));
  }
}

function flatten(o: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(out, flatten(v as Record<string, unknown>, key));
    else out[key] = v === null || v === undefined ? '—' : Array.isArray(v) ? JSON.stringify(v) : String(v);
  }
  return out;
}
