import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map, startWith, switchMap } from 'rxjs';
import { BRAND } from '../../core/config/brand';
import { LabReport, ReportParameter } from '../../core/models/report.model';
import { ReportService, flagOf } from '../../core/services/report.service';
import { EmptyState } from '../../shared/components/empty-state';
import { Icon } from '../../shared/components/icon';
import { Logo } from '../../shared/components/logo';

@Component({
  selector: 'app-report-detail',
  imports: [RouterLink, DatePipe, Icon, EmptyState, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './report-detail.html',
  styleUrl: './report-detail.css',
})
export class ReportDetail {
  private readonly reportService = inject(ReportService);
  protected readonly brand = inject(BRAND);
  readonly id = input.required<string>();

  protected readonly state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) => this.reportService.get(id).pipe(map((report) => ({ loading: false, report })), startWith({ loading: true, report: undefined as LabReport | undefined }))),
    ),
    { initialValue: { loading: true, report: undefined as LabReport | undefined } },
  );
  protected readonly report = computed(() => this.state().report);
  protected readonly flagged = computed(() => (this.report() ? this.reportService.outOfRange(this.report()!) : []));
  protected readonly total = computed(() => this.report()?.sections.reduce((n, s) => n + s.parameters.length, 0) ?? 0);

  protected flag(p: ReportParameter) {
    return flagOf(p);
  }

  /** Marker position on a bar where the reference range spans 25%–75%. */
  protected position(p: ReportParameter): number {
    const span = p.high - p.low || 1;
    const pos = 25 + ((p.value - p.low) / span) * 50;
    return Math.min(97, Math.max(3, pos));
  }

  protected print(): void {
    window.print();
  }

  protected shareUrl(r: LabReport): string {
    return `https://wa.me/?text=${encodeURIComponent(`My ${r.title} report from ${this.brand.name} (${r.id}) is ready.`)}`;
  }
}
