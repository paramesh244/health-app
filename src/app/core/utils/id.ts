export const uid = (prefix = '') =>
  prefix + Math.random().toString(36).slice(2, 8).toUpperCase() + Date.now().toString(36).slice(-2).toUpperCase();

export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Parses yyyy-mm-dd as a local date (not UTC). */
export const fromIsoDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
