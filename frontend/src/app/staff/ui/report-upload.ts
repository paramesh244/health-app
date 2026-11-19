import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { apiErrorMessage } from '../../core/services/http/api';
import { ToastService } from '../../core/services/toast.service';
import { Icon } from '../../shared/components/icon';
import { ReportUploadForm, peopleWithReports } from '../data/staff-api';
import { AdminReport, StaffBookingView } from '../data/staff.models';
import { fileSize } from './staff-format';

/**
 * Upload one person's report PDF for a booking. People who already have a report can get a corrected one
 * ("replace"). Admins can also attach result values as JSON; eMedics just send the PDF.
 */
@Component({
  selector: 'st-report-upload',
  imports: [FormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (allDone() && !correcting()) {
      <div class="done"><span>Every report is uploaded.</span>
        <button type="button" class="btn btn--ghost btn--sm" (click)="correcting.set(true)">Upload a corrected report</button></div>
    } @else {
    <form (ngSubmit)="submit()" class="up">
      <div class="st-form">
        <div>
          <label class="st-label" for="ru-person">Report for</label>
          <select id="ru-person" class="select" name="person" [ngModel]="personId()" (ngModelChange)="personId.set($event)" required>
            @for (p of people(); track p.id) {
              <option [value]="p.id">{{ p.name }}{{ p.report ? ' · has report' : '' }}</option>
            }
          </select>
        </div>
        <div>
          <label class="st-label" for="ru-file">PDF (max 10 MB)</label>
          <input #fileInput id="ru-file" class="input file" type="file" accept="application/pdf,.pdf" (change)="pick(fileInput.files)" />
        </div>
        @if (advanced()) {
          <div>
            <label class="st-label" for="ru-title">Title <span class="muted">(optional)</span></label>
            <input id="ru-title" class="input" name="title" [(ngModel)]="title" placeholder="Defaults to the tests booked" />
          </div>
          <div>
            <label class="st-label" for="ru-doctor">Signing doctor <span class="muted">(optional)</span></label>
            <input id="ru-doctor" class="input" name="doctor" [(ngModel)]="doctor" placeholder="Dr. … , MD (Pathology)" />
          </div>
          <div class="span">
            <label class="st-label" for="ru-results">Result values <span class="muted">(optional JSON — powers the in-app results view)</span></label>
            <textarea id="ru-results" class="textarea mono" name="results" rows="3" [(ngModel)]="results"
              placeholder='[{"name":"Lipid Profile","parameters":[{"name":"HDL","value":38,"unit":"mg/dL","low":40,"high":60}]}]'></textarea>
          </div>
        }
      </div>
      @if (selected()?.report; as r) {
        <p class="st-note warn"><app-icon name="alert" [size]="16" /> {{ selected()!.name }} already has report {{ r.id }}. Uploading replaces its PDF (a correction).</p>
      }
      @if (file(); as f) { <p class="st-hint">{{ f.name }} · {{ size(f.size) }}</p> }
      <div class="st-foot">
        <button type="submit" class="btn" [disabled]="busy() || !file() || !personId()">
          <app-icon name="download" [size]="16" /> {{ busy() ? 'Uploading…' : selected()?.report ? 'Replace report' : 'Upload report' }}
        </button>
      </div>
    </form>
    }
  `,
  styles: `
    .file { padding-top: 9px; }
    .done { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; font-size: var(--fs-sm); color: var(--success); font-weight: 600; margin-top: 8px; }
    .warn { display: flex; gap: 8px; align-items: center; margin-top: 12px; background: var(--warn-100); color: var(--warn-ink); }
    .mono { font-family: ui-monospace, Menlo, monospace; font-size: 12px; }
  `,
})
export class ReportUpload {
  readonly view = input.required<StaffBookingView>();
  readonly advanced = input(false);
  readonly send = input.required<(form: ReportUploadForm) => Observable<AdminReport>>();
  readonly uploaded = output<AdminReport>();

  private readonly toast = inject(ToastService);
  protected readonly people = computed(() => peopleWithReports(this.view()));
  protected readonly allDone = computed(() => this.people().length > 0 && this.people().every((p) => !!p.report));
  protected readonly correcting = signal(false);
  protected readonly file = signal<File | null>(null);
  protected readonly busy = signal(false);
  protected readonly personId = signal('');
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  protected title = '';
  protected doctor = '';
  protected results = '';
  protected readonly size = fileSize;

  constructor() {
    // default to the first person still waiting for a report
    effect(() => {
      const people = this.people();
      if (!people.some((p) => p.id === untracked(this.personId))) this.personId.set((people.find((p) => !p.report) ?? people[0])?.id ?? '');
    });
  }

  protected readonly selected = computed(() => this.people().find((p) => p.id === this.personId()));

  protected pick(files: FileList | null): void {
    const f = files?.[0] ?? null;
    if (f && f.size > 10 * 1024 * 1024) {
      this.toast.show('That file is over 10 MB.', 'error');
      return;
    }
    this.file.set(f);
  }

  protected submit(): void {
    const f = this.file();
    if (!f || !this.personId()) return;
    this.busy.set(true);
    this.send()({ patientId: this.personId(), file: f, title: this.title.trim(), doctor: this.doctor.trim(), results: this.results.trim(),
      replace: !!this.selected()?.report }).subscribe({
      next: (r) => {
        this.busy.set(false);
        this.file.set(null);
        const el = this.fileInput()?.nativeElement;
        if (el) el.value = '';
        this.title = this.doctor = this.results = '';
        this.toast.show(`Report ${r.id} uploaded for ${r.patientName}`);
        this.correcting.set(false);
        this.uploaded.emit(r);
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.show(apiErrorMessage(e), 'error', undefined, 6000);
      },
    });
  }
}
