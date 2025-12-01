import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearExpiredTransitChartCache } from './transitChartCache';
import { clearExpiredQuoteCache } from './quoteCache';

/**
 * Initialize cache manager and perform cleanup
 * Call this on app startup
 */
export const initializeCache = async (): Promise<void> => {
  try {
    // Clear expired caches on app startup
    await Promise.all([
      clearExpiredTransitChartCache(),
      clearExpiredQuoteCache(),
    ]);
    console.log('Cache cleanup completed');
  } catch (error) {
    console.error('Failed to initialize cache:', error);
    // Don't throw - cache cleanup failure shouldn't break the app
  }
};

/**
 * Get cache statistics (for debugging/monitoring)
 */
export const getCacheStats = async (): Promise<{
  transitChartCount: number;
  quoteCount: number;
}> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const transitKeys = keys.filter((key) => key.startsWith('@astrology_cache:transit:'));
    const quoteKeys = keys.filter((key) => key.startsWith('@astrology_cache:quote:'));
    
    return {
      transitChartCount: transitKeys.length,
      quoteCount: quoteKeys.length,
    };
  } catch (error) {
    console.error('Failed to get cache stats:', error);
    return { transitChartCount: 0, quoteCount: 0 };
  }
};

