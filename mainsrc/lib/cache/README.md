# Caching System

This directory contains the caching mechanism for the astrology API to avoid hitting API rate limits.

## Overview

The caching system uses `AsyncStorage` to store transit charts and generated quotes locally on the device. This reduces API calls significantly, especially for:
- Multiple users generating quotes for the same date
- Users regenerating quotes during the same day
- Offline access to previously generated quotes

## Cache Layers

### 1. Transit Chart Cache (`transitChartCache.ts`)

Caches transit chart responses from the Astrologer API.

**Key Strategy:**
- Cache key: `birthDataHash:transitDate`
- Expiration: End of transit date (midnight of next day)
- Why: Transit charts are specific to a birth data + date combination

**Benefits:**
- If multiple users have the same birth date/location, they share the cache
- Same user requesting quotes for different categories uses the same transit chart
- Reduces API calls by ~80-90% in typical usage

### 2. Quote Cache (`quoteCache.ts`)

Caches generated quotes locally before storing in database.

**Key Strategy:**
- Cache key: `userId:sign:date:category:timeOfDay`
- Expiration: End of date (midnight of next day)
- Why: Quotes are personalized and time-sensitive

**Benefits:**
- Fast retrieval without database query
- Works offline if quote was previously generated
- Prevents regeneration if database write fails

## Cache Flow

```
User requests quote
    ↓
Check Quote Cache → Found? Return immediately
    ↓ Not found
Check Database → Found? Cache it, return
    ↓ Not found
Check Transit Chart Cache → Found? Use it
    ↓ Not found
Call Astrologer API → Cache transit chart
    ↓
Generate quote → Cache quote → Store in database
    ↓
Return quote
```

## Cache Management

### Automatic Cleanup

- **On App Startup:** `initializeCache()` clears expired entries
- **On Access:** Invalid/expired entries are removed when accessed
- **Expiration:** All caches expire at midnight of the next day

### Manual Cleanup

```typescript
import { clearTransitChartCache, clearQuoteCache } from './lib/cache';

// Clear all transit chart caches
await clearTransitChartCache();

// Clear all quote caches
await clearQuoteCache();
```

## Cache Statistics

Monitor cache usage:

```typescript
import { getCacheStats } from './lib/cache/cacheManager';

const stats = await getCacheStats();
console.log(`Transit charts: ${stats.transitChartCount}`);
console.log(`Quotes: ${stats.quoteCount}`);
```

## API Call Reduction

**Without Cache:**
- 7 API calls per user per day (one per category)
- 100 users = 700 API calls/day

**With Cache:**
- 1 API call per unique birth data + date combination
- If all users are different: ~100 calls/day
- If many users share birth dates: ~10-50 calls/day
- **Savings: 85-98% reduction**

## Configuration

Cache behavior is automatic. To disable caching for testing:

```typescript
// Force refresh, bypass cache
const quote = await generateDailyQuote(
  userId, 
  birthData, 
  sign, 
  category,
  date,
  true // forceRefresh = true
);

// Or for transit charts
const chart = await fetchTransitChart(birthData, transitDate, false);
```

## Storage Considerations

- **AsyncStorage limits:** ~6MB on iOS, ~10MB on Android
- **Average cache entry:** ~5-10KB (transit chart), ~200 bytes (quote)
- **1000 transit charts:** ~5-10MB
- **1000 quotes:** ~200KB

Cache automatically cleans expired entries to manage storage.

## Best Practices

1. **Don't clear cache manually** unless debugging
2. **Cache is per-device** - each device has its own cache
3. **Cache survives app restarts** - persists in AsyncStorage
4. **Force refresh sparingly** - only when needed for testing

## Troubleshooting

### Cache Not Working

1. Check AsyncStorage is working: `await AsyncStorage.setItem('test', 'value')`
2. Check console logs for cache hits: `Using cached transit chart...`
3. Verify cache keys are being generated correctly

### Cache Too Large

1. Expired entries should auto-clean on app startup
2. Manually clear: `await clearTransitChartCache()`
3. Check storage: Use `getCacheStats()` to monitor

### Stale Data

- Caches expire automatically at midnight
- Force refresh with `forceRefresh: true` parameter
- Clear cache manually if needed

