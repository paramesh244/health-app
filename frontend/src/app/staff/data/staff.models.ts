import { Booking, BookingStatus, CollectionMode, PaymentMethod } from '../../core/models/booking.model';
import { CatalogItem, ItemKind, ParameterGroup } from '../../core/models/catalog.model';
import { Address, Patient } from '../../core/models/user.model';

/** Shapes of the staff APIs (backend dto/StaffDtos, StaffBookingDtos, AdminDtos). */

export type StaffRole = 'SUPER_ADMIN' | 'ADMIN' | 'EMEDIC';

export interface StaffAccount {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  emedicId?: string;
  active: boolean;
  mustChangePassword: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface StaffSessionData {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  staff: StaffAccount;
}

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
}

// ---- bookings ----

export interface CustomerRef {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

export interface AdminReport {
  id: string;
  patientId: string;
  patientName: string;
  status: 'draft' | 'published';
  title: string;
  doctor?: string;
  fileName?: string;
  fileSize?: number;
  uploadedAt?: string;
  uploadedBy?: string;
  resultCount: number;
  reportedAt?: string;
}

export interface StaffBookingView {
  booking: Booking;
  customer: CustomerRef;
  reports: AdminReport[];
}

export interface BookingRow {
  code: string;
  status: BookingStatus;
  mode: CollectionMode;
  city: string;
  slotDate: string;
  slotStart: string;
  slotEnd: string;
  customer: CustomerRef;
  people: number;
  tests: number;
  total: number;
  paid: boolean;
  paymentMethod: PaymentMethod;
  emedic?: string;
  createdAt: string;
}

export interface BookingQuery {
  status?: string;
  date?: string;
  city?: string;
  mode?: string;
  emedicId?: string;
  q?: string;
  page?: number;
  size?: number;
}

// ---- eMedics ----

export interface AdminEmedic {
  id: string;
  name: string;
  phone: string;
  city?: string;
  rating: number;
  collections: number;
  active: boolean;
  account?: StaffAccount;
  bookingsToday: number;
}

export interface EmedicForm {
  name: string;
  phone: string;
  city: string | null;
  active?: boolean;
  username?: string;
  password?: string;
}

// ---- customers ----

export interface CustomerRow {
  customer: CustomerRef;
  createdAt: string;
}

export interface CustomerDetail {
  customer: CustomerRef;
  createdAt: string;
  patients: Patient[];
  addresses: Address[];
  bookings: Booking[];
}

// ---- dashboard ----

export interface Stats {
  today: string;
  days: number;
  todayStats: { booked: number; collections: number; unassigned: number; awaitingReports: number };
  window: { bookings: number; revenue: number; paidRevenue: number; cancelled: number };
  active: { status: BookingStatus; count: number }[];
  topItems: { itemId: string; name: string; booked: number; revenue: number }[];
  byDay: { date: string; bookings: number; revenue: number }[];
}

// ---- reference data ----

export interface AdminCoupon {
  code: string;
  title: string;
  description: string;
  type: 'percent' | 'flat';
  value: number;
  maxDiscount?: number | null;
  minOrder: number;
  validFrom?: string | null;
  validTo?: string | null;
  sortOrder: number;
  active: boolean;
  timesUsed?: number;
}

export interface SlotTemplate {
  id: string;
  mode: CollectionMode;
  city?: string | null;
  /** Bit 0 = Monday … bit 6 = Sunday. */
  weekdays: number;
  start: string;
  end: string;
  capacity: number;
  active: boolean;
}

export interface Blackout {
  id: string;
  date: string;
  mode?: CollectionMode | null;
  city?: string | null;
  reason: string;
}

export interface SlotUsage {
  key: string;
  mode: CollectionMode;
  city?: string;
  start: string;
  end: string;
  capacity: number;
  booked: number;
}

export interface AdminCatalogItem {
  item: CatalogItem;
  active: boolean;
  sortOrder: number;
  updatedAt?: string;
}

/** Body of POST/PUT /api/admin/catalog/items. */
export interface CatalogItemForm {
  kind: ItemKind;
  slug: string;
  name: string;
  description: string;
  mrp: number;
  price: number;
  parameterCount: number | null;
  groups: ParameterGroup[];
  tatHours: number;
  samples: string[];
  fastingHours: number;
  systems: string[];
  conditions: string[];
  audience: string[];
  whoShouldTake: string[];
  preparation: string[];
  popular: boolean;
  seasonal: boolean;
  featured: boolean;
  badge: string | null;
  rating: number | null;
  sortOrder: number;
  active: boolean;
}

export interface AdminCity {
  slug: string;
  name: string;
  areas: string[];
  pincodePrefixes: string[];
  sortOrder: number;
  active: boolean;
}

export interface AdminCentre {
  id: string;
  city: string;
  name: string;
  address: string;
  area: string;
  timings: string;
  phone: string;
  distanceKm?: number;
  rating?: number;
  facilities: string[];
  sortOrder: number;
  active: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  staffId?: string;
  staffUsername: string;
  action: string;
  entity: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}
