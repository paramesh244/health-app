export interface City {
  slug: string;
  name: string;
  areas: string[];
  pincodePrefixes: string[];
}

export interface Centre {
  id: string;
  city: string;
  name: string;
  address: string;
  area: string;
  timings: string;
  phone: string;
  distanceKm: number;
  rating: number;
  facilities: string[];
}
