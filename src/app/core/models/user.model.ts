export type Gender = 'Male' | 'Female' | 'Other';
export type Relation = 'Self' | 'Spouse' | 'Father' | 'Mother' | 'Son' | 'Daughter' | 'Sibling' | 'Other';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  relation: Relation;
}

export interface Address {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  pincode: string;
}

export interface User {
  id: string;
  phone: string;
  name: string;
  email?: string;
}
