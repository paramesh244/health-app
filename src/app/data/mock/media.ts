/**
 * Every photo used by the app. Swap an `id` (Unsplash photo id) or point `src`
 * at your own CDN to replace imagery without touching components.
 */
export interface Photo {
  id: string;
  alt: string;
  /** CSS object-position focal point. */
  focus?: string;
}

const p = (id: string, alt: string, focus?: string): Photo => ({ id, alt, focus });

export const MEDIA = {
  hero: p('1622253692010-333f2da6031d', 'A smiling eMedic in blue scrubs with a stethoscope', '50% 18%'),
  audience: {
    women: p('1590650153855-d9e808231d41', 'A smiling woman in a coral top', '62% 30%'),
    men: p('1507003211169-0a1dd7228f2d', 'A smiling man in a white t-shirt', '50% 25%'),
    seniors: p('1566616213894-2d4e1baee5d8', 'A cheerful senior woman', '55% 30%'),
    kids: p('1503454537195-1dcabb73ffb9', 'A laughing young girl', '45% 30%'),
  },
  lab: p('1527613426441-4da17471b66d', 'A lab technician examining a sample in a clean diagnostics lab', '45% 35%'),
  sample: p('1614935151651-0bea6508db6b', 'A lab technician pipetting blood samples', '40% 50%'),
  centre: p('1581093450021-4a7360e9a6b5', 'Specialists at work in a bright, modern diagnostics centre', '75% 40%'),
  people: [
    p('1494790108377-be9c29b29330', 'Portrait of Ananya'),
    p('1500648767791-00dcc994a43e', 'Portrait of Rohit'),
    p('1531123897727-8f129e1688ce', 'Portrait of Meera'),
    p('1506794778202-cad84cf45f1d', 'Portrait of Vikram'),
    p('1607746882042-944635dfe10e', 'Portrait of Sana'),
    p('1599566150163-29194dcaad36', 'Portrait of Karthik'),
  ],
} as const;
