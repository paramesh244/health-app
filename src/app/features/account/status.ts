import { BookingStatus } from '../../core/models/booking.model';

export const STATUS_LABEL: Record<BookingStatus, { label: string; tone: string }> = {
  booked: { label: 'Confirmed', tone: 'badge' },
  assigned: { label: 'eMedic assigned', tone: 'badge' },
  'en-route': { label: 'On the way', tone: 'badge badge--coral' },
  collected: { label: 'Sample collected', tone: 'badge badge--gold' },
  processing: { label: 'Processing', tone: 'badge badge--gold' },
  'report-ready': { label: 'Report ready', tone: 'badge badge--success' },
  cancelled: { label: 'Cancelled', tone: 'badge badge--danger' },
};
