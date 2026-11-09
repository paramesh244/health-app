import { Address, Patient } from './user.model';
import { Centre } from './centre.model';

export type CollectionMode = 'home' | 'lab';

export type BookingStatus =
  | 'booked'
  | 'assigned'
  | 'en-route'
  | 'collected'
  | 'processing'
  | 'report-ready'
  | 'cancelled';

export type PaymentMethod = 'upi' | 'card' | 'cash';

export interface Slot {
  id: string;
  /** ISO date (yyyy-mm-dd). */
  date: string;
  start: string;
  end: string;
  period: 'Morning' | 'Afternoon' | 'Evening';
  available: number;
  express?: boolean;
}

export interface BookingLine {
  itemId: string;
  name: string;
  kind: 'test' | 'package';
  price: number;
  mrp: number;
  patientIds: string[];
  fastingHours: number;
}

export interface BillSummary {
  mrp: number;
  price: number;
  discount: number;
  coupon: number;
  couponCode?: string;
  collectionFee: number;
  total: number;
}

export interface TimelineEvent {
  status: BookingStatus;
  at?: string;
  note?: string;
}

export interface Booking {
  id: string;
  createdAt: string;
  status: BookingStatus;
  mode: CollectionMode;
  slot: Slot;
  address?: Address;
  centre?: Centre;
  patients: Patient[];
  lines: BookingLine[];
  bill: BillSummary;
  payment: { method: PaymentMethod; paid: boolean };
  timeline: TimelineEvent[];
  emedic?: { name: string; phone: string; rating: number; collections: number };
  reportIds?: string[];
  cancelReason?: string;
}
