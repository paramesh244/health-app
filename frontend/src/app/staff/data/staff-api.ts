import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Booking } from '../../core/models/booking.model';
import { API_URL } from '../../core/services/http/api';
import { staffContext } from './staff-session';
import {
  AdminCatalogItem, AdminCentre, AdminCity, AdminCoupon, AdminEmedic, AdminReport, AuditEntry, Blackout, BookingQuery, BookingRow,
  CatalogItemForm, CustomerDetail, CustomerRow, EmedicForm, Page, SlotTemplate, SlotUsage, StaffAccount, StaffBookingView, Stats,
} from './staff.models';

/** Builds query params, skipping empty values. */
function params(query: object): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(query)) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  return p;
}

/** A report upload: the PDF plus optional fields (results = JSON list of sections). */
export interface ReportUploadForm {
  patientId: string;
  file: File;
  title?: string;
  doctor?: string;
  results?: string;
  replace?: boolean;
}

function uploadBody(f: ReportUploadForm): FormData {
  const body = new FormData();
  body.set('patientId', f.patientId);
  body.set('file', f.file, f.file.name);
  if (f.title) body.set('title', f.title);
  if (f.doctor) body.set('doctor', f.doctor);
  if (f.results) body.set('results', f.results);
  if (f.replace) body.set('replace', 'true');
  return body;
}

/** Every staff endpoint (admin and eMedic). Calls carry the staff token via staffInterceptor. */
@Injectable({ providedIn: 'root' })
export class StaffApi {
  private readonly http = inject(HttpClient);
  private readonly ctx = { context: staffContext() };

  private get<T>(path: string, query: object = {}): Observable<T> {
    return this.http.get<T>(`${API_URL}${path}`, { ...this.ctx, params: params(query) });
  }
  private post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<T>(`${API_URL}${path}`, body, this.ctx);
  }
  private put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${API_URL}${path}`, body, this.ctx);
  }
  private delete(path: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}${path}`, this.ctx);
  }
  private file(path: string): Observable<Blob> {
    return this.http.get(`${API_URL}${path}`, { ...this.ctx, responseType: 'blob' });
  }

  // dashboard, bookings
  stats = (days = 7) => this.get<Stats>('/admin/stats', { days });
  bookings = (q: BookingQuery) => this.get<Page<BookingRow>>('/admin/bookings', q);
  booking = (code: string) => this.get<StaffBookingView>(`/admin/bookings/${code}`);
  assign = (code: string, emedicId: string | null) => this.post<StaffBookingView>(`/admin/bookings/${code}/assign`, { emedicId });
  advance = (code: string) => this.post<StaffBookingView>(`/admin/bookings/${code}/advance`);
  cancel = (code: string, reason: string) => this.post<StaffBookingView>(`/admin/bookings/${code}/cancel`, { reason });
  markPaid = (code: string) => this.post<StaffBookingView>(`/admin/bookings/${code}/paid`);
  uploadReport = (code: string, f: ReportUploadForm) => this.post<AdminReport>(`/admin/bookings/${code}/reports`, uploadBody(f));
  reportFile = (reportId: string) => this.file(`/admin/reports/${reportId}/file`);

  // eMedics
  emedics = () => this.get<AdminEmedic[]>('/admin/emedics');
  createEmedic = (f: EmedicForm) => this.post<AdminEmedic>('/admin/emedics', f);
  updateEmedic = (id: string, f: EmedicForm) => this.put<AdminEmedic>(`/admin/emedics/${id}`, f);
  createEmedicLogin = (id: string, username: string, password: string) =>
    this.post<StaffAccount>(`/admin/emedics/${id}/login`, { username, password });
  resetEmedicPassword = (id: string, password: string) => this.post<StaffAccount>(`/admin/emedics/${id}/password`, { password });
  emedicBookings = (id: string, date?: string) => this.get<StaffBookingView[]>(`/admin/emedics/${id}/bookings`, { date });

  // customers
  customers = (q: string, page: number) => this.get<Page<CustomerRow>>('/admin/customers', { q, page });
  customer = (id: string) => this.get<CustomerDetail>(`/admin/customers/${id}`);

  // coupons, slots
  coupons = () => this.get<AdminCoupon[]>('/admin/coupons');
  saveCoupon = (c: AdminCoupon, create: boolean) =>
    create ? this.post<AdminCoupon>('/admin/coupons', c) : this.put<AdminCoupon>(`/admin/coupons/${c.code}`, c);
  slotTemplates = () => this.get<SlotTemplate[]>('/admin/slots/templates');
  saveSlotTemplate = (t: SlotTemplate, create: boolean) =>
    create ? this.post<SlotTemplate>('/admin/slots/templates', t) : this.put<SlotTemplate>(`/admin/slots/templates/${t.id}`, t);
  blackouts = () => this.get<Blackout[]>('/admin/slots/blackouts');
  addBlackout = (b: Omit<Blackout, 'id'>) => this.post<Blackout>('/admin/slots/blackouts', b);
  removeBlackout = (id: string) => this.delete(`/admin/slots/blackouts/${id}`);
  slotUsage = (date: string) => this.get<SlotUsage[]>('/admin/slots/usage', { date });

  // super admin: catalog, locations, admins, audit
  catalog = (q: { kind?: string; active?: boolean | null; q?: string; page?: number; size?: number }) =>
    this.get<Page<AdminCatalogItem>>('/admin/catalog/items', q);
  catalogItem = (id: string) => this.get<AdminCatalogItem>(`/admin/catalog/items/${id}`);
  createCatalogItem = (f: CatalogItemForm) => this.post<AdminCatalogItem>('/admin/catalog/items', f);
  updateCatalogItem = (id: string, f: CatalogItemForm) => this.put<AdminCatalogItem>(`/admin/catalog/items/${id}`, f);
  deleteCatalogItem = (id: string) => this.delete(`/admin/catalog/items/${id}`);
  cities = () => this.get<AdminCity[]>('/admin/cities');
  saveCity = (c: AdminCity, create: boolean) =>
    create ? this.post<AdminCity>('/admin/cities', c) : this.put<AdminCity>(`/admin/cities/${c.slug}`, c);
  centres = () => this.get<AdminCentre[]>('/admin/centres');
  saveCentre = (c: AdminCentre, create: boolean) =>
    create ? this.post<AdminCentre>('/admin/centres', c) : this.put<AdminCentre>(`/admin/centres/${c.id}`, c);
  admins = () => this.get<StaffAccount[]>('/admin/admins');
  createAdmin = (a: { username: string; name: string; role: string; password: string }) => this.post<StaffAccount>('/admin/admins', a);
  updateAdmin = (id: string, a: { name: string; role: string; active: boolean }) => this.put<StaffAccount>(`/admin/admins/${id}`, a);
  resetAdminPassword = (id: string, password: string) => this.post<StaffAccount>(`/admin/admins/${id}/password`, { password });
  audit = (q: { entity?: string; entityId?: string; page?: number }) => this.get<Page<AuditEntry>>('/admin/audit', q);

  // eMedic app
  myJobs = (date?: string) => this.get<StaffBookingView[]>('/emedic/bookings', { date });
  myJob = (code: string) => this.get<StaffBookingView>(`/emedic/bookings/${code}`);
  advanceJob = (code: string) => this.post<StaffBookingView>(`/emedic/bookings/${code}/advance`);
  uploadJobReport = (code: string, f: ReportUploadForm) => this.post<AdminReport>(`/emedic/bookings/${code}/reports`, uploadBody(f));
}

/** A booking's people with whether each already has a report (for upload pickers). */
export function peopleWithReports(view: StaffBookingView): { id: string; name: string; report?: AdminReport }[] {
  return view.booking.patients.map((p) => ({ id: p.id, name: p.name, report: view.reports.find((r) => r.patientId === p.id) }));
}

export type { Booking };
