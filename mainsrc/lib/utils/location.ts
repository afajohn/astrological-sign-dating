/**
 * Default coordinates and timezone for supported countries
 */
export const getCountryDefaults = (country: string): {
  longitude: number;
  latitude: number;
  timezone: string;
  city: string;
  nation: string;
} => {
  const defaults: Record<string, { longitude: number; latitude: number; timezone: string; city: string; nation: string }> = {
    Philippines: {
      longitude: 120.9842,
      latitude: 14.5995,
      timezone: 'Asia/Manila',
      city: 'Manila',
      nation: 'PH',
    },
    Thailand: {
      longitude: 100.5018,
      latitude: 13.7563,
      timezone: 'Asia/Bangkok',
      city: 'Bangkok',
      nation: 'TH',
    },
  };

  return defaults[country] || defaults.Philippines;
};

/**
 * Parse birth date string to year, month, day
 */
export const parseBirthDate = (birthDate: string | null): { year: number; month: number; day: number } | null => {
  if (!birthDate) return null;
  
  const match = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  return {
    year: parseInt(match[1], 10),
    month: parseInt(match[2], 10),
    day: parseInt(match[3], 10),
  };
};

