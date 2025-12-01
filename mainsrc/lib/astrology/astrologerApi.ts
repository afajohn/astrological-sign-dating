import { withRetry } from '../utils/retry';
import { cacheTransitChart, getCachedTransitChart } from '../cache/transitChartCache';

/**
 * Configuration for Astrologer API
 * Set EXPO_PUBLIC_ASTROLOGER_API_URL in your environment
 * If not set, defaults to a placeholder that should be configured
 */
const ASTROLOGER_API_URL = process.env.EXPO_PUBLIC_ASTROLOGER_API_URL || 'https://api.astrologer-api.com';
const ASTROLOGER_API_KEY = process.env.EXPO_PUBLIC_ASTROLOGER_API_KEY; // Optional, if direct API uses Bearer/Api-Key
// RapidAPI support
const RAPIDAPI_KEY = process.env.EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_KEY; // Your RapidAPI key
const RAPIDAPI_HOST = process.env.EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_HOST; // e.g. 'astrologer-api.p.rapidapi.com'

export type BirthData = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  longitude: number;
  latitude: number;
  city?: string;
  nation?: string;
  timezone: string;
  name?: string;
  zodiac_type?: 'Tropic' | 'Sidereal';
  house_system?: string;
  perspective?: string;
};

export type TransitDate = {
  year: number;
  month: number;
  day: number;
};

export type TransitChartResponse = {
  subject: any; // Birth chart data
  transit: any; // Transit chart data
  aspects: Array<{
    name: string;
    planet1: string;
    planet2: string;
    angle: number;
    orb: number;
    aspect: string;
  }>;
  svg?: string;
};

// Build headers for both direct and RapidAPI usage
const buildHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  // If RapidAPI URL or RapidAPI env is configured, use RapidAPI headers
  const isRapidApiUrl = /\.rapidapi\.com$/i.test((ASTROLOGER_API_URL || '').replace(/^https?:\/\//, '').split('/')[0] || '');
  if ((RAPIDAPI_KEY && (RAPIDAPI_HOST || isRapidApiUrl)) || isRapidApiUrl) {
    const host = RAPIDAPI_HOST || (ASTROLOGER_API_URL.replace(/^https?:\/\//, '').split('/')[0]);
    if (!RAPIDAPI_KEY) {
      throw new Error('RapidAPI key missing. Set EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_KEY.');
    }
    headers['X-RapidAPI-Key'] = RAPIDAPI_KEY;
    headers['X-RapidAPI-Host'] = host;
    return headers;
  }

  // Direct API key
  if (ASTROLOGER_API_KEY) {
    headers['Authorization'] = `Bearer ${ASTROLOGER_API_KEY}`;
  }
  return headers;
};

export type BirthChartResponse = {
  subject: any;
  planets: Array<{
    name: string;
    position: number;
    sign: string;
    house: number;
  }>;
  houses: Array<{
    number: number;
    sign: string;
    cusp: number;
  }>;
  aspects: Array<{
    name: string;
    planet1: string;
    planet2: string;
    angle: number;
    orb: number;
    aspect: string;
  }>;
  svg?: string;
};

/**
 * Fetches a transit chart from Astrologer API
 * @param subject - Birth data for the subject
 * @param transitDate - Date to calculate transits for
 * @returns Transit chart response
 */
export const fetchTransitChart = async (
  subject: BirthData,
  transitDate: TransitDate,
  useCache: boolean = true,
): Promise<TransitChartResponse> => {
  // Check cache first
  if (useCache) {
    const cached = await getCachedTransitChart(subject, transitDate);
    if (cached) {
      console.log('Using cached transit chart for', transitDate);
      return cached;
    }
  }

  // If not in cache, fetch from API
  return withRetry(async () => {
    const headers = buildHeaders();

    const response = await fetch(`${ASTROLOGER_API_URL}/api/v4/transit-chart`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subject: {
          ...subject,
          zodiac_type: subject.zodiac_type || 'Tropic',
          house_system: subject.house_system || 'P',
          perspective: subject.perspective || 'Apparent Geocentric',
        },
        transit_date: transitDate,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Astrologer API error: ${response.status} - ${errorText}`);
    }

    const transitChart = await response.json();
    
    // Cache the result for future use
    if (useCache) {
      await cacheTransitChart(subject, transitDate, transitChart);
    }

    return transitChart;
  }, { maxRetries: 2 });
};

/**
 * Fetches a birth chart from Astrologer API
 * @param subject - Birth data for the subject
 * @returns Birth chart response
 */
export const fetchBirthChart = async (subject: BirthData): Promise<BirthChartResponse> => {
  return withRetry(async () => {
    const headers = buildHeaders();

    const response = await fetch(`${ASTROLOGER_API_URL}/api/v4/birth-chart`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subject: {
          ...subject,
          zodiac_type: subject.zodiac_type || 'Tropic',
          house_system: subject.house_system || 'P',
          perspective: subject.perspective || 'Apparent Geocentric',
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Astrologer API error: ${response.status} - ${errorText}`);
    }

    return await response.json();
  }, { maxRetries: 2 });
};

/**
 * Extract significant aspects from transit chart for quote generation
 */
export const extractSignificantAspects = (
  transitChart: TransitChartResponse,
  category?: string,
): Array<{
  planet1: string;
  planet2: string;
  aspect: string;
  orb: number;
  significance: 'high' | 'medium' | 'low';
}> => {
  if (!transitChart.aspects || !Array.isArray(transitChart.aspects)) {
    return [];
  }

  // Filter aspects by significance (tight orbs are more significant)
  const significantAspects = transitChart.aspects
    .filter((aspect) => {
      // Only include major aspects (conjunction, opposition, trine, square, sextile)
      const majorAspects = ['conjunction', 'opposition', 'trine', 'square', 'sextile'];
      return majorAspects.includes(aspect.aspect?.toLowerCase());
    })
    .map((aspect) => ({
      planet1: aspect.planet1,
      planet2: aspect.planet2,
      aspect: aspect.aspect,
      orb: Math.abs(aspect.orb || 0),
      significance: aspect.orb && Math.abs(aspect.orb) < 2 ? 'high' : 
                    aspect.orb && Math.abs(aspect.orb) < 5 ? 'medium' : 'low',
    }))
    .sort((a, b) => a.orb - b.orb); // Sort by orb (tighter = more significant

  return significantAspects.slice(0, 5); // Return top 5 most significant aspects
};

