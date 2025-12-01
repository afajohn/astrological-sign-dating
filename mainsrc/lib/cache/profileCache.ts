import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILE_CACHE_PREFIX = '@astrodating:profile:';
const PROFILE_URL_CACHE_PREFIX = '@astrodating:profile_url:';
const CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours
const URL_CACHE_EXPIRY_MS = 6 * 60 * 60 * 1000; // 6 hours (signed URLs expire)

interface CachedProfile {
  data: any;
  timestamp: number;
}

interface CachedUrl {
  url: string;
  timestamp: number;
}

/**
 * Cache profile data
 */
export const cacheProfile = async (profileId: string, profileData: any): Promise<void> => {
  try {
    const cacheKey = `${PROFILE_CACHE_PREFIX}${profileId}`;
    const cached: CachedProfile = {
      data: profileData,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cached));
  } catch (error) {
    console.error('Failed to cache profile:', error);
  }
};

/**
 * Get cached profile data
 */
export const getCachedProfile = async (profileId: string): Promise<any | null> => {
  try {
    const cacheKey = `${PROFILE_CACHE_PREFIX}${profileId}`;
    const cachedStr = await AsyncStorage.getItem(cacheKey);
    if (!cachedStr) return null;

    const cached: CachedProfile = JSON.parse(cachedStr);
    const age = Date.now() - cached.timestamp;

    if (age > CACHE_EXPIRY_MS) {
      await AsyncStorage.removeItem(cacheKey);
      return null;
    }

    return cached.data;
  } catch (error) {
    console.error('Failed to get cached profile:', error);
    return null;
  }
};

/**
 * Cache signed URL for profile photo
 */
export const cacheProfileUrl = async (photoPath: string, url: string): Promise<void> => {
  try {
    const cacheKey = `${PROFILE_URL_CACHE_PREFIX}${photoPath}`;
    const cached: CachedUrl = {
      url,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cached));
  } catch (error) {
    console.error('Failed to cache profile URL:', error);
  }
};

/**
 * Get cached signed URL for profile photo
 */
export const getCachedProfileUrl = async (photoPath: string): Promise<string | null> => {
  try {
    const cacheKey = `${PROFILE_URL_CACHE_PREFIX}${photoPath}`;
    const cachedStr = await AsyncStorage.getItem(cacheKey);
    if (!cachedStr) return null;

    const cached: CachedUrl = JSON.parse(cachedStr);
    const age = Date.now() - cached.timestamp;

    if (age > URL_CACHE_EXPIRY_MS) {
      await AsyncStorage.removeItem(cacheKey);
      return null;
    }

    return cached.url;
  } catch (error) {
    console.error('Failed to get cached profile URL:', error);
    return null;
  }
};

/**
 * Cache card stack data
 */
export const CARD_STACK_CACHE_KEY = '@astrodating:card_stack';

export const cacheCardStack = async (cardStack: any[]): Promise<void> => {
  try {
    const cached = {
      data: cardStack,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(CARD_STACK_CACHE_KEY, JSON.stringify(cached));
  } catch (error) {
    console.error('Failed to cache card stack:', error);
  }
};

export const getCachedCardStack = async (): Promise<any[] | null> => {
  try {
    const cachedStr = await AsyncStorage.getItem(CARD_STACK_CACHE_KEY);
    if (!cachedStr) return null;

    const cached = JSON.parse(cachedStr);
    const age = Date.now() - cached.timestamp;
    const CARD_STACK_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes

    if (age > CARD_STACK_EXPIRY_MS) {
      await AsyncStorage.removeItem(CARD_STACK_CACHE_KEY);
      return null;
    }

    return cached.data;
  } catch (error) {
    console.error('Failed to get cached card stack:', error);
    return null;
  }
};

/**
 * Clear all profile caches
 */
export const clearProfileCache = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const profileKeys = keys.filter(
      (key) =>
        key.startsWith(PROFILE_CACHE_PREFIX) || key.startsWith(PROFILE_URL_CACHE_PREFIX)
    );
    await AsyncStorage.multiRemove(profileKeys);
  } catch (error) {
    console.error('Failed to clear profile cache:', error);
  }
};

export const invalidateProfileCache = async (profileId: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(`${PROFILE_CACHE_PREFIX}${profileId}`);
  } catch (error) {
    console.error('Failed to invalidate profile cache:', error);
  }
};

