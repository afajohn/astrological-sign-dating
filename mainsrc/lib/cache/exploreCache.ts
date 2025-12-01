import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ExploreCard, ExploreFilters } from '../explore/types';

const EXPLORE_CACHE_PREFIX = '@astrodating:explore:deck:';
const CACHE_VERSION = 1;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

type ExploreDeckCache = {
  version: number;
  filtersKey: string;
  cards: ExploreCard[];
  page: number;
  hasMore: boolean;
  updatedAt: string; // ISO timestamp
};

const buildFiltersKey = (filters: ExploreFilters): string => {
  return `${filters.country}|${filters.seeking}|${filters.ageRange}`;
};

const buildStorageKey = (userId: string, filtersKey: string): string => {
  return `${EXPLORE_CACHE_PREFIX}${userId}:${filtersKey}`;
};

const isExpired = (updatedAt: string): boolean => {
  const updated = new Date(updatedAt).getTime();
  if (Number.isNaN(updated)) return true;
  return Date.now() - updated > CACHE_TTL_MS;
};

export const readExploreDeckCache = async (
  userId: string,
  filters: ExploreFilters,
): Promise<ExploreDeckCache | null> => {
  try {
    const filtersKey = buildFiltersKey(filters);
    const storageKey = buildStorageKey(userId, filtersKey);
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as ExploreDeckCache;
    if (parsed.version !== CACHE_VERSION) {
      await AsyncStorage.removeItem(storageKey);
      return null;
    }
    if (parsed.filtersKey !== filtersKey) {
      await AsyncStorage.removeItem(storageKey);
      return null;
    }
    if (isExpired(parsed.updatedAt)) {
      await AsyncStorage.removeItem(storageKey);
      return null;
    }

    return parsed;
  } catch (error) {
    console.warn('Failed to read explore cache:', error);
    return null;
  }
};

export const writeExploreDeckCache = async (
  userId: string,
  filters: ExploreFilters,
  data: { cards: ExploreCard[]; page: number; hasMore: boolean },
): Promise<void> => {
  try {
    const filtersKey = buildFiltersKey(filters);
    const storageKey = buildStorageKey(userId, filtersKey);
    const payload: ExploreDeckCache = {
      version: CACHE_VERSION,
      filtersKey,
      cards: data.cards,
      page: data.page,
      hasMore: data.hasMore,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(storageKey, JSON.stringify(payload));
  } catch (error) {
    console.warn('Failed to write explore cache:', error);
  }
};

export const clearExploreDeckCache = async (userId: string): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const toRemove = keys.filter((key) => key.startsWith(`${EXPLORE_CACHE_PREFIX}${userId}:`));
    if (toRemove.length > 0) {
      await AsyncStorage.multiRemove(toRemove);
    }
  } catch (error) {
    console.warn('Failed to clear explore cache:', error);
  }
};


