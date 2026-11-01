import { Address, Patient } from '../../core/models/user.model';
import { Booking } from '../../core/models/booking.model';
import { LabReport } from '../../core/models/report.model';
import { CENTRES } from './cities-centres';

export const SEED_FAMILY: Patient[] = [
  { id: 'pt-self', name: 'Aarav Mehta', age: 32, gender: 'Male', relation: 'Self' },
  { id: 'pt-mother', name: 'Sunita Mehta', age: 61, gender: 'Female', relation: 'Mother' },
];

export const SEED_ADDRESSES: Address[] = [
  { id: 'ad-home', label: 'Home', line1: 'Flat 1204, Prestige Lakeside Habitat', line2: 'Varthur Main Road', landmark: 'Near Gunjur Lake', city: 'Bengaluru', pincode: '560087' },
  { id: 'ad-work', label: 'Work', line1: 'Level 6, Embassy Tech Square', line2: 'Outer Ring Road, Kadubeesanahalli', city: 'Bengaluru', pincode: '560103' },
];

const day = (offset: number, h = 8, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(h, m, 0, 0);
  return d;
};
const iso = (d: Date) => d.toISOString();
const dateOnly = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function seedBookings(): Booking[] {
  const upcoming = day(1, 7);
  const recent = day(-1, 7, 30);
  const past = day(-24, 8);
  return [
    {
      id: 'BK7Q2M4X',
      createdAt: iso(day(0, 9, 12)),
      status: 'assigned',
      mode: 'home',
      slot: { id: 's-up', date: dateOnly(upcoming), start: '07:00', end: '08:00', period: 'Morning', available: 3 },
      address: SEED_ADDRESSES[0],
      patients: [SEED_FAMILY[1]],
      lines: [{ itemId: 'p-senior-citizen-care', name: 'Senior Citizen Care (60+)', kind: 'package', price: 2999, mrp: 9800, patientIds: ['pt-mother'], fastingHours: 10 }],
      bill: { mrp: 9800, price: 2999, discount: 6801, coupon: 0, collectionFee: 0, total: 2999 },
      payment: { method: 'upi', paid: true },
      timeline: [
        { status: 'booked', at: iso(day(0, 9, 12)), note: 'Booking confirmed and paid via UPI' },
        { status: 'assigned', at: iso(day(0, 9, 40)), note: 'Priya will collect the sample' },
      ],
      emedic: { name: 'Priya Nair', phone: '+91 98450 22113', rating: 4.9, collections: 2140 },
    },
    {
      id: 'BK3H8N1C',
      createdAt: iso(day(-2, 18)),
      status: 'processing',
      mode: 'lab',
      slot: { id: 's-rec', date: dateOnly(recent), start: '07:30', end: '08:00', period: 'Morning', available: 2 },
      centre: CENTRES[0],
      patients: [SEED_FAMILY[0]],
      lines: [
        { itemId: 't-vitamin-b12', name: 'Vitamin B12', kind: 'test', price: 899, mrp: 1400, patientIds: ['pt-self'], fastingHours: 0 },
        { itemId: 't-vitamin-d-total', name: 'Vitamin D, Total', kind: 'test', price: 899, mrp: 1500, patientIds: ['pt-self'], fastingHours: 0 },
      ],
      bill: { mrp: 2900, price: 1798, discount: 1102, coupon: 0, collectionFee: 0, total: 1798 },
      payment: { method: 'card', paid: true },
      timeline: [
        { status: 'booked', at: iso(day(-2, 18)) },
        { status: 'collected', at: iso(day(-1, 7, 42)), note: 'Sample collected at Koramangala Centre' },
        { status: 'processing', at: iso(day(-1, 9, 5)), note: 'Sample received at lab' },
      ],
    },
    {
      id: 'BK9D5R2T',
      createdAt: iso(day(-26, 20)),
      status: 'report-ready',
      mode: 'home',
      slot: { id: 's-past', date: dateOnly(past), start: '08:00', end: '09:00', period: 'Morning', available: 2 },
      address: SEED_ADDRESSES[0],
      patients: SEED_FAMILY,
      lines: [
        { itemId: 'p-full-body-essential', name: 'Full Body Checkup — Essential', kind: 'package', price: 1599, mrp: 5998, patientIds: ['pt-self', 'pt-mother'], fastingHours: 10 },
        { itemId: 't-thyroid-function-test-tft', name: 'Thyroid Function Test (TFT)', kind: 'test', price: 449, mrp: 589, patientIds: ['pt-mother'], fastingHours: 0 },
      ],
      bill: { mrp: 12585, price: 3647, discount: 8938, coupon: 300, couponCode: 'WELCOME10', collectionFee: 0, total: 3347 },
      payment: { method: 'upi', paid: true },
      timeline: [
        { status: 'booked', at: iso(day(-26, 20)) },
        { status: 'assigned', at: iso(day(-26, 21)) },
        { status: 'en-route', at: iso(day(-24, 7, 40)) },
        { status: 'collected', at: iso(day(-24, 8, 12)) },
        { status: 'processing', at: iso(day(-24, 10)) },
        { status: 'report-ready', at: iso(day(-24, 15, 30)) },
      ],
      emedic: { name: 'Rahul Verma', phone: '+91 98861 44120', rating: 4.8, collections: 3412 },
      reportIds: ['RP-1001', 'RP-1002'],
    },
  ];
}

export function seedReports(): LabReport[] {
  const collectedAt = iso(day(-24, 8, 12));
  const reportedAt = iso(day(-24, 15, 30));
  return [
    {
      id: 'RP-1001',
      bookingId: 'BK9D5R2T',
      patientId: 'pt-self',
      patientName: 'Aarav Mehta',
      patientAge: 32,
      patientGender: 'Male',
      title: 'Full Body Checkup — Essential',
      collectedAt,
      reportedAt,
      doctor: 'Dr. Kavya Iyer, MD (Pathology)',
      sections: [
        { name: 'Complete Blood Count', parameters: [
          { name: 'Haemoglobin', value: 14.6, unit: 'g/dL', low: 13, high: 17 },
          { name: 'Total WBC count', value: 7.2, unit: '10³/µL', low: 4, high: 10 },
          { name: 'Platelet count', value: 248, unit: '10³/µL', low: 150, high: 410 },
          { name: 'Total RBC count', value: 5.1, unit: '10⁶/µL', low: 4.5, high: 5.5 },
          { name: 'MCV', value: 86, unit: 'fL', low: 83, high: 101 },
        ] },
        { name: 'Diabetes Screen', parameters: [
          { name: 'Glucose, Fasting', value: 104, unit: 'mg/dL', low: 70, high: 100, note: 'Mildly elevated. Consider lifestyle changes and recheck in 3 months.' },
          { name: 'HbA1c', value: 5.8, unit: '%', low: 4, high: 5.6, note: 'In the pre-diabetic range (5.7–6.4%).' },
        ] },
        { name: 'Lipid Profile', parameters: [
          { name: 'Total Cholesterol', value: 212, unit: 'mg/dL', low: 125, high: 200 },
          { name: 'Triglycerides', value: 168, unit: 'mg/dL', low: 40, high: 150 },
          { name: 'HDL Cholesterol', value: 44, unit: 'mg/dL', low: 40, high: 60 },
          { name: 'LDL Cholesterol', value: 134, unit: 'mg/dL', low: 50, high: 130 },
        ] },
        { name: 'Liver Function', parameters: [
          { name: 'SGOT (AST)', value: 28, unit: 'U/L', low: 5, high: 40 },
          { name: 'SGPT (ALT)', value: 36, unit: 'U/L', low: 7, high: 56 },
          { name: 'Bilirubin Total', value: 0.8, unit: 'mg/dL', low: 0.3, high: 1.2 },
        ] },
        { name: 'Kidney Function', parameters: [
          { name: 'Creatinine', value: 0.94, unit: 'mg/dL', low: 0.7, high: 1.3 },
          { name: 'Urea', value: 26, unit: 'mg/dL', low: 15, high: 40 },
          { name: 'Uric Acid', value: 6.1, unit: 'mg/dL', low: 3.5, high: 7.2 },
        ] },
        { name: 'Thyroid Profile', parameters: [
          { name: 'TSH (Ultrasensitive)', value: 2.4, unit: 'µIU/mL', low: 0.4, high: 4.2 },
        ] },
      ],
    },
    {
      id: 'RP-1002',
      bookingId: 'BK9D5R2T',
      patientId: 'pt-mother',
      patientName: 'Sunita Mehta',
      patientAge: 61,
      patientGender: 'Female',
      title: 'Full Body Checkup — Essential + Thyroid',
      collectedAt,
      reportedAt,
      doctor: 'Dr. Kavya Iyer, MD (Pathology)',
      sections: [
        { name: 'Complete Blood Count', parameters: [
          { name: 'Haemoglobin', value: 11.2, unit: 'g/dL', low: 12, high: 15.5, note: 'Mild anaemia. An iron profile is recommended.' },
          { name: 'Total WBC count', value: 6.1, unit: '10³/µL', low: 4, high: 10 },
          { name: 'Platelet count', value: 312, unit: '10³/µL', low: 150, high: 410 },
        ] },
        { name: 'Diabetes Screen', parameters: [
          { name: 'Glucose, Fasting', value: 96, unit: 'mg/dL', low: 70, high: 100 },
          { name: 'HbA1c', value: 5.4, unit: '%', low: 4, high: 5.6 },
        ] },
        { name: 'Thyroid Profile', parameters: [
          { name: 'Total T3', value: 0.92, unit: 'ng/mL', low: 0.8, high: 2 },
          { name: 'Total T4', value: 6.4, unit: 'µg/dL', low: 5.1, high: 14.1 },
          { name: 'TSH (Ultrasensitive)', value: 6.8, unit: 'µIU/mL', low: 0.4, high: 4.2, note: 'Elevated TSH suggests subclinical hypothyroidism. Please consult your physician.' },
        ] },
        { name: 'Kidney Function', parameters: [
          { name: 'Creatinine', value: 0.82, unit: 'mg/dL', low: 0.5, high: 1.1 },
          { name: 'Calcium', value: 8.4, unit: 'mg/dL', low: 8.6, high: 10.3 },
        ] },
      ],
    },
  ];
}
