import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BookingService } from '../../core/services/booking.service';
import { FamilyService } from '../../core/services/family.service';
import { ReportService } from '../../core/services/report.service';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';

@Component({
  selector: 'app-reports',
  imports: [RouterLink, DatePipe, Icon, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>Reports</h2>
    <div class="tabs">
      <button type="button" class="chip" [attr.aria-pressed]="!patient()" (click)="patient.set(null)">Everyone</button>
      @for (m of family.members(); track m.id) {
        <button type="button" class="chip" [attr.aria-pressed]="patient() === m.id" (click)="patient.set(m.id)">{{ m.name.split(' ')[0] }}</button>
      }
    </div>

    @if (pending().length) {
      <div class="pending">
        @for (b of pending(); track b.id) {
          <a class="pend" [routerLink]="['/account/bookings', b.id]">
            <span class="spinner"><app-icon name="microscope" [size]="20" /></span>
            <div><b>{{ b.lines[0].name }}@if (b.lines.length > 1) { +{{ b.lines.length - 1 }} }</b><small>{{ b.status === 'processing' ? 'Being processed at our lab — usually ready in a few hours' : 'Report will appear here after collection' }}</small></div>
            <app-icon name="chevron-right" [size]="18" />
          </a>
        }
      </div>
    }

    <div class="grid">
      @for (r of list(); track r.id) {
        <a class="rep" [routerLink]="[r.id]">
          <div class="rep-top">
            <span class="ic"><app-icon name="report" [size]="22" /></span>
            @if (!r.sections.length) {
              <span class="badge badge--neutral">PDF report</span>
            } @else if (flagged(r.id); as n) {
              <span class="badge badge--danger">{{ n }} out of range</span>
            } @else {
              <span class="badge badge--success">All normal</span>
            }
          </div>
          <b class="t">{{ r.title }}</b>
          <p class="who">{{ r.patientName }} · {{ r.patientAge }}y · {{ r.patientGender }}</p>
          <p class="when"><app-icon name="calendar" [size]="14" /> Reported {{ r.reportedAt | date: 'd MMM y' }}</p>
          <span class="view">View report <app-icon name="arrow-right" [size]="16" /></span>
        </a>
      } @empty {
        <app-empty-state class="span" icon="report" heading="No reports yet" text="Reports appear here as soon as they're verified by our pathologists.">
          <a routerLink="/packages" class="btn">Book a checkup</a>
        </app-empty-state>
      }
    </div>
  `,
  styles: `
    h2 { font-size: var(--fs-xl); margin-bottom: 16px; }
    .tabs { display: flex; gap: 8px; margin-bottom: 20px; overflow-x: auto; }
    .pending { display: grid; gap: 10px; margin-bottom: 20px; }
    .pend { display: flex; align-items: center; gap: 14px; padding: 14px 18px; border-radius: var(--r-md); background: var(--gold-100); color: var(--highlight-ink); }
    .pend div { flex: 1; display: flex; flex-direction: column; }
    .pend small { font-size: var(--fs-xs); }
    .spinner { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--white); color: var(--gold); }
    .grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 14px; }
    .rep { display: flex; flex-direction: column; gap: 6px; padding: 22px; border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--line); transition: all var(--t) var(--ease); }
    .rep:hover { box-shadow: var(--sh-2); transform: translateY(-2px); border-color: var(--teal-200); }
    .rep-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .ic { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; background: var(--teal-50); color: var(--teal-600); }
    .t { font-family: var(--font-display); font-weight: 500; font-size: 1.2rem; color: var(--ink); }
    .who { font-size: var(--fs-sm); color: var(--text-2); }
    .when { display: flex; align-items: center; gap: 6px; font-size: var(--fs-xs); color: var(--muted); }
    .view { display: inline-flex; align-items: center; gap: 6px; margin-top: 12px; font-weight: 700; font-size: var(--fs-sm); color: var(--teal-600); }
    .span { grid-column: 1 / -1; }
  `,
})
export class Reports {
  private readonly reports = inject(ReportService);
  private readonly bookings = inject(BookingService);
  protected readonly family = inject(FamilyService);
  protected readonly patient = signal<string | null>(null);

  protected readonly list = computed(() =>
    this.reports.reports().filter((r) => !this.patient() || r.patientId === this.patient()),
  );
  protected readonly pending = computed(() =>
    this.bookings
      .active()
      .filter((b) => ['collected', 'processing'].includes(b.status))
      .filter((b) => !this.patient() || b.patients.some((p) => p.id === this.patient())),
  );
  private readonly flags = computed(() => new Map(this.reports.reports().map((r) => [r.id, this.reports.outOfRange(r).length])));

  protected flagged(id: string): number {
    return this.flags().get(id) ?? 0;
  }
}
