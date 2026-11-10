import { AudienceTile, BodySystem, HealthCondition } from '../models/catalog.model';

/**
 * Browse categories — app config, the same in mock and API mode (not served by the backend).
 * Catalog items reference these by slug. The backend's CHECK constraints on catalog_item
 * (migration V5__categories_to_frontend.sql) list the same slugs: add or rename a slug in both places.
 */

export const BODY_SYSTEMS: BodySystem[] = [
  { slug: 'blood', name: 'Blood', icon: 'drop', blurb: 'Counts, clotting & anaemia' },
  { slug: 'heart', name: 'Heart', icon: 'heart', blurb: 'Lipids, cardiac markers' },
  { slug: 'kidney', name: 'Kidney', icon: 'kidney', blurb: 'Filtration & electrolytes' },
  { slug: 'liver', name: 'Liver', icon: 'liver', blurb: 'Enzymes, bilirubin, proteins' },
  { slug: 'thyroid', name: 'Thyroid', icon: 'thyroid', blurb: 'T3, T4, TSH & antibodies' },
  { slug: 'hormones', name: 'Hormonal', icon: 'hormone', blurb: 'Fertility & endocrine' },
  { slug: 'nutrition', name: 'Nutrition', icon: 'leaf', blurb: 'Vitamins, iron & minerals' },
  { slug: 'bone', name: 'Bone', icon: 'bone', blurb: 'Calcium, Vitamin D, joints' },
  { slug: 'immunity', name: 'Immunity', icon: 'shield', blurb: 'Infection & inflammation' },
  { slug: 'diabetes', name: 'Sugar', icon: 'glucose', blurb: 'Glucose, HbA1c, insulin' },
  { slug: 'gut', name: 'Gut', icon: 'gut', blurb: 'Digestion & pancreas' },
  { slug: 'cancer', name: 'Cancer screen', icon: 'ribbon', blurb: 'Tumour markers' },
];

export const HEALTH_CONDITIONS: HealthCondition[] = [
  { slug: 'diabetes', name: 'Diabetes', icon: 'glucose', blurb: 'Track sugar control over 3 months', tone: 'coral' },
  { slug: 'fever', name: 'Fever & infection', icon: 'thermometer', blurb: 'Dengue, malaria, typhoid panels', tone: 'gold' },
  { slug: 'thyroid-disorder', name: 'Thyroid disorder', icon: 'thyroid', blurb: 'Hypo & hyperthyroid monitoring', tone: 'teal' },
  { slug: 'pcod', name: 'PCOD / PCOS', icon: 'hormone', blurb: 'Hormone balance for women', tone: 'sand' },
  { slug: 'hypertension', name: 'Blood pressure', icon: 'heart', blurb: 'Heart, kidney & lipid risk', tone: 'coral' },
  { slug: 'fatigue', name: 'Fatigue & hair fall', icon: 'battery', blurb: 'Iron, B12, Vitamin D deficiency', tone: 'teal' },
  { slug: 'joint-pain', name: 'Joint pain', icon: 'bone', blurb: 'Arthritis & uric acid markers', tone: 'gold' },
  { slug: 'allergy', name: 'Allergy', icon: 'flower', blurb: 'IgE & eosinophil count', tone: 'sand' },
];

export const AUDIENCES: AudienceTile[] = [
  { slug: 'women', name: 'Women', blurb: 'Hormones, iron, bone & thyroid care', icon: 'woman', focus: ['Hormones', 'Thyroid', 'Iron', 'Bone health'] },
  { slug: 'men', name: 'Men', blurb: 'Heart, testosterone & metabolic health', icon: 'man', focus: ['Heart', 'Testosterone', 'Liver'] },
  { slug: 'seniors', name: 'Seniors 60+', blurb: 'Comprehensive age-smart screening', icon: 'senior', focus: ['Heart', 'Kidney', 'Bone'] },
  { slug: 'kids', name: 'Kids', blurb: 'Growth, nutrition & immunity', icon: 'child', focus: ['Growth', 'Vitamins', 'Immunity'] },
];
