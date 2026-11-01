import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { Flag, LabReport, ReportParameter } from '../models/report.model';
import { seedReports } from '../../data/mock/account-seed';
import { persistedSignal } from './persisted-signal';

export const flagOf = (p: ReportParameter): Flag => (p.value < p.low ? 'low' : p.value > p.high ? 'high' : 'normal');

@Injectable({ providedIn: 'root' })
export class ReportService {
  readonly reports = persistedSignal<LabReport[]>('reports', seedReports);

  get(id: string): Observable<LabReport | undefined> {
    return of(this.reports().find((r) => r.id === id)).pipe(delay(350));
  }

  outOfRange(report: LabReport): ReportParameter[] {
    return report.sections.flatMap((s) => s.parameters).filter((p) => flagOf(p) !== 'normal');
  }
}
