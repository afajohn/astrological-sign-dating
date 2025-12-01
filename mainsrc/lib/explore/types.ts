export type ExploreCountryFilter = 'All' | 'Philippines' | 'Thailand';
export type ExploreSeekingFilter = 'All' | 'Men' | 'Women';
export type ExploreAgeRange = 'All' | '18-25' | '26-35' | '36-45' | '46+';

export type ExploreFilters = {
  country: ExploreCountryFilter;
  seeking: ExploreSeekingFilter;
  ageRange: ExploreAgeRange;
};

export type ExploreCard = {
  id: string;
  photoUrl: string | null;
  firstName: string | null;
  lastName: string | null;
  age: number | null;
  country: string | null;
  westernSign: string | null;
  chineseSign: string | null;
  compatibility: number;
  westernCompatibility: number;
  chineseCompatibility: number;
  isInHotlist: boolean;
  bio: string | null;
};


