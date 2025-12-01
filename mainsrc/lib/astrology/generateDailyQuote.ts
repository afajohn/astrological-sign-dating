import { fetchTransitChart, BirthData } from './astrologerApi';
import { generateQuote, getTimeOfDay, QuoteCategory } from './quoteGenerator';
import { storeQuote, fetchQuote } from './quotesApi';
import { getCachedQuote, cacheQuote } from '../cache/quoteCache';

/**
 * Main function to generate and store a daily quote for a user
 */
export const generateDailyQuote = async (
  userId: string | null,
  birthData: BirthData,
  sign: string,
  category: QuoteCategory,
  date?: string,
  forceRefresh: boolean = false,
): Promise<string> => {
  // Use today's date if not provided
  const targetDate = date || new Date().toISOString().split('T')[0];
  const [year, month, day] = targetDate.split('-').map(Number);
  const transitDate = { year, month, day };
  const timeOfDay = getTimeOfDay();

  // Check cache first (before database)
  if (!forceRefresh) {
    const cachedQuote = await getCachedQuote(userId, sign, targetDate, category, timeOfDay);
    if (cachedQuote) {
      console.log('Using cached quote for', category);
      return cachedQuote;
    }

    // Check database
    const existingQuote = await fetchQuote(
      userId,
      'western',
      targetDate,
      category,
      timeOfDay,
      sign,
    );

    if (existingQuote) {
      // Cache it for future use
      await cacheQuote(userId, sign, targetDate, category, timeOfDay, existingQuote.content);
      return existingQuote.content;
    }
  }

  // Fetch transit chart from Astrologer API (with cache)
  const transitChart = await fetchTransitChart(birthData, transitDate, !forceRefresh);

  // Generate quote
  const quoteContent = generateQuote(transitChart, category, timeOfDay, sign);

  // Cache the generated quote
  await cacheQuote(userId, sign, targetDate, category, timeOfDay, quoteContent);

  // Store quote in database
  try {
    await storeQuote(userId, {
      content: quoteContent,
      category,
      time_of_day: timeOfDay,
      sign,
      astrology_system: 'western',
      date: targetDate,
    });
  } catch (e) {
    console.error('Failed to store quote in database, but cached locally:', e);
    // Quote is cached, so we can still return it even if DB write fails
  }

  return quoteContent;
};

/**
 * Generates quotes for all categories for a user
 */
export const generateAllDailyQuotes = async (
  userId: string | null,
  birthData: BirthData,
  sign: string,
  date?: string,
): Promise<Record<QuoteCategory, string>> => {
  const categories: QuoteCategory[] = [
    'life',
    'career',
    'heartbreak',
    'finances',
    'losses',
    'health',
    'motivation',
  ];

  const quotes: Partial<Record<QuoteCategory, string>> = {};

  // Generate quotes for each category
  for (const category of categories) {
    try {
      quotes[category] = await generateDailyQuote(userId, birthData, sign, category, date);
    } catch (error) {
      console.error(`Failed to generate quote for category ${category}:`, error);
      quotes[category] = `Daily guidance for ${category} will be available soon.`;
    }
  }

  return quotes as Record<QuoteCategory, string>;
};

