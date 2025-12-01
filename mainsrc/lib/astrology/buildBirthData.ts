import { BirthData } from './astrologerApi';
import { getCountryDefaults, parseBirthDate } from '../utils/location';

/**
 * Build BirthData for Astrologer API from profile data
 * Uses default values for missing data (noon time, country capital coordinates)
 */
export const buildBirthDataFromProfile = (
  birthDate: string | null,
  country: string | null,
  firstName?: string | null,
): BirthData | null => {
  if (!birthDate || !country) return null;

  const parsed = parseBirthDate(birthDate);
  if (!parsed) return null;

  const countryDefaults = getCountryDefaults(country);

  return {
    year: parsed.year,
    month: parsed.month,
    day: parsed.day,
    hour: 12, // Default to noon if time not available
    minute: 0, // Default to 0 minutes
    longitude: countryDefaults.longitude,
    latitude: countryDefaults.latitude,
    city: countryDefaults.city,
    nation: countryDefaults.nation,
    timezone: countryDefaults.timezone,
    name: firstName || undefined,
    zodiac_type: 'Tropic',
    house_system: 'P', // Placidus
    perspective: 'Apparent Geocentric',
  };
};

