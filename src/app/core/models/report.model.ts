export type Flag = 'low' | 'normal' | 'high';

export interface ReportParameter {
  name: string;
  value: number;
  unit: string;
  low: number;
  high: number;
  note?: string;
}

export interface ReportSection {
  name: string;
  parameters: ReportParameter[];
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
  doctor: string;
  sections: ReportSection[];
}
