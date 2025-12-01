import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '@supabase/supabase-js';

const ONBOARDING_COMPLETE_KEY = '@astrodating:onboarding_complete';

/**
 * Check if user's email is verified
 */
export const isEmailVerified = (user: User | null): boolean => {
  if (!user) return false;
  // In Supabase, email_confirmed_at is set when email is verified
  return user.email_confirmed_at !== null && user.email_confirmed_at !== undefined;
};

/**
 * Check if user has completed onboarding
 */
export const hasCompletedOnboarding = async (userId?: string): Promise<boolean> => {
  try {
    // Use user-specific key if userId is provided
    const key = userId ? `${ONBOARDING_COMPLETE_KEY}:${userId}` : ONBOARDING_COMPLETE_KEY;
    const value = await AsyncStorage.getItem(key);
    return value === 'true';
  } catch (error) {
    console.error('Failed to check onboarding status:', error);
    return false;
  }
};

/**
 * Mark onboarding as completed for a specific user
 */
export const markOnboardingComplete = async (userId: string): Promise<void> => {
  try {
    const key = `${ONBOARDING_COMPLETE_KEY}:${userId}`;
    await AsyncStorage.setItem(key, 'true');
  } catch (error) {
    console.error('Failed to mark onboarding complete:', error);
  }
};

/**
 * Reset onboarding for a specific user (useful for testing)
 */
export const resetOnboarding = async (userId: string): Promise<void> => {
  try {
    const key = `${ONBOARDING_COMPLETE_KEY}:${userId}`;
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error('Failed to reset onboarding:', error);
  }
};

