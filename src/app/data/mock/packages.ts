import { Audience, CatalogItem, ParameterGroup } from '../../core/models/catalog.model';
import { CBC, IRON, KFT, LFT, LIPID, URINE } from './tests';

const G = {
  cbc: { name: 'Complete Blood Count', parameters: CBC },
  lft: { name: 'Liver Function', parameters: LFT },
  lipid: { name: 'Lipid Profile', parameters: LIPID },
  kft: { name: 'Kidney Function', parameters: KFT },
  urine: { name: 'Urine Analysis', parameters: URINE },
  iron: { name: 'Iron Studies', parameters: IRON },
  thyroid: { name: 'Thyroid Profile', parameters: ['Total T3', 'Total T4', 'TSH (Ultrasensitive)'] },
  sugar: { name: 'Diabetes Screen', parameters: ['Glucose, Fasting', 'HbA1c', 'Estimated Average Glucose'] },
  vitamins: { name: 'Vitamins', parameters: ['Vitamin D, Total', 'Vitamin B12'] },
  esr: { name: 'Inflammation', parameters: ['ESR'] },
  heart: { name: 'Cardiac Risk Markers', parameters: ['hs-CRP', 'Homocysteine', 'Apolipoprotein A1', 'Apolipoprotein B', 'Apo B/A1 ratio', 'Lipoprotein (a)'] },
  hormonesF: { name: 'Female Hormones', parameters: ['FSH', 'LH', 'Prolactin', 'Estradiol', 'AMH', 'Testosterone, Total'] },
  hormonesM: { name: 'Male Hormones', parameters: ['Testosterone, Total', 'Free Testosterone', 'PSA, Total'] },
  electrolytes: { name: 'Electrolytes', parameters: ['Sodium', 'Potassium', 'Chloride'] },
  pancreas: { name: 'Pancreas', parameters: ['Amylase', 'Lipase'] },
  minerals: { name: 'Minerals', parameters: ['Magnesium', 'Zinc', 'Phosphorus'] },
  cancer: { name: 'Cancer Markers', parameters: ['CEA', 'AFP', 'CA 19-9'] },
  fever: { name: 'Fever Panel', parameters: ['Dengue NS1 Antigen', 'Malarial Antigen', 'Widal', 'Typhidot IgM', 'CRP'] },
  insulin: { name: 'Insulin Resistance', parameters: ['Insulin, Fasting', 'HOMA-IR'] },
} satisfies Record<string, ParameterGroup>;

interface PackageSeed {
  slug: string;
  name: string;
  description: string;
  mrp: number;
  price: number;
  groups: ParameterGroup[];
  audience?: Audience[];
  systems: string[];
  conditions?: string[];
  tat?: number;
  fasting?: number;
  featured?: boolean;
  seasonal?: boolean;
  badge?: string;
}

const SEEDS: PackageSeed[] = [
  { slug: 'full-body-essential', name: 'Full Body Checkup — Essential', badge: 'Bestseller', featured: true, mrp: 5998, price: 1599, description: 'The smart annual baseline: blood counts, sugar, heart, liver, kidney, thyroid and urine — all in one visit.', groups: [G.cbc, G.sugar, G.lipid, G.lft, G.kft, G.thyroid, G.urine], systems: ['blood', 'heart', 'liver', 'kidney', 'thyroid', 'diabetes'], audience: ['men', 'women'], tat: 6, fasting: 10 },
  { slug: 'full-body-basic', name: 'Full Body Checkup — Basic', featured: true, mrp: 3219, price: 1099, description: 'An affordable starter screen covering the most important markers.', groups: [G.cbc, G.sugar, G.lipid, G.kft, G.urine], systems: ['blood', 'heart', 'kidney', 'diabetes'], audience: ['men', 'women'], tat: 6, fasting: 10 },
  { slug: 'full-body-advanced', name: 'Full Body Checkup — Advanced', featured: true, mrp: 8388, price: 2799, description: 'Essential plus vitamins and iron for a deeper look at energy and nutrition.', groups: [G.cbc, G.sugar, G.lipid, G.lft, G.kft, G.thyroid, G.urine, G.vitamins, G.iron], systems: ['blood', 'heart', 'liver', 'kidney', 'thyroid', 'nutrition'], audience: ['men', 'women'], tat: 12, fasting: 10, badge: 'Most chosen' },
  { slug: 'full-body-comprehensive', name: 'Full Body Checkup — Comprehensive', featured: true, mrp: 12768, price: 3899, description: 'Advanced plus cardiac risk markers, electrolytes and inflammation.', groups: [G.cbc, G.sugar, G.lipid, G.lft, G.kft, G.thyroid, G.urine, G.vitamins, G.iron, G.heart, G.electrolytes, G.esr], systems: ['blood', 'heart', 'liver', 'kidney', 'thyroid', 'nutrition', 'immunity'], audience: ['men', 'women', 'seniors'], tat: 12, fasting: 12 },
  { slug: 'full-body-complete', name: 'Full Body Checkup — Complete', featured: true, mrp: 18588, price: 4999, description: 'Our most thorough general panel including pancreas, minerals and insulin resistance.', groups: [G.cbc, G.sugar, G.insulin, G.lipid, G.lft, G.kft, G.thyroid, G.urine, G.vitamins, G.iron, G.heart, G.electrolytes, G.pancreas, G.minerals, G.esr], systems: ['blood', 'heart', 'liver', 'kidney', 'thyroid', 'nutrition', 'gut'], audience: ['men', 'women', 'seniors'], tat: 12, fasting: 12 },
  { slug: 'ultra-full-body-male', name: 'Ultra Full Body Checkup — Male', badge: 'Premium', featured: true, mrp: 42729, price: 14999, description: 'Executive-grade screening for men with hormones, cancer markers and advanced cardiac risk.', groups: [G.cbc, G.sugar, G.insulin, G.lipid, G.lft, G.kft, G.thyroid, G.urine, G.vitamins, G.iron, G.heart, G.electrolytes, G.pancreas, G.minerals, G.hormonesM, G.cancer], systems: ['heart', 'hormones', 'cancer', 'blood', 'liver', 'kidney'], audience: ['men'], tat: 24, fasting: 12 },
  { slug: 'ultra-full-body-female', name: 'Ultra Full Body Checkup — Female', badge: 'Premium', featured: true, mrp: 45529, price: 15499, description: 'Executive-grade screening for women with hormones, fertility, bone and cancer markers.', groups: [G.cbc, G.sugar, G.insulin, G.lipid, G.lft, G.kft, G.thyroid, G.urine, G.vitamins, G.iron, G.heart, G.electrolytes, G.pancreas, G.minerals, G.hormonesF, G.cancer], systems: ['hormones', 'cancer', 'bone', 'blood', 'heart'], audience: ['women'], tat: 24, fasting: 12 },
  { slug: 'womens-wellness', name: "Women's Wellness Checkup", mrp: 6400, price: 1999, description: 'Built for women: thyroid, iron, vitamins, calcium and a complete blood picture.', groups: [G.cbc, G.thyroid, G.iron, G.vitamins, G.sugar, { name: 'Bone', parameters: ['Calcium', 'Phosphorus'] }], systems: ['hormones', 'nutrition', 'bone', 'thyroid'], conditions: ['fatigue'], audience: ['women'], tat: 12, fasting: 8 },
  { slug: 'pcod-screening', name: 'PCOD / PCOS Screening', mrp: 7200, price: 2499, description: 'Hormones, insulin resistance and thyroid to evaluate polycystic ovarian syndrome.', groups: [G.hormonesF, G.insulin, G.thyroid, G.sugar, G.lipid], systems: ['hormones', 'diabetes'], conditions: ['pcod'], audience: ['women'], tat: 24, fasting: 10 },
  { slug: 'mens-vitality', name: "Men's Vitality Checkup", mrp: 5800, price: 1799, description: 'Heart, sugar, testosterone and liver — the essentials for men over 30.', groups: [G.cbc, G.lipid, G.sugar, G.lft, G.hormonesM], systems: ['heart', 'hormones', 'liver'], audience: ['men'], tat: 12, fasting: 10 },
  { slug: 'senior-citizen-care', name: 'Senior Citizen Care (60+)', badge: 'For parents', mrp: 9800, price: 2999, description: 'Gentle, thorough screening for parents: heart, kidney, bone, vitamins and PSA/CA-125 as applicable.', groups: [G.cbc, G.sugar, G.lipid, G.lft, G.kft, G.thyroid, G.vitamins, G.electrolytes, G.urine, { name: 'Bone', parameters: ['Calcium', 'Uric Acid'] }], systems: ['heart', 'kidney', 'bone', 'nutrition'], conditions: ['joint-pain', 'hypertension'], audience: ['seniors'], tat: 12, fasting: 10 },
  { slug: 'kids-advanced', name: "Children's Checkup — Advanced", mrp: 8908, price: 2099, description: 'Growth, nutrition and immunity markers for children aged 3–14, with a child-friendly single prick.', groups: [G.cbc, G.iron, G.vitamins, G.thyroid, { name: 'Bone', parameters: ['Calcium', 'Phosphorus'] }, G.urine], systems: ['nutrition', 'blood', 'immunity'], audience: ['kids'], tat: 12 },
  { slug: 'kids-basic', name: "Children's Checkup — Basic", mrp: 2800, price: 899, description: 'A quick health baseline for kids: blood count, iron and Vitamin D.', groups: [G.cbc, { name: 'Nutrition', parameters: ['Serum Iron', 'Vitamin D, Total'] }], systems: ['nutrition', 'blood'], audience: ['kids'], tat: 12 },
  { slug: 'diabetes-care', name: 'Diabetes Care Panel', mrp: 3600, price: 1299, description: 'Sugar control, kidney health and lipids — everything your diabetologist asks for.', groups: [G.sugar, G.insulin, G.kft, G.lipid, { name: 'Urine', parameters: ['Urine Microalbumin', 'Urine Glucose'] }], systems: ['diabetes', 'kidney', 'heart'], conditions: ['diabetes'], tat: 8, fasting: 10 },
  { slug: 'heart-health', name: 'Heart Health Advanced', mrp: 6200, price: 2199, description: 'Advanced lipids and inflammation markers to understand your cardiac risk.', groups: [G.lipid, G.heart, G.sugar, G.electrolytes], systems: ['heart'], conditions: ['hypertension'], audience: ['men', 'seniors'], tat: 24, fasting: 12 },
  { slug: 'thyroid-complete', name: 'Thyroid Complete', mrp: 2800, price: 1199, description: 'Free hormones and antibodies for a complete thyroid assessment.', groups: [{ name: 'Thyroid', parameters: ['Free T3', 'Free T4', 'TSH', 'Anti-TPO', 'Anti-Thyroglobulin'] }], systems: ['thyroid'], conditions: ['thyroid-disorder'], tat: 24 },
  { slug: 'fever-comprehensive', name: 'Fever Profile — Comprehensive', seasonal: true, mrp: 5470, price: 1999, description: 'Rule out dengue, malaria and typhoid with one sample, plus a full blood count.', groups: [G.fever, G.cbc, G.esr, G.lft], systems: ['immunity', 'blood'], conditions: ['fever'], tat: 8 },
  { slug: 'monsoon-fever', name: 'Monsoon Fever Panel', seasonal: true, mrp: 4720, price: 1499, description: 'The season-smart fever panel for monsoon infections.', groups: [G.fever, G.cbc, G.urine], systems: ['immunity'], conditions: ['fever'], tat: 8 },
  { slug: 'dengue-rapid-cbc', name: 'Dengue Profile — Rapid with CBC', seasonal: true, mrp: 1660, price: 999, description: 'NS1 antigen and antibodies with a full blood count and platelet trend.', groups: [{ name: 'Dengue', parameters: ['Dengue NS1 Antigen', 'Dengue IgG', 'Dengue IgM'] }, G.cbc], systems: ['immunity', 'blood'], conditions: ['fever'], tat: 6 },
  { slug: 'vitamin-check', name: 'Vitamin & Energy Check', mrp: 4200, price: 1499, description: 'Vitamin D, B12, iron and thyroid — the usual suspects behind tiredness and hair fall.', groups: [G.vitamins, G.iron, G.thyroid, G.cbc], systems: ['nutrition'], conditions: ['fatigue'], audience: ['women', 'men'], tat: 12 },
];

export const PACKAGES: CatalogItem[] = SEEDS.map((s, i) => {
  const fasting = s.fasting ?? 0;
  return {
    id: `p-${s.slug}`,
    slug: s.slug,
    kind: 'package',
    name: s.name,
    description: s.description,
    mrp: s.mrp,
    price: s.price,
    parameterCount: s.groups.reduce((n, g) => n + g.parameters.length, 0),
    groups: s.groups,
    tatHours: s.tat ?? 12,
    samples: s.groups.some((g) => g.name.startsWith('Urine')) ? ['Blood', 'Urine'] : ['Blood'],
    fastingHours: fasting,
    systems: s.systems,
    conditions: s.conditions ?? [],
    audience: s.audience ?? [],
    whoShouldTake: [
      'Adults looking for a preventive annual check',
      'Anyone with a family history of lifestyle disease',
      'People with a sedentary routine or high stress',
    ],
    preparation: fasting
      ? [`Fast for at least ${fasting} hours before collection`, 'Water is allowed and encouraged', 'Avoid alcohol for 24 hours prior', 'Morning collection slots are recommended']
      : ['No fasting required', 'Stay hydrated', 'Inform the eMedic about any medicines you take'],
    featured: s.featured,
    seasonal: s.seasonal,
    badge: s.badge,
    rating: 4.7 + ((i * 3) % 3) / 10,
    bookings: 4000 + ((i * 2711) % 26000),
  };
});
