import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { LabReport } from '../../models/report.model';
import { seedReports } from '../../../data/mock/account-seed';
import { persistedSignal } from '../persisted-signal';
import { ReportService } from '../report.service';

/** Mock reports (IS_MOCK=true): the seeded demo reports, kept in localStorage. */
@Injectable()
export class MockReportService extends ReportService {
  readonly reports = persistedSignal<LabReport[]>('reports', seedReports);

  load(): Promise<void> {
    return Promise.resolve();
  }

  get(id: string): Observable<LabReport | undefined> {
    return of(this.reports().find((r) => r.id === id)).pipe(delay(350));
  }

  /** Demo reports have no uploaded PDF (the page prints itself instead). */
  pdf(): Observable<Blob> {
    return throwError(() => new Error('Demo reports have no PDF.'));
  }
}
