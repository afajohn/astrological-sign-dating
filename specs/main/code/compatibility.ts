export type SunSign =
  | 'Aries'
  | 'Taurus'
  | 'Gemini'
  | 'Cancer'
  | 'Leo'
  | 'Virgo'
  | 'Libra'
  | 'Scorpio'
  | 'Sagittarius'
  | 'Capricorn'
  | 'Aquarius'
  | 'Pisces';

const SUN_SIGNS: SunSign[] = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

// 12x12 baseline matrix; values in range 0..3
// Order matches SUN_SIGNS above
const MATRIX: number[][] = [
  // Ari Tau Gem Can Leo Vir Lib Sco Sag Cap Aqu Pis
  [1, 1, 2, 0, 3, 1, 2, 0, 3, 0, 2, 1], // Aries
  [1, 1, 1, 2, 1, 3, 1, 2, 1, 3, 1, 2], // Taurus
  [2, 1, 1, 1, 2, 1, 3, 0, 2, 0, 3, 1], // Gemini
  [0, 2, 1, 1, 2, 2, 1, 3, 1, 2, 0, 3], // Cancer
  [3, 1, 2, 2, 1, 0, 2, 0, 3, 0, 2, 1], // Leo
  [1, 3, 1, 2, 0, 1, 1, 2, 1, 3, 1, 2], // Virgo
  [2, 1, 3, 1, 2, 1, 1, 0, 2, 0, 3, 1], // Libra
  [0, 2, 0, 3, 0, 2, 0, 1, 1, 2, 0, 3], // Scorpio
  [3, 1, 2, 1, 3, 1, 2, 1, 1, 0, 2, 1], // Sagittarius
  [0, 3, 0, 2, 0, 3, 0, 2, 0, 1, 1, 2], // Capricorn
  [2, 1, 3, 0, 2, 1, 3, 0, 2, 1, 1, 1], // Aquarius
  [1, 2, 1, 3, 1, 2, 1, 3, 1, 2, 1, 1], // Pisces
];

const clamp = (value: number, min: number, max: number): number => {
  if (value < min) return min;
  if (value > max) return max;
  return value;
};

export const isValidSunSign = (sign: string): sign is SunSign => {
  return SUN_SIGNS.includes(sign as SunSign);
};

export const computeSunCompatibility = (a: SunSign, b: SunSign): number => {
  const i = SUN_SIGNS.indexOf(a);
  const j = SUN_SIGNS.indexOf(b);
  return MATRIX[i][j];
};

export const normalizeTo100 = (score0to3: number): number => {
  const s = clamp(score0to3, 0, 3);
  // Map 0..3 to 0..100
  return Math.round((s / 3) * 100);
};

export const getSunCompatibilityPercent = (a: string, b: string): number => {
  if (!isValidSunSign(a) || !isValidSunSign(b)) {
    // Neutral fallback per test plan
    return normalizeTo100(1);
  }
  return normalizeTo100(computeSunCompatibility(a, b));
};

export const SunSigns = SUN_SIGNS;

