import { CatalogItem, SampleType } from '../../core/models/catalog.model';

interface TestSeed {
  name: string;
  mrp: number;
  price: number;
  params?: string[];
  systems: string[];
  conditions?: string[];
  tat?: number;
  fasting?: number;
  samples?: SampleType[];
  popular?: boolean;
  seasonal?: boolean;
  description: string;
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CBC = [
  'Haemoglobin', 'Total RBC count', 'Packed Cell Volume (PCV)', 'MCV', 'MCH', 'MCHC', 'RDW-CV', 'RDW-SD',
  'Total WBC count', 'Neutrophils', 'Lymphocytes', 'Monocytes', 'Eosinophils', 'Basophils',
  'Absolute Neutrophil Count', 'Absolute Lymphocyte Count', 'Absolute Monocyte Count',
  'Absolute Eosinophil Count', 'Absolute Basophil Count', 'Platelet count', 'MPV', 'PDW', 'PCT', 'P-LCR',
];
export const LFT = [
  'Bilirubin Total', 'Bilirubin Direct', 'Bilirubin Indirect', 'SGOT (AST)', 'SGPT (ALT)', 'AST/ALT ratio',
  'Alkaline Phosphatase', 'GGT', 'Total Protein', 'Albumin', 'Globulin', 'A/G ratio',
];
export const LIPID = ['Total Cholesterol', 'Triglycerides', 'HDL Cholesterol', 'LDL Cholesterol', 'VLDL Cholesterol', 'Non-HDL Cholesterol', 'Chol/HDL ratio', 'LDL/HDL ratio', 'TG/HDL ratio'];
export const KFT = ['Urea', 'Blood Urea Nitrogen (BUN)', 'Creatinine', 'BUN/Creatinine ratio', 'Uric Acid', 'Calcium', 'Phosphorus', 'Sodium', 'Potassium', 'Chloride', 'eGFR'];
export const URINE = [
  'Colour', 'Appearance', 'Specific gravity', 'pH', 'Protein', 'Glucose', 'Ketones', 'Bilirubin', 'Urobilinogen',
  'Nitrite', 'Leukocyte esterase', 'Blood', 'Pus cells', 'RBCs', 'Epithelial cells', 'Casts', 'Crystals',
  'Bacteria', 'Yeast', 'Mucus', 'Amorphous deposits', 'Trichomonas', 'Spermatozoa', 'Hyaline casts',
  'Granular casts', 'Calcium oxalate', 'Uric acid crystals',
];
export const IRON = ['Serum Iron', 'TIBC', 'UIBC', 'Transferrin saturation'];

const SEEDS: TestSeed[] = [
  { name: 'Complete Blood Count (CBC)', mrp: 550, price: 349, params: CBC, systems: ['blood', 'immunity'], conditions: ['fever', 'fatigue'], tat: 6, popular: true, description: 'Evaluates overall health and screens for anaemia, infection and blood disorders by measuring red cells, white cells and platelets.' },
  { name: 'Glycosylated Haemoglobin (HbA1c)', mrp: 618, price: 449, params: ['HbA1c', 'Estimated Average Glucose (eAG)'], systems: ['diabetes'], conditions: ['diabetes'], tat: 6, popular: true, description: 'Reflects your average blood sugar over the past 2–3 months — the gold standard for diagnosing and monitoring diabetes.' },
  { name: 'Thyroid Function Test (TFT)', mrp: 589, price: 449, params: ['Total T3', 'Total T4', 'TSH (Ultrasensitive)'], systems: ['thyroid', 'hormones'], conditions: ['thyroid-disorder', 'fatigue', 'pcod'], tat: 8, popular: true, description: 'Measures T3, T4 and TSH to assess how well your thyroid gland is working.' },
  { name: 'Vitamin B12', mrp: 1400, price: 899, params: ['Vitamin B12 (Cyanocobalamin)'], systems: ['nutrition', 'blood'], conditions: ['fatigue'], tat: 12, popular: true, description: 'Checks for B12 deficiency, a common cause of fatigue, numbness and memory issues.' },
  { name: 'Vitamin D, Total', mrp: 1500, price: 899, params: ['25-Hydroxy Vitamin D (D2 + D3)'], systems: ['nutrition', 'bone'], conditions: ['fatigue', 'joint-pain'], tat: 12, popular: true, description: 'Measures your Vitamin D level — essential for strong bones, immunity and mood.' },
  { name: 'Liver Function Test (LFT)', mrp: 1090, price: 799, params: LFT, systems: ['liver'], tat: 8, popular: true, fasting: 8, description: 'A panel of enzymes and proteins that shows how well your liver is working.' },
  { name: 'Urine Complete Analysis', mrp: 400, price: 229, params: URINE, systems: ['kidney'], samples: ['Urine'], tat: 6, popular: true, description: 'Physical, chemical and microscopic examination of urine to detect infections and kidney issues.' },
  { name: 'Lipid Profile', mrp: 713, price: 499, params: LIPID, systems: ['heart'], conditions: ['hypertension'], fasting: 10, tat: 8, popular: true, description: 'Measures cholesterol and triglycerides to assess your risk of heart disease and stroke.' },
  { name: 'Kidney Function Test with Electrolytes', mrp: 1770, price: 1049, params: KFT, systems: ['kidney'], conditions: ['hypertension'], tat: 8, popular: true, description: 'Assesses how well your kidneys filter waste, along with key electrolyte balance.' },
  { name: 'Creatinine', mrp: 235, price: 179, params: ['Serum Creatinine'], systems: ['kidney'], tat: 6, description: 'A quick marker of kidney filtration.' },
  { name: 'Fasting Blood Sugar (FBS)', mrp: 150, price: 99, params: ['Glucose, Fasting'], systems: ['diabetes'], conditions: ['diabetes'], fasting: 10, tat: 4, description: 'Measures blood glucose after an overnight fast.' },
  { name: 'Post Prandial Blood Sugar (PPBS)', mrp: 150, price: 99, params: ['Glucose, Post Prandial'], systems: ['diabetes'], conditions: ['diabetes'], tat: 4, description: 'Measures blood glucose two hours after a meal.' },
  { name: 'Insulin Fasting', mrp: 990, price: 690, params: ['Insulin, Fasting'], systems: ['diabetes', 'hormones'], conditions: ['diabetes', 'pcod'], fasting: 10, tat: 12, description: 'Helps detect insulin resistance and pre-diabetes.' },
  { name: 'TSH (Ultrasensitive)', mrp: 400, price: 249, params: ['TSH'], systems: ['thyroid'], conditions: ['thyroid-disorder'], tat: 6, description: 'The primary screening test for thyroid function.' },
  { name: 'Free T3, Free T4, TSH', mrp: 1050, price: 749, params: ['Free T3', 'Free T4', 'TSH (Ultrasensitive)'], systems: ['thyroid'], conditions: ['thyroid-disorder'], tat: 8, description: 'Unbound thyroid hormones — a more precise look at thyroid activity.' },
  { name: 'Anti TPO Antibodies', mrp: 1500, price: 1099, params: ['Anti-Thyroid Peroxidase Antibodies'], systems: ['thyroid', 'immunity'], conditions: ['thyroid-disorder'], tat: 24, description: "Detects autoimmune thyroid conditions such as Hashimoto's." },
  { name: 'Iron Profile', mrp: 1200, price: 749, params: IRON, systems: ['nutrition', 'blood'], conditions: ['fatigue'], tat: 12, description: 'Measures iron, its binding capacity and saturation to diagnose deficiency or overload.' },
  { name: 'Ferritin', mrp: 900, price: 599, params: ['Serum Ferritin'], systems: ['nutrition', 'blood'], conditions: ['fatigue'], tat: 12, description: 'Reflects your total body iron stores.' },
  { name: 'Calcium, Total', mrp: 300, price: 199, params: ['Serum Calcium'], systems: ['bone'], conditions: ['joint-pain'], tat: 6, description: 'Checks calcium levels important for bones, nerves and muscles.' },
  { name: 'Uric Acid', mrp: 300, price: 199, params: ['Serum Uric Acid'], systems: ['kidney', 'bone'], conditions: ['joint-pain'], tat: 6, description: 'High uric acid can lead to gout and kidney stones.' },
  { name: 'Rheumatoid Factor (RA)', mrp: 650, price: 449, params: ['Rheumatoid Factor, Quantitative'], systems: ['bone', 'immunity'], conditions: ['joint-pain'], tat: 12, description: 'Screens for rheumatoid arthritis and other autoimmune conditions.' },
  { name: 'Anti CCP', mrp: 1800, price: 1299, params: ['Anti-Cyclic Citrullinated Peptide'], systems: ['bone', 'immunity'], conditions: ['joint-pain'], tat: 24, description: 'A highly specific marker for early rheumatoid arthritis.' },
  { name: 'C-Reactive Protein (CRP)', mrp: 748, price: 499, params: ['CRP, Quantitative'], systems: ['immunity'], conditions: ['fever'], tat: 6, seasonal: true, description: 'A general marker of inflammation and infection in the body.' },
  { name: 'hs-CRP', mrp: 900, price: 599, params: ['High-sensitivity CRP'], systems: ['heart', 'immunity'], conditions: ['hypertension'], tat: 12, description: 'Detects low-grade inflammation linked to cardiovascular risk.' },
  { name: 'ESR', mrp: 200, price: 129, params: ['Erythrocyte Sedimentation Rate'], systems: ['blood', 'immunity'], conditions: ['fever', 'joint-pain'], tat: 6, description: 'A non-specific marker of inflammation.' },
  { name: 'Dengue NS1 Antigen', mrp: 1000, price: 599, params: ['Dengue NS1 Antigen'], systems: ['immunity'], conditions: ['fever'], tat: 6, seasonal: true, description: 'Detects dengue infection in the first 1–5 days of fever.' },
  { name: 'Dengue IgG & IgM (ELISA)', mrp: 1071, price: 899, params: ['Dengue IgG', 'Dengue IgM'], systems: ['immunity'], conditions: ['fever'], tat: 12, seasonal: true, description: 'Detects antibodies against dengue — useful after day 5 of fever.' },
  { name: 'Malarial Antigen (Rapid)', mrp: 732, price: 549, params: ['P. falciparum antigen', 'P. vivax antigen'], systems: ['immunity'], conditions: ['fever'], tat: 4, seasonal: true, description: 'Rapid detection of malaria parasites.' },
  { name: 'Widal Test (Slide)', mrp: 780, price: 299, params: ['S. Typhi O', 'S. Typhi H', 'S. Paratyphi AH', 'S. Paratyphi BH'], systems: ['immunity'], conditions: ['fever'], tat: 6, seasonal: true, description: 'Screens for typhoid fever.' },
  { name: 'Typhidot IgM', mrp: 920, price: 699, params: ['Salmonella Typhi IgM'], systems: ['immunity'], conditions: ['fever'], tat: 6, seasonal: true, description: 'Rapid detection of acute typhoid infection.' },
  { name: 'Platelet Count', mrp: 200, price: 149, params: ['Platelet count'], systems: ['blood'], conditions: ['fever'], tat: 4, seasonal: true, description: 'Monitors platelets — critical during dengue.' },
  { name: 'Immunoglobulin E (IgE)', mrp: 900, price: 649, params: ['Total IgE'], systems: ['immunity'], conditions: ['allergy'], tat: 12, description: 'Elevated IgE suggests allergies or asthma.' },
  { name: 'Absolute Eosinophil Count (AEC)', mrp: 250, price: 179, params: ['Absolute Eosinophil Count'], systems: ['blood', 'immunity'], conditions: ['allergy'], tat: 6, description: 'Raised in allergic conditions and parasitic infections.' },
  { name: 'Anti-Mullerian Hormone (AMH)', mrp: 2400, price: 1799, params: ['AMH'], systems: ['hormones'], conditions: ['pcod'], tat: 24, description: 'Estimates ovarian reserve — useful in fertility planning and PCOS.' },
  { name: 'Prolactin', mrp: 650, price: 449, params: ['Serum Prolactin'], systems: ['hormones'], conditions: ['pcod'], tat: 12, description: 'Assesses pituitary function, menstrual and fertility issues.' },
  { name: 'FSH & LH', mrp: 1100, price: 749, params: ['Follicle Stimulating Hormone', 'Luteinizing Hormone', 'LH/FSH ratio'], systems: ['hormones'], conditions: ['pcod'], tat: 12, description: 'Key reproductive hormones for fertility evaluation.' },
  { name: 'Testosterone, Total', mrp: 850, price: 599, params: ['Total Testosterone'], systems: ['hormones'], conditions: ['pcod'], tat: 12, description: 'Evaluates hormone balance in both men and women.' },
  { name: 'Beta HCG', mrp: 750, price: 549, params: ['Beta HCG, Quantitative'], systems: ['hormones'], tat: 8, description: 'Confirms and monitors pregnancy.' },
  { name: 'PSA, Total', mrp: 950, price: 699, params: ['Prostate Specific Antigen'], systems: ['cancer'], tat: 12, description: 'Prostate cancer screening for men above 50.' },
  { name: 'CA-125', mrp: 1400, price: 999, params: ['Cancer Antigen 125'], systems: ['cancer'], tat: 24, description: 'Ovarian cancer marker, also used in monitoring.' },
  { name: 'CEA', mrp: 1200, price: 849, params: ['Carcinoembryonic Antigen'], systems: ['cancer', 'gut'], tat: 24, description: 'A tumour marker used for colorectal cancer monitoring.' },
  { name: 'Amylase & Lipase', mrp: 1300, price: 899, params: ['Serum Amylase', 'Serum Lipase'], systems: ['gut'], tat: 12, description: 'Evaluates pancreatic health and digestion.' },
  { name: 'Stool Routine', mrp: 400, price: 249, params: ['Colour', 'Consistency', 'Mucus', 'Blood', 'Ova', 'Cysts', 'Pus cells', 'RBCs', 'Occult blood'], systems: ['gut'], samples: ['Stool'], tat: 12, description: 'Screens for digestive infections and parasites.' },
  { name: 'Homocysteine', mrp: 1400, price: 999, params: ['Homocysteine'], systems: ['heart', 'nutrition'], conditions: ['hypertension'], tat: 24, description: 'High levels are linked to heart disease and B-vitamin deficiency.' },
  { name: 'Troponin I (hs)', mrp: 1600, price: 1199, params: ['High-sensitivity Troponin I'], systems: ['heart'], tat: 4, description: 'A cardiac marker for heart muscle injury.' },
  { name: 'D-Dimer', mrp: 1500, price: 1099, params: ['D-Dimer, Quantitative'], systems: ['blood', 'heart'], tat: 8, description: 'Helps rule out abnormal blood clotting.' },
  { name: 'Prothrombin Time (PT/INR)', mrp: 600, price: 399, params: ['Prothrombin Time', 'Control', 'INR'], systems: ['blood', 'liver'], tat: 6, description: 'Measures how quickly your blood clots.' },
  { name: 'HBsAg', mrp: 600, price: 399, params: ['Hepatitis B Surface Antigen'], systems: ['liver', 'immunity'], tat: 8, description: 'Screens for Hepatitis B infection.' },
  { name: 'Urine Culture & Sensitivity', mrp: 1100, price: 799, params: ['Organism identification', 'Colony count', 'Antibiotic sensitivity'], systems: ['kidney', 'immunity'], conditions: ['fever'], samples: ['Urine'], tat: 72, description: 'Identifies the bacteria causing a urinary infection and the right antibiotic.' },
];

export const TESTS: CatalogItem[] = SEEDS.map((s, i) => {
  const params = s.params ?? [s.name];
  const slug = slugify(s.name);
  const fasting = s.fasting ?? 0;
  return {
    id: `t-${slug}`,
    slug,
    kind: 'test',
    name: s.name,
    description: s.description,
    mrp: s.mrp,
    price: s.price,
    parameterCount: params.length,
    groups: [{ name: s.name, parameters: params }],
    tatHours: s.tat ?? 12,
    samples: s.samples ?? ['Blood'],
    fastingHours: fasting,
    systems: s.systems,
    conditions: s.conditions ?? [],
    audience: [],
    whoShouldTake: [
      'Anyone with symptoms related to the ' + (s.systems[0] === 'diabetes' ? 'blood sugar' : s.systems[0]) + ' system',
      'People on a doctor-advised monitoring plan',
      'As part of an annual preventive check',
    ],
    preparation: fasting
      ? [`Fast for at least ${fasting} hours before sample collection`, 'Water is allowed', 'Take regular medicines after the sample unless advised otherwise']
      : ['No fasting required', 'Stay hydrated', 'Inform the eMedic about any medicines you take'],
    popular: s.popular,
    seasonal: s.seasonal,
    rating: 4.6 + ((i * 7) % 4) / 10,
    bookings: 1200 + ((i * 1373) % 9000),
  };
});
