export type Flag = 'low' | 'normal' | 'high';

export interface ReportParameter {
  name: string;
  value: number;
  unit: string;
  low: number;
  high: number;
  note?: string;
  /** Set by the backend (same rule as flagOf); the UI always uses flagOf. */
  flag?: Flag;
}

export interface ReportSection {
  name: string;
  parameters: ReportParameter[];
}

/** The uploaded PDF — the official report. */
export interface ReportDocument {
  name: string;
  size: number;
  uploadedAt?: string;
}

export interface LabReport {
  id: string;
  bookingId: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  title: string;
  collectedAt: string;
  reportedAt: string;
  /** Signing doctor; may be missing when the signature is only on the PDF. */
  doctor?: string;
  /** Result values; empty when the lab uploaded only the PDF. */
  sections: ReportSection[];
  /** The uploaded PDF (API mode). Mock reports have none and are printed instead. */
  document?: ReportDocument;
}
