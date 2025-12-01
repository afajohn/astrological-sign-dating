import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export type DailyCacheType = 'horoscope' | 'quote' | 'insight';

type FetchDailyCacheParams = {
  sign: string | null | undefined;
  type: DailyCacheType;
  date?: string;
};

const getTodayIsoDate = (): string => {
  return new Date().toISOString().split('T')[0];
};

const normalizeSign = (sign: string): string => {
  if (!sign) {
    return '';
  }
  const trimmed = sign.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

const GUIDANCE_CACHE_PREFIX = 'daily-guidance';

type GuidanceCacheEntry = {
  content: string;
  date: string;
  cachedAt: string;
};

const buildCacheKey = (sign: string, date: string): string => {
  return `${GUIDANCE_CACHE_PREFIX}:${normalizeSign(sign)}:${date}`;
};

export const fetchDailyCacheEntry = async ({ sign, type, date }: FetchDailyCacheParams): Promise<string | null> => {
  if (!sign) {
    return null;
  }

  const targetDate = date ?? getTodayIsoDate();
  const normalizedSign = normalizeSign(sign);

  return withRetry(async () => {
    const { data, error } = await supabase
      .from('astrology_daily_cache')
      .select('content')
      .eq('sign', normalizedSign)
      .eq('type', type)
      .eq('date', targetDate)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (!data) {
      return null;
    }

    return (data as { content?: string | null }).content ?? null;
  });
};

export const getDailyGuidanceForSign = async (sign: string | null | undefined, date?: string): Promise<string | null> => {
  return fetchDailyCacheEntry({
    sign: sign ?? null,
    date,
    type: 'horoscope',
  });
};

export const readGuidanceFromDevice = async (sign: string, date: string): Promise<string | null> => {
  try {
    const key = buildCacheKey(sign, date);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuidanceCacheEntry;
    if (parsed.date !== date || typeof parsed.content !== 'string') {
      return null;
    }
    return parsed.content;
  } catch (error) {
    console.warn('Failed to read guidance cache:', error);
    return null;
  }
};

export const writeGuidanceToDevice = async (sign: string, date: string, content: string): Promise<void> => {
  try {
    const key = buildCacheKey(sign, date);
    const entry: GuidanceCacheEntry = {
      content,
      date,
      cachedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
  } catch (error) {
    console.warn('Failed to persist guidance cache:', error);
  }
};


