import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PublicProfile } from '../profiles/api';

const HOTLIST_CACHE_PREFIX = '@astrodating:hotlist:';
const CACHE_VERSION = 1;
const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export type CachedHotlistItem = {
  profile: PublicProfile;
  photoUrl: string | null;
  compatibility: number;
};

type HotlistCacheEntry = {
  version: number;
  items: CachedHotlistItem[];
  updatedAt: string;
};

const buildStorageKey = (userId: string): string => `${HOTLIST_CACHE_PREFIX}${userId}`;

const isExpired = (updatedAt: string): boolean => {
  const ts = new Date(updatedAt).getTime();
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > CACHE_TTL_MS;
};

export const readHotlistCache = async (userId: string): Promise<CachedHotlistItem[] | null> => {
  try {
    const raw = await AsyncStorage.getItem(buildStorageKey(userId));
    if (!raw) return null;
    const entry = JSON.parse(raw) as HotlistCacheEntry;
    if (entry.version !== CACHE_VERSION || isExpired(entry.updatedAt)) {
      await AsyncStorage.removeItem(buildStorageKey(userId));
      return null;
    }
    return entry.items;
  } catch (error) {
    console.warn('Failed to read hotlist cache:', error);
    return null;
  }
};

export const writeHotlistCache = async (userId: string, items: CachedHotlistItem[]): Promise<void> => {
  try {
    const entry: HotlistCacheEntry = {
      version: CACHE_VERSION,
      items,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(buildStorageKey(userId), JSON.stringify(entry));
  } catch (error) {
    console.warn('Failed to write hotlist cache:', error);
  }
};

export const clearHotlistCache = async (userId: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(buildStorageKey(userId));
  } catch (error) {
    console.warn('Failed to clear hotlist cache:', error);
  }
};


