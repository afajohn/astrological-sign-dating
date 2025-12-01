export type SunSign =
  | 'Aries' | 'Taurus' | 'Gemini' | 'Cancer' | 'Leo' | 'Virgo'
  | 'Libra' | 'Scorpio' | 'Sagittarius' | 'Capricorn' | 'Aquarius' | 'Pisces';

const SUN_SIGNS: SunSign[] = [
  'Aries','Taurus','Gemini','Cancer','Leo','Virgo',
  'Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces',
];

const MATRIX: number[][] = [
  [1,1,2,0,3,1,2,0,3,0,2,1],
  [1,1,1,2,1,3,1,2,1,3,1,2],
  [2,1,1,1,2,1,3,0,2,0,3,1],
  [0,2,1,1,2,2,1,3,1,2,0,3],
  [3,1,2,2,1,0,2,0,3,0,2,1],
  [1,3,1,2,0,1,1,2,1,3,1,2],
  [2,1,3,1,2,1,1,0,2,0,3,1],
  [0,2,0,3,0,2,0,1,1,2,0,3],
  [3,1,2,1,3,1,2,1,1,0,2,1],
  [0,3,0,2,0,3,0,2,0,1,1,2],
  [2,1,3,0,2,1,3,0,2,1,1,1],
  [1,2,1,3,1,2,1,3,1,2,1,1],
];

export type ChineseSign =
  | 'Rat' | 'Ox' | 'Tiger' | 'Rabbit' | 'Dragon' | 'Snake'
  | 'Horse' | 'Goat' | 'Sheep' | 'Monkey' | 'Rooster' | 'Dog' | 'Pig';

const CHINESE_SIGNS: ChineseSign[] = [
  'Rat','Ox','Tiger','Rabbit','Dragon','Snake',
  'Horse','Goat','Monkey','Rooster','Dog','Pig',
];

const CHINESE_MATRIX: number[][] = [
  [ 0,  3,  0, -3,  3,  0, -3, -3,  3, -3,  0,  0],
  [ 3,  0,  0,  0, -3,  3, -3, -3,  0,  3, -3,  0],
  [ 0,  0,  0,  0,  0, -3,  3,  0, -3,  0,  3,  3],
  [-3,  0,  0,  0, -3,  0, -3,  3,  0, -3,  3,  3],
  [ 3, -3,  0, -3, -3,  0,  0, -3,  3,  3, -3,  0],
  [ 0,  3, -3,  0,  0,  0,  0,  0,  3,  3,  0, -3],
  [-3, -3,  3, -3,  0,  0, -3,  3,  0,  0,  3,  0],
  [-3, -3,  0,  3, -3,  0,  3,  0,  0,  0,  0,  3],
  [ 3,  0, -3,  0,  3,  3,  0,  0,  0,  0,  0, -3],
  [-3,  3,  0, -3,  3,  3,  0,  0,  0, -3, -3,  0],
  [ 0, -3,  3,  3, -3,  0,  3,  0,  0, -3,  0,  0],
  [ 0,  0,  3,  3,  0, -3,  0,  3, -3,  0,  0, -3],
];

export const getSunCompatibilityPercent = (a?: string | null, b?: string | null): number => {
  if (!a || !b) return 33;
  const i = SUN_SIGNS.indexOf(a as SunSign);
  const j = SUN_SIGNS.indexOf(b as SunSign);
  if (i < 0 || j < 0) return 33;
  return Math.round((MATRIX[i][j] / 3) * 100);
};

const normalizeChineseSign = (sign?: string | null): ChineseSign | null => {
  if (!sign) return null;
  const trimmed = sign.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'goat' || lower === 'sheep') return 'Goat';
  const capitalized = lower.charAt(0).toUpperCase() + lower.slice(1);
  return CHINESE_SIGNS.includes(capitalized as ChineseSign) ? (capitalized as ChineseSign) : null;
};

const mapChineseScoreToPercent = (score: number): number => {
  const clamped = Math.max(-3, Math.min(3, score));
  return Math.round(((clamped + 3) / 6) * 100);
};

export const getChineseCompatibilityPercent = (a?: string | null, b?: string | null): number => {
  const signA = normalizeChineseSign(a);
  const signB = normalizeChineseSign(b);
  if (!signA || !signB) return 50;
  const i = CHINESE_SIGNS.indexOf(signA);
  const j = CHINESE_SIGNS.indexOf(signB);
  if (i < 0 || j < 0) return 50;
  const score = CHINESE_MATRIX[i][j];
  return mapChineseScoreToPercent(score);
};

type CompositeArgs = {
  westernA?: string | null;
  westernB?: string | null;
  chineseA?: string | null;
  chineseB?: string | null;
};

type CompositeScores = {
  western: number;
  chinese: number;
  combined: number;
};

export const getCompositeCompatibility = ({
  westernA,
  westernB,
  chineseA,
  chineseB,
}: CompositeArgs): CompositeScores => {
  const sunScore = getSunCompatibilityPercent(westernA, westernB);
  const chineseScore = getChineseCompatibilityPercent(chineseA, chineseB);

  const hasSun = westernA && westernB && sunScore >= 0;
  const hasChinese = chineseA && chineseB && chineseScore >= 0;

  if (hasSun && hasChinese) {
    return {
      western: sunScore,
      chinese: chineseScore,
      combined: Math.round((sunScore + chineseScore) / 2),
    };
  }
  if (hasChinese) {
    return {
      western: 50,
      chinese: chineseScore,
      combined: chineseScore,
    };
  }
  if (hasSun) {
    return {
      western: sunScore,
      chinese: 50,
      combined: sunScore,
    };
  }
  return {
    western: 50,
    chinese: 50,
    combined: 50,
  };
};

export const getCompositeCompatibilityPercent = (args: CompositeArgs): number => {
  return getCompositeCompatibility(args).combined;
};



