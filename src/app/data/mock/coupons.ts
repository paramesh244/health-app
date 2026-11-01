export interface Coupon {
  code: string;
  title: string;
  description: string;
  type: 'percent' | 'flat';
  value: number;
  maxDiscount?: number;
  minOrder: number;
}

export const COUPONS: Coupon[] = [
  { code: 'WELCOME10', title: '10% off your first booking', description: 'Up to ₹300 off. Min. order ₹499.', type: 'percent', value: 10, maxDiscount: 300, minOrder: 499 },
  { code: 'FAMILY20', title: '20% off for 2+ members', description: 'Up to ₹800 off — perfect for family bookings. Min. order ₹1,999.', type: 'percent', value: 20, maxDiscount: 800, minOrder: 1999 },
  { code: 'HEALTH500', title: 'Flat ₹500 off', description: 'On orders above ₹3,999.', type: 'flat', value: 500, minOrder: 3999 },
];
