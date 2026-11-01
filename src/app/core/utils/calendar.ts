import { Booking } from '../models/booking.model';

const stamp = (date: string, time: string) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

/** Generates and downloads an .ics file for a booking slot (floating local time). */
export function downloadIcs(b: Booking, brandName: string): void {
  const where = b.address ? `${b.address.line1}, ${b.address.city} ${b.address.pincode}` : (b.centre?.address ?? '');
  const tests = b.lines.map((l) => l.name).join(', ');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${brandName}//Booking//EN`,
    'BEGIN:VEVENT',
    `UID:${b.id}@${brandName.replace(/\s+/g, '').toLowerCase()}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART:${stamp(b.slot.date, b.slot.start)}`,
    `DTEND:${stamp(b.slot.date, b.slot.end)}`,
    `SUMMARY:${brandName} — ${b.mode === 'home' ? 'Home sample collection' : 'Lab visit'}`,
    `DESCRIPTION:Booking ${b.id}. Tests: ${tests}`,
    `LOCATION:${where.replace(/,/g, '\\,')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `booking-${b.id}.ics` });
  a.click();
  URL.revokeObjectURL(url);
}
