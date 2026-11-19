import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom, map, startWith, switchMap } from 'rxjs';
import { BRAND } from '../../core/config/brand';
import { LabReport, ReportParameter } from '../../core/models/report.model';
import { ReportService, flagOf } from '../../core/services/report.service';
import { ToastService } from '../../core/services/toast.service';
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
  /** False when the lab uploaded only the PDF: the page then shows the PDF instead of the results view. */
  protected readonly hasValues = computed(() => (this.report()?.sections.length ?? 0) > 0);
  /** The embedded PDF for PDF-only reports. */
  protected readonly embed = signal<{ url: SafeResourceUrl | null; error: boolean }>({ url: null, error: false });

  private readonly toast = inject(ToastService);
  private readonly sanitizer = inject(DomSanitizer);
  /** Object URLs of fetched PDFs, by report id (revoked when the page closes). */
  private readonly blobUrls = new Map<string, string>();

  constructor() {
    effect(() => {
      const r = this.report();
      if (r?.document && !r.sections.length) untracked(() => void this.loadEmbed(r));
    });
    inject(DestroyRef).onDestroy(() => this.blobUrls.forEach((url) => URL.revokeObjectURL(url)));
  }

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

  /** Saves the uploaded PDF under its report name. */
  protected async download(r: LabReport): Promise<void> {
    try {
      const a = document.createElement('a');
      a.href = await this.blobUrl(r);
      a.download = r.document?.name ?? `${r.id}.pdf`;
      a.click();
    } catch (err) {
      this.toast.show(`Couldn't download the report: ${(err as Error).message}`, 'error');
    }
  }

  /** Opens the PDF in a new tab (the tab is opened first so pop-up blockers allow it). */
  protected async view(r: LabReport): Promise<void> {
    const tab = window.open('', '_blank');
    try {
      const url = await this.blobUrl(r);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (err) {
      tab?.close();
      this.toast.show(`Couldn't open the report: ${(err as Error).message}`, 'error');
    }
  }

  protected size(bytes: number): string {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private async loadEmbed(r: LabReport): Promise<void> {
    this.embed.set({ url: null, error: false });
    try {
      const url = await this.blobUrl(r);
      if (this.report()?.id === r.id) this.embed.set({ url: this.sanitizer.bypassSecurityTrustResourceUrl(url), error: false });
    } catch {
      this.embed.set({ url: null, error: true });
    }
  }

  private async blobUrl(r: LabReport): Promise<string> {
    let url = this.blobUrls.get(r.id);
    if (!url) {
      const blob = await firstValueFrom(this.reportService.pdf(r));
      url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      this.blobUrls.set(r.id, url);
    }
    return url;
  }

  protected shareUrl(r: LabReport): string {
    return `https://wa.me/?text=${encodeURIComponent(`My ${r.title} report from ${this.brand.name} (${r.id}) is ready.`)}`;
  }
}
