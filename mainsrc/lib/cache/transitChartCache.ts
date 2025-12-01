import AsyncStorage from '@react-native-async-storage/async-storage';
import { TransitChartResponse } from '../astrology/astrologerApi';
import { BirthData } from '../astrology/astrologerApi';
import { TransitDate } from '../astrology/astrologerApi';

const CACHE_PREFIX = '@astrology_cache:transit:';
const CACHE_EXPIRY_HOURS = 24; // Transit charts are valid for the entire day

interface CachedTransitChart {
  data: TransitChartResponse;
  cachedAt: number; // timestamp
  transitDate: TransitDate;
  birthDataHash: string; // hash of birth data to identify unique requests
  expiresAt: number; // timestamp when cache expires
}

/**
 * Generate a hash from birth data for cache key
 */
const hashBirthData = (birthData: BirthData): string => {
  // Simple hash combining key fields
  const key = `${birthData.year}-${birthData.month}-${birthData.day}-${birthData.hour}-${birthData.minute}-${birthData.longitude.toFixed(4)}-${birthData.latitude.toFixed(4)}`;
  return key.replace(/[^a-zA-Z0-9-]/g, '-');
};

/**
 * Generate cache key for a transit chart request
 */
const getCacheKey = (birthData: BirthData, transitDate: TransitDate): string => {
  const birthHash = hashBirthData(birthData);
  const dateKey = `${transitDate.year}-${transitDate.month}-${transitDate.day}`;
  return `${CACHE_PREFIX}${birthHash}:${dateKey}`;
};

/**
 * Check if cached data is still valid
 */
const isCacheValid = (cached: CachedTransitChart): boolean => {
  const now = Date.now();
  // Cache is valid if:
  // 1. Not expired yet
  // 2. Transit date matches (for same day, cache should be valid)
  return cached.expiresAt > now;
};

/**
 * Store transit chart in cache
 */
export const cacheTransitChart = async (
  birthData: BirthData,
  transitDate: TransitDate,
  transitChart: TransitChartResponse,
): Promise<void> => {
  try {
    const cacheKey = getCacheKey(birthData, transitDate);
    const now = Date.now();
    
    // Expire at end of transit date (midnight of next day)
    const expiryDate = new Date(transitDate.year, transitDate.month - 1, transitDate.day);
    expiryDate.setDate(expiryDate.getDate() + 1);
    expiryDate.setHours(0, 0, 0, 0);
    
    const cached: CachedTransitChart = {
      data: transitChart,
      cachedAt: now,
      transitDate,
      birthDataHash: hashBirthData(birthData),
      expiresAt: expiryDate.getTime(),
    };

    await AsyncStorage.setItem(cacheKey, JSON.stringify(cached));
  } catch (error) {
    console.error('Failed to cache transit chart:', error);
    // Don't throw - caching failure shouldn't break the app
  }
};

/**
 * Retrieve transit chart from cache if available and valid
 */
export const getCachedTransitChart = async (
  birthData: BirthData,
  transitDate: TransitDate,
): Promise<TransitChartResponse | null> => {
  try {
    const cacheKey = getCacheKey(birthData, transitDate);
    const cachedStr = await AsyncStorage.getItem(cacheKey);
    
    if (!cachedStr) {
      return null;
    }

    const cached: CachedTransitChart = JSON.parse(cachedStr);

    // Validate cache
    if (!isCacheValid(cached)) {
      // Remove expired cache
      await AsyncStorage.removeItem(cacheKey);
      return null;
    }

    // Verify the cached data matches our request
    const birthHash = hashBirthData(birthData);
    if (cached.birthDataHash !== birthHash) {
      return null;
    }

    if (
      cached.transitDate.year !== transitDate.year ||
      cached.transitDate.month !== transitDate.month ||
      cached.transitDate.day !== transitDate.day
    ) {
      return null;
    }

    return cached.data;
  } catch (error) {
    console.error('Failed to retrieve cached transit chart:', error);
    return null;
  }
};

/**
 * Clear all transit chart caches (useful for testing or forced refresh)
 */
export const clearTransitChartCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
    await AsyncStorage.multiRemove(cacheKeys);
  } catch (error) {
    console.error('Failed to clear transit chart cache:', error);
  }
};

/**
 * Clear expired caches (cleanup utility)
 */
export const clearExpiredTransitChartCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
    
    const expiredKeys: string[] = [];
    
    for (const cacheKey of cacheKeys) {
      try {
        const cachedStr = await AsyncStorage.getItem(cacheKey);
        if (cachedStr) {
          const cached: CachedTransitChart = JSON.parse(cachedStr);
          if (!isCacheValid(cached)) {
            expiredKeys.push(cacheKey);
          }
        }
      } catch (e) {
        // If parsing fails, remove the key
        expiredKeys.push(cacheKey);
      }
    }

    if (expiredKeys.length > 0) {
      await AsyncStorage.multiRemove(expiredKeys);
    }
  } catch (error) {
    console.error('Failed to clear expired transit chart cache:', error);
  }
};

