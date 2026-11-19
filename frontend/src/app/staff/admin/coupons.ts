import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { StaffApi } from '../data/staff-api';
import { AdminCoupon } from '../data/staff.models';
import { loadable } from '../ui/load';

/** ISO instant ↔ <input type="datetime-local"> value (local time). */
const toLocal = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

@Component({
  selector: 'st-coupons',
  imports: [FormsModule, DatePipe, InrPipe, Icon, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="st-head">
      <div><h1>Coupons</h1><p>Codes customers can apply at checkout. Retire a coupon by deactivating it or ending its validity.</p></div>
      <div class="st-actions"><button type="button" class="btn btn--sm" (click)="edit(null)"><app-icon name="plus" [size]="16" /> New coupon</button></div>
    </div>
    @if (list.error()) { <p class="st-error">{{ list.error() }}</p> }
    <div class="st-table-wrap">
      <table class="st-table">
        <thead><tr><th>Code</th><th>Discount</th><th class="num">Min order</th><th>Valid</th><th class="num">Used</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (c of list.data() ?? []; track c.code) {
            <tr [class.st-off]="!c.active">
              <td><b class="st-mono">{{ c.code }}</b><span class="st-sub">{{ c.title }}</span></td>
              <td>@if (c.type === 'percent') { {{ c.value }}% off@if (c.maxDiscount) { <span class="st-sub">up to {{ c.maxDiscount | inr }}</span> } } @else { {{ c.value | inr }} off }</td>
              <td class="num">{{ c.minOrder ? (c.minOrder | inr) : '—' }}</td>
              <td class="nowrap">{{ c.validFrom ? (c.validFrom | date: 'd MMM y') : 'Any time' }} – {{ c.validTo ? (c.validTo | date: 'd MMM y') : 'no end' }}</td>
              <td class="num">{{ c.timesUsed ?? 0 }}</td>
              <td><span class="st-pill" [class.on]="c.active" [class.off]="!c.active">{{ c.active ? 'Active' : 'Inactive' }}</span></td>
              <td><div class="st-row-actions"><button type="button" class="btn btn--ghost btn--sm" (click)="edit(c)">Edit</button></div></td>
            </tr>
          } @empty { <tr><td colspan="7"><p class="st-empty">{{ list.loading() ? 'Loading…' : 'No coupons yet.' }}</p></td></tr> }
        </tbody>
      </table>
    </div>

    <app-modal [(open)]="open" [heading]="creating ? 'New coupon' : 'Edit ' + form.code" eyebrow="Coupon">
      <form (ngSubmit)="save()">
        <div class="st-form">
          <div><label class="st-label" for="cp-code">Code</label>
            <input id="cp-code" class="input st-mono" name="code" [(ngModel)]="form.code" [disabled]="!creating" required maxlength="30" (ngModelChange)="form.code = $event.toUpperCase()" /></div>
          <div><label class="st-label" for="cp-title">Title</label><input id="cp-title" class="input" name="title" [(ngModel)]="form.title" required maxlength="100" /></div>
          <div class="span"><label class="st-label" for="cp-desc">Description</label><input id="cp-desc" class="input" name="description" [(ngModel)]="form.description" required maxlength="300" /></div>
          <div><label class="st-label" for="cp-type">Type</label>
            <select id="cp-type" class="select" name="type" [(ngModel)]="form.type"><option value="percent">Percent off</option><option value="flat">Flat amount off</option></select></div>
          <div><label class="st-label" for="cp-value">{{ form.type === 'percent' ? 'Percent' : 'Amount (₹)' }}</label><input id="cp-value" class="input" type="number" min="1" name="value" [(ngModel)]="form.value" required /></div>
          @if (form.type === 'percent') {
            <div><label class="st-label" for="cp-max">Max discount (₹)</label><input id="cp-max" class="input" type="number" min="1" name="maxDiscount" [(ngModel)]="form.maxDiscount" placeholder="No cap" /></div>
          }
          <div><label class="st-label" for="cp-min">Min order (₹)</label><input id="cp-min" class="input" type="number" min="0" name="minOrder" [(ngModel)]="form.minOrder" required /></div>
          <div><label class="st-label" for="cp-from">Valid from</label><input id="cp-from" class="input" type="datetime-local" name="from" [(ngModel)]="from" /></div>
          <div><label class="st-label" for="cp-to">Valid until</label><input id="cp-to" class="input" type="datetime-local" name="to" [(ngModel)]="to" /></div>
          <div><label class="st-label" for="cp-sort">Sort order</label><input id="cp-sort" class="input" type="number" name="sortOrder" [(ngModel)]="form.sortOrder" /></div>
          <label class="st-check span"><input type="checkbox" name="active" [(ngModel)]="form.active" /> Active (shown at checkout)</label>
        </div>
        <div class="st-foot">
          <button type="button" class="btn btn--ghost" (click)="open.set(false)">Cancel</button>
          <button type="submit" class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save coupon' }}</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class AdminCoupons {
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  protected readonly list = loadable(() => this.api.coupons());
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected creating = true;
  protected form: AdminCoupon = this.blank();
  protected from = '';
  protected to = '';

  constructor() {
    this.list.load();
  }

  protected edit(c: AdminCoupon | null): void {
    this.creating = !c;
    this.form = c ? { ...c } : this.blank();
    this.from = toLocal(this.form.validFrom);
    this.to = toLocal(this.form.validTo);
    this.open.set(true);
  }

  protected save(): void {
    const body: AdminCoupon = {
      ...this.form,
      maxDiscount: this.form.type === 'percent' && this.form.maxDiscount ? this.form.maxDiscount : null,
      validFrom: fromLocal(this.from),
      validTo: fromLocal(this.to),
    };
    delete body.timesUsed;
    this.busy.set(true);
    this.api.saveCoupon(body, this.creating).subscribe({
      next: (c) => {
        this.busy.set(false);
        this.open.set(false);
        this.toast.show(`Coupon ${c.code} saved`);
        this.list.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }

  private blank(): AdminCoupon {
    return { code: '', title: '', description: '', type: 'percent', value: 10, maxDiscount: null, minOrder: 0, sortOrder: 10, active: true };
  }
}
