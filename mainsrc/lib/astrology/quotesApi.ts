import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';
import { QuoteCategory, TimeOfDay } from './quoteGenerator';

export type AstrologyQuote = {
  id: string;
  user_id: string | null;
  content: string;
  category: QuoteCategory;
  time_of_day: TimeOfDay;
  sign: string;
  generated_at: string;
  created_at: string;
  date: string; // YYYY-MM-DD
  astrology_system: 'western' | 'chinese' | 'vedic';
};

/**
 * Stores a generated quote in the database
 */
export const storeQuote = async (
  userId: string | null,
  quote: {
    content: string;
    category: QuoteCategory;
    time_of_day: TimeOfDay;
    sign: string;
    astrology_system: 'western' | 'chinese' | 'vedic';
    date: string; // YYYY-MM-DD
  },
): Promise<AstrologyQuote> => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('astrology_quotes')
      .insert({
        user_id: userId,
        content: quote.content,
        category: quote.category,
        time_of_day: quote.time_of_day,
        sign: quote.sign,
        astrology_system: quote.astrology_system,
        date: quote.date,
      })
      .select()
      .single();

    if (error) {
      // If duplicate, fetch existing quote
      if (error.code === '23505') {
        const existing = await fetchQuote(
          userId,
          quote.astrology_system,
          quote.date,
          quote.category,
          quote.time_of_day,
          quote.sign,
        );
        if (existing) return existing;
      }
      throw error;
    }

    return data as AstrologyQuote;
  });
};

/**
 * Fetches a quote for a user
 */
export const fetchQuote = async (
  userId: string | null,
  astrologySystem: 'western' | 'chinese' | 'vedic',
  date: string,
  category?: QuoteCategory,
  timeOfDay?: TimeOfDay,
  sign?: string,
): Promise<AstrologyQuote | null> => {
  return withRetry(async () => {
    let query = supabase
      .from('astrology_quotes')
      .select('*')
      .eq('user_id', userId)
      .eq('astrology_system', astrologySystem)
      .eq('date', date);

    if (category) {
      query = query.eq('category', category);
    }
    if (timeOfDay) {
      query = query.eq('time_of_day', timeOfDay);
    }
    if (sign) {
      query = query.eq('sign', sign);
    }

    const { data, error } = await query.order('created_at', { ascending: false }).limit(1).maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    return (data as AstrologyQuote) ?? null;
  });
};

/**
 * Fetches quotes for a date range
 */
export const fetchQuotesForDateRange = async (
  userId: string | null,
  astrologySystem: 'western' | 'chinese' | 'vedic',
  startDate: string,
  endDate: string,
  category?: QuoteCategory,
): Promise<AstrologyQuote[]> => {
  return withRetry(async () => {
    let query = supabase
      .from('astrology_quotes')
      .select('*')
      .eq('user_id', userId)
      .eq('astrology_system', astrologySystem)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return (data as AstrologyQuote[]) ?? [];
  });
};

