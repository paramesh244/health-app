import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe, UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { STATUS_FLOW } from '../../core/services/booking.service';
import { apiErrorMessage } from '../../core/services/http/api';
import { LocationService } from '../../core/services/location.service';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { Modal } from '../../shared/components/modal';
import { InrPipe, RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { ReportUploadForm, StaffApi } from '../data/staff-api';
import { AdminEmedic, StaffBookingView } from '../data/staff.models';
import { ReportUpload } from '../ui/report-upload';
import { StatusBadge } from '../ui/status-badge';
import { loadable } from '../ui/load';
import { fileSize, openBlob } from '../ui/staff-format';

/** The next step staff can record, by current status. */
const NEXT_STEP: Record<string, string> = {
  assigned: 'Mark on the way',
  'en-route': 'Mark sample collected',
  collected: 'Mark received at lab',
};
const UPLOADABLE = ['collected', 'processing', 'report-ready'];

@Component({
  selector: 'st-booking-detail',
  imports: [FormsModule, RouterLink, DatePipe, UpperCasePipe, InrPipe, Time12Pipe, RelativeDayPipe, Icon, Modal, StatusBadge, ReportUpload],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/bookings" class="st-back"><app-icon name="arrow-left" [size]="16" /> All bookings</a>
    @if (view.error()) { <p class="st-error">{{ view.error() }}</p> }
    @if (view.data(); as v) {
      <div class="st-head">
        <div>
          <h1 class="st-mono">{{ v.booking.id }} <st-status [status]="v.booking.status" /></h1>
          <p>Booked {{ v.booking.createdAt | date: 'd MMM y, h:mm a' }} · {{ v.booking.mode === 'home' ? 'Home collection' : 'Lab visit' }}</p>
        </div>
        <div class="st-actions">
          @if (canAssign()) {
            @if (v.booking.mode === 'home') {
              <button type="button" class="btn btn--sm" (click)="openAssign()"><app-icon name="scooter" [size]="16" /> {{ v.booking.emedic ? 'Reassign eMedic' : 'Assign eMedic' }}</button>
            } @else if (v.booking.status === 'booked') {
              <button type="button" class="btn btn--sm" [disabled]="busy()" (click)="run(api.assign(v.booking.id, null), 'Centre notified')">Notify centre</button>
            }
          }
          @if (nextStep(); as label) {
            <button type="button" class="btn btn--sm btn--teal" [disabled]="busy()" (click)="run(api.advance(v.booking.id), label + ' ✓')">{{ label }}</button>
          }
          @if (!v.booking.payment.paid && v.booking.status !== 'cancelled') {
            <button type="button" class="btn btn--soft btn--sm" [disabled]="busy()" (click)="run(api.markPaid(v.booking.id), 'Marked as paid')"><app-icon name="cash" [size]="16" /> Mark paid</button>
          }
          @if (canCancel()) {
            <button type="button" class="btn btn--ghost btn--sm danger" (click)="cancelOpen.set(true)">Cancel booking</button>
          }
        </div>
      </div>

      <div class="st-cols">
        <div class="st-stack">
          <section class="st-panel">
            <h2>Visit</h2>
            <dl class="st-dl">
              <div><dt>Slot</dt><dd>{{ v.booking.slot.date | relDay: true }}, {{ v.booking.slot.start | time12 }} – {{ v.booking.slot.end | time12 }}</dd></div>
              @if (v.booking.address; as a) {
                <div class="wide"><dt>Address</dt><dd>{{ a.line1 }}{{ a.line2 ? ', ' + a.line2 : '' }}, {{ a.city }} {{ a.pincode }}@if (a.landmark) {<span class="st-sub">Landmark: {{ a.landmark }}</span>}</dd></div>
              }
              @if (v.booking.centre; as c) {
                <div class="wide"><dt>Centre</dt><dd>{{ c.name }}<span class="st-sub">{{ c.address }}</span></dd></div>
              }
              <div><dt>eMedic</dt><dd>
                @if (v.booking.emedic; as e) { {{ e.name }}<span class="st-sub">{{ e.phone }}</span> }
                @else { {{ v.booking.mode === 'lab' && v.booking.status !== 'booked' ? 'Centre' : 'Not assigned' }} }
              </dd></div>
              @if (v.booking.cancelReason) { <div class="wide"><dt>Cancelled because</dt><dd>{{ v.booking.cancelReason }}</dd></div> }
            </dl>
          </section>

          <section class="st-panel">
            <h2>People & tests</h2>
            @for (p of v.booking.patients; track p.id) {
              <div class="person">
                <div><b>{{ p.name }}</b><span class="st-sub">{{ p.relation }} · {{ p.gender }} · {{ p.age }}y</span></div>
                <ul>@for (l of linesFor(p.id); track l.itemId) { <li>{{ l.name }}@if (l.fastingHours) { <span class="st-pill">{{ l.fastingHours }}h fasting</span> }</li> }</ul>
              </div>
            }
          </section>

          <section class="st-panel">
            <h2>Reports <small>{{ v.reports.length }} of {{ v.booking.patients.length }}</small></h2>
            @for (r of v.reports; track r.id) {
              <div class="report">
                <span class="ic"><app-icon name="report" [size]="20" /></span>
                <div class="grow"><b>{{ r.patientName }}</b> <span class="st-mono st-sub inline">{{ r.id }}</span>
                  <span class="st-sub">{{ r.fileName }} · {{ size(r.fileSize) }} · {{ r.uploadedAt | date: 'd MMM, h:mm a' }}{{ r.resultCount ? ' · ' + r.resultCount + ' values' : '' }}</span></div>
                <button type="button" class="btn btn--soft btn--sm" (click)="viewPdf(r.id)">View PDF</button>
              </div>
            } @empty { <p class="st-empty">No reports yet.</p> }
            @if (uploadable()) {
              <div class="upload"><h3>Upload a report</h3><st-report-upload [view]="v" [advanced]="true" [send]="send" (uploaded)="view.load()" /></div>
            } @else if (v.booking.status !== 'cancelled') {
              <p class="st-note">Reports can be uploaded once the sample is collected.</p>
            }
          </section>
        </div>

        <div class="st-stack">
          <section class="st-panel">
            <h2>Customer</h2>
            <p class="cust"><b>{{ v.customer.name || 'No name yet' }}</b>
              <a [href]="'tel:+91' + v.customer.phone" class="link">+91 {{ v.customer.phone }}</a>
              @if (v.customer.email) { <span class="st-sub">{{ v.customer.email }}</span> }</p>
            <a [routerLink]="['/admin/customers', v.customer.id]" class="btn btn--ghost btn--sm">Customer details</a>
          </section>

          <section class="st-panel">
            <h2>Bill <small>{{ v.booking.payment.method | uppercase }} · {{ v.booking.payment.paid ? 'paid' : 'unpaid' }}</small></h2>
            <dl class="bill">
              <div><dt>MRP</dt><dd>{{ v.booking.bill.mrp | inr }}</dd></div>
              <div><dt>Discount</dt><dd>− {{ v.booking.bill.discount | inr }}</dd></div>
              @if (v.booking.bill.coupon) { <div><dt>Coupon {{ v.booking.bill.couponCode }}</dt><dd>− {{ v.booking.bill.coupon | inr }}</dd></div> }
              <div><dt>Collection fee</dt><dd>{{ v.booking.bill.collectionFee ? (v.booking.bill.collectionFee | inr) : 'Free' }}</dd></div>
              <div class="total"><dt>Total</dt><dd>{{ v.booking.bill.total | inr }}</dd></div>
            </dl>
          </section>

          <section class="st-panel">
            <h2>Timeline</h2>
            <ol class="st-timeline">
              @for (t of v.booking.timeline; track $index) {
                <li><div><b>{{ stepLabel(t.status) }}</b><small>{{ t.at | date: 'EEE d MMM, h:mm a' }}</small>@if (t.note) { <p>{{ t.note }}</p> }</div></li>
              }
            </ol>
          </section>
        </div>
      </div>

      <app-modal [(open)]="assignOpen" heading="Assign an eMedic" [eyebrow]="v.booking.id">
        @if (candidates().length) {
          <div class="pick">
            @for (e of candidates(); track e.id) {
              <label class="option" [class.is-selected]="chosen() === e.id">
                <input type="radio" name="emedic" [value]="e.id" [ngModel]="chosen()" (ngModelChange)="chosen.set($event)" class="visually-hidden" />
                <span class="grow"><b>{{ e.name }}</b><span class="st-sub">{{ e.city ?? 'All cities' }} · ★ {{ e.rating }} · {{ e.collections }} collections</span></span>
                <span class="st-pill">{{ e.bookingsToday }} today</span>
              </label>
            }
          </div>
        } @else { <p class="st-empty">No active eMedics serve this city. Add one under eMedics.</p> }
        <div class="st-foot">
          <button type="button" class="btn btn--ghost" (click)="assignOpen.set(false)">Close</button>
          <button type="button" class="btn" [disabled]="!chosen() || busy()" (click)="assign()">Assign</button>
        </div>
      </app-modal>

      <app-modal [(open)]="cancelOpen" heading="Cancel this booking?" [eyebrow]="v.booking.id">
        <p class="small muted">The place in the slot is freed and the customer sees the reason{{ v.booking.payment.paid ? ' and a refund note' : '' }}.</p>
        <label class="st-label" for="cx-reason" style="margin-top: 14px">Reason (shown to the customer)</label>
        <textarea id="cx-reason" class="textarea" rows="3" maxlength="200" [ngModel]="reason()" (ngModelChange)="reason.set($event)"></textarea>
        <div class="st-foot">
          <button type="button" class="btn btn--ghost" (click)="cancelOpen.set(false)">Keep booking</button>
          <button type="button" class="btn btn--danger" [disabled]="!reason().trim() || busy()" (click)="cancel()">Cancel booking</button>
        </div>
      </app-modal>
    } @else if (view.loading()) {
      <div class="skeleton st-skel"></div>
    }
  `,
  styles: `
    h1 { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    h1 st-status { font-family: var(--font-sans); font-size: var(--fs-sm); }
    .danger { color: var(--danger); }
    .wide { grid-column: 1 / -1; }
    .person { display: grid; grid-template-columns: minmax(140px, 200px) 1fr; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line); font-size: var(--fs-sm); }
    .person:first-of-type { border-top: 0; padding-top: 0; }
    .person ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; }
    .report { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--line); font-size: var(--fs-sm); }
    .report:first-of-type { border-top: 0; }
    .report .ic { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; background: var(--brand-50); color: var(--brand-600); flex: none; }
    .grow { flex: 1; min-width: 0; }
    .inline { display: inline; margin-left: 6px; }
    .upload { margin-top: 18px; padding-top: 16px; border-top: 1px dashed var(--line-2); }
    .upload h3 { font-family: var(--font-sans); font-size: var(--fs-sm); font-weight: 700; margin-bottom: 12px; }
    .cust { display: flex; flex-direction: column; gap: 4px; margin-bottom: 14px; font-size: var(--fs-sm); }
    .bill { margin: 0; display: grid; gap: 8px; font-size: var(--fs-sm); }
    .bill div { display: flex; justify-content: space-between; }
    .bill dt { color: var(--text-2); }
    .bill dd { margin: 0; font-variant-numeric: tabular-nums; }
    .bill .total { padding-top: 10px; border-top: 1px solid var(--line); font-weight: 700; font-size: var(--fs-md); }
    .pick { display: grid; gap: 8px; max-height: 50vh; overflow-y: auto; }
    .pick .option { display: flex; align-items: center; gap: 12px; cursor: pointer; }
  `,
})
export class AdminBookingDetail {
  protected readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  private readonly location = inject(LocationService);
  readonly code = input.required<string>();

  protected readonly view = loadable(() => this.api.booking(this.code()));
  protected readonly busy = signal(false);
  protected readonly assignOpen = signal(false);
  protected readonly cancelOpen = signal(false);
  protected readonly reason = signal('');
  protected readonly chosen = signal<string | null>(null);
  private readonly emedics = signal<AdminEmedic[]>([]);
  protected readonly size = fileSize;
  protected readonly send = (f: ReportUploadForm) => this.api.uploadReport(this.code(), f);

  private readonly status = computed(() => this.view.data()?.booking.status);
  protected readonly canAssign = computed(() => ['booked', 'assigned'].includes(this.status() ?? ''));
  protected readonly canCancel = computed(() => !['report-ready', 'cancelled'].includes(this.status() ?? 'cancelled'));
  protected readonly nextStep = computed(() => NEXT_STEP[this.status() ?? ''] ?? null);
  protected readonly uploadable = computed(() => UPLOADABLE.includes(this.status() ?? ''));
  protected readonly candidates = computed(() => {
    const city = this.view.data()?.booking.address ? this.cityOf(this.view.data()!) : null;
    return this.emedics().filter((e) => e.active && (!e.city || e.city === city));
  });

  constructor() {
    effect(() => {
      this.code();
      untracked(() => this.view.load());
    });
  }

  protected linesFor(patientId: string) {
    return this.view.data()?.booking.lines.filter((l) => l.patientIds.includes(patientId)) ?? [];
  }

  protected stepLabel(status: string): string {
    if (status === 'cancelled') return 'Cancelled';
    const step = STATUS_FLOW.find((s) => s.status === status);
    return step ? step[this.view.data()?.booking.mode ?? 'home'] : status;
  }

  protected async openAssign(): Promise<void> {
    this.chosen.set(null);
    this.assignOpen.set(true);
    try {
      this.emedics.set(await firstValueFrom(this.api.emedics()));
    } catch (e) {
      this.toast.show(apiErrorMessage(e), 'error');
    }
  }

  protected assign(): void {
    const id = this.chosen();
    if (!id) return;
    this.run(this.api.assign(this.code(), id), 'eMedic assigned', () => this.assignOpen.set(false));
  }

  protected cancel(): void {
    this.run(this.api.cancel(this.code(), this.reason().trim()), 'Booking cancelled', () => this.cancelOpen.set(false));
  }

  protected run(call: Observable<StaffBookingView>, done: string, after?: () => void): void {
    this.busy.set(true);
    call.subscribe({
      next: (v) => {
        this.busy.set(false);
        this.view.data.set(v);
        this.toast.show(done);
        after?.();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }

  protected viewPdf(reportId: string): void {
    openBlob(firstValueFrom(this.api.reportFile(reportId)), (e) => this.toast.show(apiErrorMessage(e), 'error'));
  }

  /** The booking's city slug, from the address's city name (home visits). */
  private cityOf(v: StaffBookingView): string | null {
    const name = v.booking.address?.city;
    if (!name) return null;
    return this.location.cities.find((c) => c.name === name)?.slug ?? name.toLowerCase().replace(/\s+/g, '-');
  }
}
