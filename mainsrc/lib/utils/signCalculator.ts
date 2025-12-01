/**
 * Calculate western zodiac sign from birth date
 * Western signs are based on the sun's position relative to Earth
 */
export const calculateWesternSign = (birthDate: string | null): string | null => {
  if (!birthDate) return null;

  const match = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  // Validate month and day
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  // Zodiac sign date ranges (Western/Tropical)
  // Aries: March 21 - April 19
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Aries';
  // Taurus: April 20 - May 20
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Taurus';
  // Gemini: May 21 - June 20
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Gemini';
  // Cancer: June 21 - July 22
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Cancer';
  // Leo: July 23 - August 22
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Leo';
  // Virgo: August 23 - September 22
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Virgo';
  // Libra: September 23 - October 22
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Libra';
  // Scorpio: October 23 - November 21
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Scorpio';
  // Sagittarius: November 22 - December 21
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Sagittarius';
  // Capricorn: December 22 - January 19
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Capricorn';
  // Aquarius: January 20 - February 18
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Aquarius';
  // Pisces: February 19 - March 20
  if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) return 'Pisces';

  return null;
};

/**
 * Calculate Chinese zodiac sign from birth year
 * Chinese zodiac is based on a 12-year cycle, starting from the Chinese New Year
 * For simplicity, we use the Gregorian calendar year, but note that Chinese New Year
 * typically falls between January 21 and February 20, so some dates may need adjustment
 * For now, we'll use the year as-is for approximate calculation
 */
export const calculateChineseSign = (birthDate: string | null): string | null => {
  if (!birthDate) return null;

  const match = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  // Validate year
  if (year < 1900 || year > 2100) return null;

  // Chinese zodiac cycle (12 animals)
  // Cycle starts from 1900 (Rat year)
  // Note: Chinese New Year typically falls between Jan 21 - Feb 20
  // For dates before Feb 20, we may need to use the previous year
  // For simplicity, we'll use the full year, but this is approximate
  
  // Adjust for Chinese New Year
  // Chinese New Year typically falls between January 21 and February 20
  // For dates before February 5 (approximate), use previous year's sign
  // This is a simplified calculation - actual Chinese New Year dates vary
  let adjustedYear = year;
  if (month === 1 || (month === 2 && day < 5)) {
    adjustedYear = year - 1;
  }

  // Chinese zodiac cycle: 1900 is Rat, cycles every 12 years
  const cyclePosition = (adjustedYear - 1900) % 12;
  
  // Map cycle position to Chinese zodiac sign
  // 0 = Rat, 1 = Ox, 2 = Tiger, 3 = Rabbit, 4 = Dragon, 5 = Snake
  // 6 = Horse, 7 = Goat, 8 = Monkey, 9 = Rooster, 10 = Dog, 11 = Pig
  const chineseSigns = [
    'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake',
    'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'
  ];

  return chineseSigns[cyclePosition] || null;
};

