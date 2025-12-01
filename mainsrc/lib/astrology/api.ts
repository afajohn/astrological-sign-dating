import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export type AstrologyDescription = {
  id: string;
  astrology_system: 'western' | 'chinese' | 'vedic';
  sign_name: string;
  description: string;
  word_count: number;
  created_at: string;
  updated_at: string;
};

/**
 * Fetches astrology description for a specific sign and system
 * @param system - The astrology system ('western', 'chinese', or 'vedic')
 * @param signName - The name of the zodiac sign
 * @returns The astrology description or null if not found
 */
export const fetchAstrologyDescription = async (
  system: 'western' | 'chinese' | 'vedic',
  signName: string,
): Promise<AstrologyDescription | null> => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('astrology_descriptions')
      .select('*')
      .eq('astrology_system', system)
      .eq('sign_name', signName)
      .maybeSingle();
    
    if (error && error.code !== 'PGRST116') {
      throw error;
    }
    return (data as AstrologyDescription) ?? null;
  });
};

/**
 * Fetches multiple astrology descriptions for a system
 * @param system - The astrology system
 * @returns Array of astrology descriptions
 */
export const fetchAstrologyDescriptions = async (
  system: 'western' | 'chinese' | 'vedic',
): Promise<AstrologyDescription[]> => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('astrology_descriptions')
      .select('*')
      .eq('astrology_system', system)
      .order('sign_name');
    
    if (error) {
      throw error;
    }
    return (data as AstrologyDescription[]) ?? [];
  });
};

