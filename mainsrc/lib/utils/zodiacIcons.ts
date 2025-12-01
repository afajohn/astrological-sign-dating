/**
 * Map Western zodiac sign names to MaterialCommunityIcons icon names
 * MaterialCommunityIcons uses lowercase zodiac sign names
 */
export type IconSpec = { family: 'mci' | 'fa5'; name: string } | null;

export const getWesternZodiacIcon = (sign: string | null): IconSpec => {
  if (!sign) return null;
  
  const signLower = sign.toLowerCase();
  // MaterialCommunityIcons uses format: zodiac-aries, zodiac-taurus, etc.
  const iconMap: Record<string, string> = {
    aries: 'zodiac-aries',
    taurus: 'zodiac-taurus',
    gemini: 'zodiac-gemini',
    cancer: 'zodiac-cancer',
    leo: 'zodiac-leo',
    virgo: 'zodiac-virgo',
    libra: 'zodiac-libra',
    scorpio: 'zodiac-scorpio',
    sagittarius: 'zodiac-sagittarius',
    capricorn: 'zodiac-capricorn',
    aquarius: 'zodiac-aquarius',
    pisces: 'zodiac-pisces',
  };
  
  const name = iconMap[signLower];
  return name ? { family: 'mci', name } : null;
};

/**
 * Map Chinese zodiac sign names to MaterialCommunityIcons icon names
 * Using animal icons that represent Chinese zodiac signs
 * Some zodiac-specific icons don't exist, so we use animal icons with similar stroke style
 */
export const getChineseZodiacIcon = (sign: string | null): IconSpec => {
  if (!sign) return null;
  
  const signLower = sign.toLowerCase();
  // Using MaterialCommunityIcons animal icons for Chinese zodiac (preferred)
  const mciMap: Record<string, string> = {
    rat: 'rodent',          // Rodent icon for Rat (avoids computer mouse)
    ox: 'cow',              // Cow icon for Ox
    tiger: 'tiger',         // Tiger icon exists
    rabbit: 'rabbit',       // Rabbit icon exists
    dragon: 'dragon',       // Dragon icon exists
    snake: 'snake',         // Snake icon exists
    horse: 'horse',        // Horse icon exists
    goat: 'goat',          // Use goat icon if available
    monkey: 'monkey',      // Monkey icon exists
    rooster: 'rooster',     // Rooster icon exists
    dog: 'dog',            // Dog icon exists
    pig: 'pig',            // Pig icon exists
  };

  const mciName = mciMap[signLower];
  if (mciName) return { family: 'mci', name: mciName };

  // Fallbacks using FontAwesome5 when MCI icon is not available
  const fa5Map: Record<string, string> = {
    rat: 'mouse',           // Mouse or rat icon for Rat
    ox: 'cow',              // Cow icon for Ox
    tiger: 'tiger',         // Tiger icon for Tiger
    rabbit: 'rabbit',       // Rabbit icon for Rabbit
    dragon: 'dragon',       // Dragon icon for Dragon
    snake: 'snake',         // Snake icon for Snake
    horse: 'horse',        // Horse icon for Horse
    goat: 'goat',          // Goat icon for Goat
    monkey: 'monkey',      // Monkey icon for Monkey
    rooster: 'rooster',     // Rooster or chicken icon for Rooster
    dog: 'dog',            // Dog icon for Dog
    pig: 'piggy-bank',     // Piggy-bank icon for Pig
  };
  const fa5Name = fa5Map[signLower];
  return fa5Name ? { family: 'fa5', name: fa5Name } : null;
};

/**
 * Return a Chinese zodiac emoji for the given sign
 */
export const getChineseZodiacEmoji = (sign: string | null): string | null => {
  if (!sign) return null;
  const signLower = sign.toLowerCase();
  const map: Record<string, string> = {
    rat: '🐭',
    ox: '🐮',
    tiger: '🐯',
    rabbit: '🐰',
    dragon: '🐲',
    snake: '🐍',
    horse: '🐴',
    goat: '🐐',
    monkey: '🐵',
    rooster: '🐔',
    dog: '🐶',
    pig: '🐷',
  };
  return map[signLower] || null;
};


