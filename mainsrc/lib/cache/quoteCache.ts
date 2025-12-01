import AsyncStorage from '@react-native-async-storage/async-storage';
import { QuoteCategory, TimeOfDay } from '../astrology/quoteGenerator';

const CACHE_PREFIX = '@astrology_cache:quote:';
const CACHE_EXPIRY_HOURS = 24; // Quotes are valid for the day they were generated

interface CachedQuote {
  content: string;
  category: QuoteCategory;
  timeOfDay: TimeOfDay;
  sign: string;
  date: string; // YYYY-MM-DD
  cachedAt: number; // timestamp
  expiresAt: number; // timestamp when cache expires
}

/**
 * Generate cache key for a quote
 */
const getQuoteCacheKey = (
  userId: string | null,
  sign: string,
  date: string,
  category: QuoteCategory,
  timeOfDay: TimeOfDay,
): string => {
  const userPrefix = userId ? `user:${userId}:` : 'public:';
  return `${CACHE_PREFIX}${userPrefix}${sign}:${date}:${category}:${timeOfDay}`;
};

/**
 * Check if cached quote is still valid
 */
const isQuoteCacheValid = (cached: CachedQuote): boolean => {
  const now = Date.now();
  return cached.expiresAt > now;
};

/**
 * Store generated quote in cache (before storing in database)
 * This helps avoid regenerating the same quote if database write fails
 */
export const cacheQuote = async (
  userId: string | null,
  sign: string,
  date: string,
  category: QuoteCategory,
  timeOfDay: TimeOfDay,
  content: string,
): Promise<void> => {
  try {
    const cacheKey = getQuoteCacheKey(userId, sign, date, category, timeOfDay);
    const now = Date.now();
    
    // Expire at end of date (midnight of next day)
    const expiryDate = new Date(date);
    expiryDate.setDate(expiryDate.getDate() + 1);
    expiryDate.setHours(0, 0, 0, 0);
    
    const cached: CachedQuote = {
      content,
      category,
      timeOfDay,
      sign,
      date,
      cachedAt: now,
      expiresAt: expiryDate.getTime(),
    };

    await AsyncStorage.setItem(cacheKey, JSON.stringify(cached));
  } catch (error) {
    console.error('Failed to cache quote:', error);
    // Don't throw - caching failure shouldn't break the app
  }
};

/**
 * Retrieve quote from cache if available and valid
 */
export const getCachedQuote = async (
  userId: string | null,
  sign: string,
  date: string,
  category: QuoteCategory,
  timeOfDay: TimeOfDay,
): Promise<string | null> => {
  try {
    const cacheKey = getQuoteCacheKey(userId, sign, date, category, timeOfDay);
    const cachedStr = await AsyncStorage.getItem(cacheKey);
    
    if (!cachedStr) {
      return null;
    }

    const cached: CachedQuote = JSON.parse(cachedStr);

    // Validate cache
    if (!isQuoteCacheValid(cached)) {
      // Remove expired cache
      await AsyncStorage.removeItem(cacheKey);
      return null;
    }

    // Verify the cached quote matches our request
    if (
      cached.sign !== sign ||
      cached.date !== date ||
      cached.category !== category ||
      cached.timeOfDay !== timeOfDay
    ) {
      return null;
    }

    return cached.content;
  } catch (error) {
    console.error('Failed to retrieve cached quote:', error);
    return null;
  }
};

/**
 * Clear all quote caches
 */
export const clearQuoteCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
    await AsyncStorage.multiRemove(cacheKeys);
  } catch (error) {
    console.error('Failed to clear quote cache:', error);
  }
};

/**
 * Clear expired quote caches
 */
export const clearExpiredQuoteCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter((key) => key.startsWith(CACHE_PREFIX));
    
    const expiredKeys: string[] = [];
    
    for (const cacheKey of cacheKeys) {
      try {
        const cachedStr = await AsyncStorage.getItem(cacheKey);
        if (cachedStr) {
          const cached: CachedQuote = JSON.parse(cachedStr);
          if (!isQuoteCacheValid(cached)) {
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
    console.error('Failed to clear expired quote cache:', error);
  }
};

