import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getEnvStrict = (key: string): string => {
  const value = process.env[key];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required env: ${key}`);
  }
  return value;
};

const supabaseUrl = getEnvStrict('EXPO_PUBLIC_SUPABASE_URL');
const supabaseAnonKey = getEnvStrict('EXPO_PUBLIC_SUPABASE_ANON_KEY');


export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});