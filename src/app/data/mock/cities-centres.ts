import { Centre, City } from '../../core/models/centre.model';

export const CITIES: City[] = [
  { slug: 'bengaluru', name: 'Bengaluru', areas: ['Koramangala', 'Indiranagar', 'HSR Layout', 'Whitefield', 'Hebbal', 'Electronic City', 'Jayanagar'], pincodePrefixes: ['560'] },
  { slug: 'mumbai', name: 'Mumbai', areas: ['Andheri', 'Bandra', 'Powai', 'Juhu', 'Lower Parel', 'Churchgate'], pincodePrefixes: ['400'] },
  { slug: 'delhi', name: 'Delhi', areas: ['Connaught Place', 'Saket', 'Vasant Kunj', 'Rohini', 'Dwarka'], pincodePrefixes: ['110'] },
  { slug: 'gurugram', name: 'Gurugram', areas: ['DLF Phase 1–5', 'Sector 43', 'Golf Course Road', 'Palam Vihar'], pincodePrefixes: ['122'] },
  { slug: 'hyderabad', name: 'Hyderabad', areas: ['Banjara Hills', 'Jubilee Hills', 'Gachibowli', 'Kukatpally', 'Madhapur'], pincodePrefixes: ['500'] },
  { slug: 'pune', name: 'Pune', areas: ['Koregaon Park', 'Baner', 'Viman Nagar', 'Kothrud', 'Hinjewadi'], pincodePrefixes: ['411'] },
];

const FAC = ['Wheelchair access', 'Parking', 'Kids friendly', 'Women phlebotomist', 'Wi-Fi lounge'];

const seed: [string, string, string, string][] = [
  ['bengaluru', 'Koramangala', '80 Feet Road, 4th Block, Koramangala', '560034'],
  ['bengaluru', 'Indiranagar', '100 Feet Road, HAL 2nd Stage, Indiranagar', '560038'],
  ['bengaluru', 'HSR Layout', '27th Main, Sector 1, HSR Layout', '560102'],
  ['bengaluru', 'Whitefield', 'ITPL Main Road, Whitefield', '560066'],
  ['mumbai', 'Andheri West', 'Lokhandwala Complex, Andheri West', '400053'],
  ['mumbai', 'Bandra West', 'Linking Road, Bandra West', '400050'],
  ['mumbai', 'Powai', 'Hiranandani Gardens, Powai', '400076'],
  ['delhi', 'Saket', 'Press Enclave Marg, Saket', '110017'],
  ['delhi', 'Connaught Place', 'Block E, Inner Circle, Connaught Place', '110001'],
  ['delhi', 'Dwarka', 'Sector 12, Dwarka', '110075'],
  ['gurugram', 'Golf Course Road', 'Sector 54, Golf Course Road', '122002'],
  ['gurugram', 'DLF Phase 4', 'Galleria Market, DLF Phase 4', '122009'],
  ['hyderabad', 'Banjara Hills', 'Road No. 12, Banjara Hills', '500034'],
  ['hyderabad', 'Gachibowli', 'DLF Cyber City Road, Gachibowli', '500032'],
  ['hyderabad', 'Kukatpally', 'KPHB Colony, Kukatpally', '500072'],
  ['pune', 'Koregaon Park', 'North Main Road, Koregaon Park', '411001'],
  ['pune', 'Baner', 'Baner Road, Baner', '411045'],
  ['pune', 'Viman Nagar', 'Phoenix Marketcity Road, Viman Nagar', '411014'],
];

export const CENTRES: Centre[] = seed.map(([city, area, street, pin], i) => ({
  id: `c-${i + 1}`,
  city,
  area,
  name: `${area} Centre`,
  address: `${street} — ${pin}`,
  timings: i % 3 === 0 ? 'Mon–Sun · 6:30 AM – 9:00 PM' : 'Mon–Sat · 7:00 AM – 8:00 PM',
  phone: `+91 80 4${String(100 + i * 37).padStart(3, '0')} ${String(2000 + i * 113).slice(0, 4)}`,
  distanceKm: Math.round((1.2 + ((i * 1.7) % 7)) * 10) / 10,
  rating: 4.6 + ((i * 3) % 4) / 10,
  facilities: FAC.filter((_, k) => (i + k) % 2 === 0),
}));
