import { computeSunCompatibility, getSunCompatibilityPercent } from './compatibility';

describe('compatibility (sun sign baseline)', () => {
  it('matches core high-compat fixtures', () => {
    expect(computeSunCompatibility('Aries', 'Leo')).toBe(3);
    expect(computeSunCompatibility('Taurus', 'Virgo')).toBe(3);
    expect(computeSunCompatibility('Gemini', 'Libra')).toBe(3);
    expect(computeSunCompatibility('Cancer', 'Scorpio')).toBe(3);
  });

  it('matches low-compat fixtures', () => {
    expect(computeSunCompatibility('Aries', 'Cancer')).toBe(0);
    expect(computeSunCompatibility('Capricorn', 'Aries')).toBe(0);
  });

  it('normalizes to 0..100 percent', () => {
    expect(getSunCompatibilityPercent('Aries', 'Leo')).toBe(100);
    expect(getSunCompatibilityPercent('Aries', 'Cancer')).toBe(0);
  });

  it('falls back to neutral percent for unknown signs', () => {
    expect(getSunCompatibilityPercent('Unknown' as any, 'Leo')).toBe(33);
    expect(getSunCompatibilityPercent('Leo', 'Unknown' as any)).toBe(33);
  });
});


