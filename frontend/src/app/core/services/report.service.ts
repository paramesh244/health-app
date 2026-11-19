import { Signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Flag, LabReport, ReportParameter } from '../models/report.model';

export const flagOf = (p: ReportParameter): Flag => (p.value < p.low ? 'low' : p.value > p.high ? 'high' : 'normal');

/**
 * The signed-in user's lab reports. MockReportService (seeded, localStorage) or HttpReportService (backend,
 * published reports only), chosen by IS_MOCK.
 */
export abstract class ReportService {
  abstract readonly reports: Signal<LabReport[]>;

  /** Loads the signed-in user's reports; called by the app initializer. */
  abstract load(): Promise<void>;

  /** One report; emits `undefined` when it doesn't exist (or isn't the user's). */
  abstract get(id: string): Observable<LabReport | undefined>;

  /** The report's uploaded PDF. Only for reports with a `document`. */
  abstract pdf(report: LabReport): Observable<Blob>;

  outOfRange(report: LabReport): ReportParameter[] {
    return report.sections.flatMap((s) => s.parameters).filter((p) => flagOf(p) !== 'normal');
  }
}
