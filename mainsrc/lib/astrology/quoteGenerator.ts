import { TransitChartResponse, extractSignificantAspects } from './astrologerApi';

export type QuoteCategory = 'life' | 'career' | 'heartbreak' | 'finances' | 'losses' | 'health' | 'motivation';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening';

/**
 * Maps planets and aspects to quote categories
 */
const getCategoryFromAspect = (
  planet1: string,
  planet2: string,
  aspect: string,
): QuoteCategory | null => {
  const planets = [planet1.toLowerCase(), planet2.toLowerCase()];
  
  // Career-related planets/aspects
  if (planets.includes('saturn') || planets.includes('mercury')) {
    return 'career';
  }
  
  // Love/relationships
  if (planets.includes('venus') || planets.includes('mars')) {
    return 'heartbreak';
  }
  
  // Finances
  if (planets.includes('jupiter') || planets.includes('venus')) {
    return 'finances';
  }
  
  // Health
  if (planets.includes('mars') || planets.includes('pluto')) {
    return 'health';
  }
  
  // Motivation/Energy
  if (planets.includes('sun') || planets.includes('moon')) {
    return 'motivation';
  }
  
  // Losses/Challenges (challenging aspects)
  if (aspect === 'square' || aspect === 'opposition') {
    if (planets.includes('saturn') || planets.includes('pluto')) {
      return 'losses';
    }
  }
  
  // Default to life
  return 'life';
};

/**
 * Quote templates organized by category and time of day
 */
const QUOTE_TEMPLATES: Record<QuoteCategory, Record<TimeOfDay, string[]>> = {
  career: {
    morning: [
      "{planet} brings clarity to your professional goals today. This is an excellent time to communicate your ambitions and network strategically.",
      "The {aspect} between {planet1} and {planet2} highlights your career path. Trust your instincts and take decisive action.",
      "Professional opportunities align with your natural talents. {planet}'s influence encourages bold moves in your work life.",
    ],
    afternoon: [
      "{planet}'s transit creates favorable conditions for collaboration. Seek partnerships that complement your strengths.",
      "A balanced approach to your career pays off. The {aspect} aspect suggests patience with long-term goals.",
      "Your professional network expands today. {planet1} and {planet2} work together to open new doors.",
    ],
    evening: [
      "Reflect on your career achievements. {planet}'s influence helps you see the bigger picture of your professional journey.",
      "The {aspect} between {planet1} and {planet2} invites you to consider new directions. Your intuition guides you well.",
      "Evening brings insights about your work-life balance. Trust that {planet} is guiding you toward fulfillment.",
    ],
  },
  heartbreak: {
    morning: [
      "New connections bloom as {planet} transits your relationship sector. Open your heart to meaningful encounters.",
      "The {aspect} between {planet1} and {planet2} enhances your emotional intelligence. Love finds you when you're ready.",
      "{planet}'s gentle influence helps heal past heartaches. Today brings fresh perspective on relationships.",
    ],
    afternoon: [
      "Romantic energy flows freely today. The {aspect} aspect encourages authentic expression of your feelings.",
      "{planet1} and {planet2} align to bring harmony to your relationships. Trust the process of connection.",
      "Afternoon brings clarity in matters of the heart. {planet}'s influence helps you recognize true compatibility.",
    ],
    evening: [
      "Evening reflection brings peace to your heart. {planet}'s transit helps you release old patterns and embrace new love.",
      "The {aspect} between {planet1} and {planet2} suggests deep emotional healing. You're ready for genuine connection.",
      "As the day ends, {planet} guides you toward self-love. This foundation strengthens all your relationships.",
    ],
  },
  finances: {
    morning: [
      "{planet}'s favorable transit creates opportunities for financial growth. Start your day with intention and planning.",
      "The {aspect} between {planet1} and {planet2} suggests wise investments. Trust your financial instincts today.",
      "Morning energy favors financial planning. {planet} encourages you to make strategic decisions about money.",
    ],
    afternoon: [
      "Afternoon brings clarity to financial matters. The {aspect} aspect helps you see opportunities you may have missed.",
      "{planet1} and {planet2} align to support your material security. Take practical steps toward your goals.",
      "Financial stability grows through patience. {planet}'s influence reminds you that steady progress wins.",
    ],
    evening: [
      "Evening reflection on finances brings peace. {planet}'s transit helps you appreciate what you've built.",
      "The {aspect} between {planet1} and {planet2} suggests financial wisdom. Trust your ability to create abundance.",
      "As you rest, {planet} continues to guide your financial well-being. Tomorrow brings new opportunities.",
    ],
  },
  health: {
    morning: [
      "{planet}'s transit supports your vitality. Start your day with mindful movement and nourishing choices.",
      "The {aspect} between {planet1} and {planet2} highlights your physical well-being. Listen to your body's needs.",
      "Morning energy favors healthy habits. {planet} encourages you to prioritize self-care throughout the day.",
    ],
    afternoon: [
      "Afternoon balance is key to wellness. The {aspect} aspect reminds you to pace yourself and rest when needed.",
      "{planet1} and {planet2} work together to support your energy levels. Honor your body's rhythms.",
      "Sustainable health comes from consistency. {planet}'s influence helps you maintain healthy routines.",
    ],
    evening: [
      "Evening brings time for rest and recovery. {planet}'s transit supports deep healing and rejuvenation.",
      "The {aspect} between {planet1} and {planet2} encourages you to slow down. Rest is productive too.",
      "As the day ends, {planet} reminds you that health is holistic. Balance activity with restoration.",
    ],
  },
  losses: {
    morning: [
      "{planet}'s challenging transit teaches resilience. This morning, find strength in what you've overcome.",
      "The {aspect} between {planet1} and {planet2} suggests transformation through difficulty. Growth follows loss.",
      "Morning light brings perspective on past challenges. {planet} helps you see lessons in every experience.",
    ],
    afternoon: [
      "Afternoon clarity helps you process recent changes. The {aspect} aspect shows you how to move forward.",
      "{planet1} and {planet2} align to support healing. Time brings understanding and acceptance.",
      "Loss opens doors to new beginnings. {planet}'s influence guides you toward renewal.",
    ],
    evening: [
      "Evening reflection brings peace with the past. {planet}'s transit helps you release what no longer serves.",
      "The {aspect} between {planet1} and {planet2} suggests closure. Trust that new chapters await.",
      "As darkness falls, {planet} reminds you that endings create space for beginnings. Rest and renew.",
    ],
  },
  motivation: {
    morning: [
      "{planet}'s powerful energy fuels your ambitions. This morning, set clear intentions and take bold action.",
      "The {aspect} between {planet1} and {planet2} amplifies your drive. Channel this energy into meaningful goals.",
      "Morning brings renewed motivation. {planet} encourages you to pursue your passions with confidence.",
    ],
    afternoon: [
      "Afternoon momentum builds on your morning efforts. The {aspect} aspect supports sustained action.",
      "{planet1} and {planet2} create dynamic energy. Use this boost to push through challenges.",
      "Motivation flows when you align with your purpose. {planet}'s influence highlights your unique path.",
    ],
    evening: [
      "Evening brings satisfaction from progress made. {planet}'s transit helps you celebrate today's achievements.",
      "The {aspect} between {planet1} and {planet2} suggests continued momentum. Rest well for tomorrow's energy.",
      "As you wind down, {planet} reminds you that motivation comes from within. Trust your inner fire.",
    ],
  },
  life: {
    morning: [
      "{planet}'s transit brings new perspectives. This morning, embrace change and welcome fresh opportunities.",
      "The {aspect} between {planet1} and {planet2} highlights life's beautiful complexity. Trust the journey.",
      "Morning energy favors new beginnings. {planet} encourages you to live authentically and follow your heart.",
    ],
    afternoon: [
      "Afternoon balance helps you navigate life's rhythms. The {aspect} aspect reminds you to stay present.",
      "{planet1} and {planet2} work together to bring harmony. Life flows when you flow with it.",
      "Midday brings clarity about your path. {planet}'s influence helps you make choices aligned with your values.",
    ],
    evening: [
      "Evening reflection brings gratitude for life's gifts. {planet}'s transit helps you appreciate the present moment.",
      "The {aspect} between {planet1} and {planet2} suggests deep fulfillment. Life unfolds in perfect timing.",
      "As the day ends, {planet} reminds you that every moment is sacred. Rest in the beauty of now.",
    ],
  },
};

/**
 * Generates a personalized quote from transit chart data
 */
export const generateQuote = (
  transitChart: TransitChartResponse,
  category: QuoteCategory,
  timeOfDay: TimeOfDay,
  sign: string,
): string => {
  const aspects = extractSignificantAspects(transitChart, category);
  
  if (aspects.length === 0) {
    // Fallback to a general quote
    const templates = QUOTE_TEMPLATES[category][timeOfDay];
    const template = templates[Math.floor(Math.random() * templates.length)];
    return template
      .replace(/{planet}/g, sign)
      .replace(/{planet1}/g, sign)
      .replace(/{planet2}/g, 'the cosmos')
      .replace(/{aspect}/g, 'harmonious');
  }

  // Use the most significant aspect for this category
  const primaryAspect = aspects[0];
  const templates = QUOTE_TEMPLATES[category][timeOfDay];
  const template = templates[Math.floor(Math.random() * templates.length)];

  return template
    .replace(/{planet}/g, primaryAspect.planet1)
    .replace(/{planet1}/g, primaryAspect.planet1)
    .replace(/{planet2}/g, primaryAspect.planet2)
    .replace(/{aspect}/g, primaryAspect.aspect);
};

/**
 * Determines time of day category from current hour
 */
export const getTimeOfDay = (hour?: number): TimeOfDay => {
  const currentHour = hour ?? new Date().getHours();
  if (currentHour >= 5 && currentHour < 12) return 'morning';
  if (currentHour >= 12 && currentHour < 17) return 'afternoon';
  return 'evening';
};

