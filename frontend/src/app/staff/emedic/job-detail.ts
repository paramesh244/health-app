import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { InrPipe, RelativeDayPipe, Time12Pipe } from '../../shared/pipes/format.pipes';
import { ReportUploadForm, StaffApi } from '../data/staff-api';
import { ReportUpload } from '../ui/report-upload';
import { loadable } from '../ui/load';
import { fileSize } from '../ui/staff-format';

const STEPS = [
  { status: 'assigned', label: 'Assigned' },
  { status: 'en-route', label: 'On the way' },
  { status: 'collected', label: 'Collected' },
];
const ACTION: Record<string, { label: string; confirm?: string }> = {
  assigned: { label: "I'm on my way" },
  'en-route': { label: 'Sample collected', confirm: 'Mark the sample as collected for everyone in this booking?' },
};

/** One job: where to go, who to test, what to collect, then the next step and report upload. */
@Component({
  selector: 'st-job',
  imports: [RouterLink, DatePipe, InrPipe, RelativeDayPipe, Time12Pipe, Icon, ReportUpload],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/emedic" class="st-back"><app-icon name="arrow-left" [size]="16" /> My jobs</a>
    @if (view.error()) { <p class="st-error">{{ view.error() }}</p> }
    @if (view.data(); as v) {
      <section class="hero">
        <div class="top"><span class="st-mono">{{ v.booking.id }}</span><span>{{ v.booking.slot.date | relDay: true }}</span></div>
        <h1>{{ v.booking.slot.start | time12 }} – {{ v.booking.slot.end | time12 }}</h1>
        @if (v.booking.status === 'cancelled') {
          <p class="cancelled">Cancelled — {{ v.booking.cancelReason }}</p>
        } @else {
          <ol class="steps">
            @for (s of steps; track s.status; let i = $index) {
              <li [class.done]="i <= reached()" [class.now]="i === reached()"><i>{{ i < reached() || reached() >= 2 ? '✓' : i + 1 }}</i>{{ s.label }}</li>
            }
          </ol>
        }
      </section>

      @if (!v.booking.payment.paid && v.booking.status !== 'cancelled') {
        <p class="collect"><app-icon name="cash" [size]="20" /> Collect <b>{{ v.booking.bill.total | inr }}</b> in cash</p>
      }

      <section class="st-panel">
        <div class="cust">
          <div><b>{{ v.customer.name || 'Customer' }}</b><small>+91 {{ v.customer.phone }}</small></div>
          <a class="btn btn--soft btn--sm" [href]="'tel:+91' + v.customer.phone"><app-icon name="phone" [size]="16" /> Call</a>
        </div>
        @if (v.booking.address; as a) {
          <div class="addr">
            <p><b>{{ a.label }}</b> · {{ a.line1 }}@if (a.line2) {, {{ a.line2 }}}<br />{{ a.city }} {{ a.pincode }}</p>
            @if (a.landmark) { <p class="st-sub">Landmark: {{ a.landmark }}</p> }
            <a class="btn btn--ghost btn--sm" [href]="mapsUrl()" target="_blank" rel="noopener"><app-icon name="navigation" [size]="16" /> Directions</a>
          </div>
        }
      </section>

      <section class="st-panel">
        <h2>People & tests</h2>
        @for (p of v.booking.patients; track p.id) {
          <div class="person">
            <b>{{ p.name }}</b><span class="st-sub">{{ p.gender }} · {{ p.age }}y · {{ p.relation }}</span>
            <ul>@for (l of linesFor(p.id); track l.itemId) { <li>{{ l.name }}@if (l.fastingHours) { <span class="st-pill">{{ l.fastingHours }}h fasting</span> }</li> }</ul>
          </div>
        }
      </section>

      @if (['collected', 'processing', 'report-ready'].includes(v.booking.status)) {
        <section class="st-panel">
          <h2>Reports <small>{{ v.reports.length }} of {{ v.booking.patients.length }}</small></h2>
          @for (r of v.reports; track r.id) {
            <p class="rep"><app-icon name="check-circle" [size]="18" /> <b>{{ r.patientName }}</b> <span class="st-sub">{{ r.fileName }} · {{ size(r.fileSize) }} · {{ r.uploadedAt | date: 'h:mm a' }}</span></p>
          }
          <st-report-upload [view]="v" [send]="send" (uploaded)="view.load()" />
        </section>
      }

      @if (action(); as a) {
        <div class="cta-bar"><button type="button" class="btn btn--lg btn--block" [disabled]="busy()" (click)="advance(a.confirm)">{{ busy() ? 'Saving…' : a.label }}</button></div>
      }
    } @else if (view.loading()) { <div class="skeleton st-skel"></div> }
  `,
  styles: `
    .hero { background: var(--ink); color: var(--ivory); border-radius: var(--r-xl); padding: 18px 18px 20px; margin-bottom: 14px; }
    .hero .top { display: flex; justify-content: space-between; font-size: var(--fs-xs); opacity: .8; }
    .hero h1 { font-family: var(--font-display); font-weight: 500; font-size: 1.9rem; margin: 6px 0 16px; }
    .cancelled { color: var(--accent); font-weight: 600; }
    .steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .steps li { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; opacity: .55; text-align: center; }
    .steps li.done { opacity: 1; }
    .steps i { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-style: normal; border: 1.5px solid currentColor; font-size: 12px; }
    .steps li.done i { background: var(--accent); color: var(--ink); border-color: var(--accent); }
    .collect { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: var(--r-md); background: var(--accent-100); color: var(--accent-ink); margin-bottom: 14px; }
    .cust { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .cust div { display: flex; flex-direction: column; }
    .cust b { font-size: var(--fs-md); }
    .cust small { color: var(--muted); font-size: var(--fs-xs); }
    .addr { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line); font-size: var(--fs-sm); display: grid; gap: 8px; justify-items: start; }
    .person { padding: 10px 0; border-top: 1px solid var(--line); font-size: var(--fs-sm); }
    .person:first-of-type { border-top: 0; padding-top: 0; }
    .person .st-sub { display: inline; margin-left: 6px; }
    .person ul { margin: 6px 0 0; padding-left: 18px; display: grid; gap: 4px; }
    .rep { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: var(--fs-sm); color: var(--success); margin-bottom: 8px; }
    .rep .st-sub { display: inline; }
    .cta-bar { position: sticky; bottom: 0; padding: 12px 0 calc(12px + env(safe-area-inset-bottom)); background: linear-gradient(transparent, var(--canvas) 30%); margin-top: 8px; }
  `,
})
export class EmedicJobDetail {
  private readonly api = inject(StaffApi);
  private readonly toast = inject(ToastService);
  readonly code = input.required<string>();
  protected readonly view = loadable(() => this.api.myJob(this.code()));
  protected readonly busy = signal(false);
  protected readonly steps = STEPS;
  protected readonly size = fileSize;
  protected readonly send = (f: ReportUploadForm) => this.api.uploadJobReport(this.code(), f);

  private readonly status = computed(() => this.view.data()?.booking.status ?? '');
  protected readonly reached = computed(() => {
    const i = STEPS.findIndex((s) => s.status === this.status());
    return i >= 0 ? i : ['processing', 'report-ready'].includes(this.status()) ? 2 : 0;
  });
  protected readonly action = computed(() => ACTION[this.status()] ?? null);
  protected readonly mapsUrl = computed(() => {
    const a = this.view.data()?.booking.address;
    const q = a ? [a.line1, a.line2, a.landmark, a.city, a.pincode].filter(Boolean).join(', ') : '';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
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

  protected advance(confirmText?: string): void {
    if (confirmText && !confirm(confirmText)) return;
    this.busy.set(true);
    this.api.advanceJob(this.code()).subscribe({
      next: (v) => {
        this.busy.set(false);
        this.view.data.set(v);
        this.toast.show(v.booking.status === 'en-route' ? 'Customer notified: you are on the way' : 'Sample collected ✓');
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }
}
