import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  InteractionManager,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { supabase } from '../lib/supabase';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { cacheProfileUrl, getCachedProfileUrl } from '../lib/cache/profileCache';
import { getCompositeCompatibility } from '../lib/compatibility';
import { calculateAge, formatName } from '../lib/utils/age';
import { addToHotlist, isInHotlist } from '../lib/hotlist/api';
import { checkAndCreateMatch } from '../lib/matches/api';
import { SwipeableCard } from '../components/SwipeableCard';
import ProfileDetailScreen from './ProfileDetailScreen';
import type { ExploreCard, ExploreFilters, ExploreCountryFilter, ExploreSeekingFilter, ExploreAgeRange } from '../lib/explore/types';
import { readExploreDeckCache, writeExploreDeckCache } from '../lib/cache/exploreCache';

type ExploreItem = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  gender: string | null;
  seeking: string | null;
  country: string | null;
  profile_photo: string | null;
  western_sign: string | null;
  chinese_sign: string | null;
  bio: string | null;
};

type ExploreScreenProps = {
  onNavigateToConversation?: (targetUserId: string, compatibility?: number) => void;
};

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ onNavigateToConversation }) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [cardStack, setCardStack] = useState<ExploreCard[]>([]);
  const [mySign, setMySign] = useState<string | null>(null);
  const [myChineseSign, setMyChineseSign] = useState<string | null>(null);
  const [myHotlist, setMyHotlist] = useState<string[]>([]);
  const [country, setCountry] = useState<ExploreCountryFilter>('All');
  const [page, setPage] = useState(0);
  const [seekingFilter, setSeekingFilter] = useState<ExploreSeekingFilter>('All');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [countryDDOpen, setCountryDDOpen] = useState(false);
  const [seekingDDOpen, setSeekingDDOpen] = useState(false);
  const [ageDDOpen, setAgeDDOpen] = useState(false);
  const [ageRange, setAgeRange] = useState<ExploreAgeRange>('All');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedCompatibility, setSelectedCompatibility] = useState<number>(0);
  const [selectedWesternCompatibility, setSelectedWesternCompatibility] = useState<number>(0);
  const [selectedChineseCompatibility, setSelectedChineseCompatibility] = useState<number>(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 30;
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const FILTERS_KEY = 'explore:filters:v1';
  const topCardVisibleAtRef = useRef<number | null>(null);
  const lastCardRemovedAtRef = useRef<number | null>(null);
  const lastTopCardIdRef = useRef<string | null>(null);

  const filters = useMemo<ExploreFilters>(
    () => ({
      country,
      seeking: seekingFilter,
      ageRange,
    }),
    [country, seekingFilter, ageRange],
  );

  const persistDeck = useCallback(
    async (cards: ExploreCard[], pageValue: number, hasMoreValue: boolean) => {
      if (!userId) return;
      await writeExploreDeckCache(userId, filters, {
        cards,
        page: pageValue,
        hasMore: hasMoreValue,
      });
    },
    [userId, filters],
  );

  const getCountryFlag = (c: ExploreCountryFilter) => {
    if (c === 'Philippines') return '🇵🇭';
    if (c === 'Thailand') return '🇹🇭';
    return '🌐';
  };

  const getCountryAbbrev = (c: ExploreCountryFilter) => {
    if (c === 'Philippines') return 'Philippines';
    if (c === 'Thailand') return 'Thailand';
    return 'All';
  };

  const isAgeInRange = (age: number | null, range: typeof ageRange): boolean => {
    if (range === 'All' || age == null) return true;
    if (range === '18-25') return age >= 18 && age <= 25;
    if (range === '26-35') return age >= 26 && age <= 35;
    if (range === '36-45') return age >= 36 && age <= 45;
    return age >= 46; // '46+'
  };

  // Load persisted filters
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(FILTERS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.country) setCountry(parsed.country);
          if (parsed.seekingFilter) setSeekingFilter(parsed.seekingFilter);
          if (parsed.ageRange) setAgeRange(parsed.ageRange);
        }
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist filters on change (debounced)
  useEffect(() => {
    const toSave = { country, seekingFilter, ageRange };
    AsyncStorage.setItem(FILTERS_KEY, JSON.stringify(toSave)).catch(() => {});
  }, [country, seekingFilter, ageRange]);

  const load = useCallback(
    async (options?: { background?: boolean }) => {
      if (!userId) return;
      const background = options?.background ?? false;
      if (!background) setLoading(true);
      try {
        const me = await supabase
          .from('profiles')
          .select('gender, seeking, western_sign, chinese_sign, country, hotlist')
          .eq('id', userId)
          .single();

        if (me.error) {
          console.error('Failed to load my profile:', me.error);
          return;
        }

        const sign = (me.data?.western_sign ?? null) as string | null;
        const chinese = (me.data?.chinese_sign ?? null) as string | null;
        const hotlist = (me.data?.hotlist ?? []) as string[];
        setMySign(sign);
        setMyChineseSign(chinese);
        setMyHotlist(hotlist);

        let query = supabase
          .from('profiles')
          .select('id, first_name, last_name, birth_date, gender, seeking, country, profile_photo, western_sign, chinese_sign, bio')
          .neq('id', userId);

        if (country !== 'All') {
          query = query.eq('country', country);
        }

        if (seekingFilter !== 'All') {
          const genderValue = seekingFilter === 'Men' ? 'male' : 'female';
          query = query.eq('gender', genderValue);
        }

        const { data, error } = await query.range(0, PAGE_SIZE - 1);
        if (error) {
          console.error('Failed to load profiles:', error);
          return;
        }

        let list = (data ?? []) as ExploreItem[];
        if (ageRange !== 'All') {
          list = list.filter((it) => isAgeInRange(calculateAge(it.birth_date), ageRange));
        }
        const cards: ExploreCard[] = [];
        const photoPromises: Promise<void>[] = [];

        for (const item of list) {
        const compatibilityScores = getCompositeCompatibility({
          westernA: sign,
          westernB: item.western_sign,
          chineseA: chinese,
          chineseB: item.chinese_sign,
        });
          const card: ExploreCard = {
            id: item.id,
            photoUrl: null,
            firstName: item.first_name,
            lastName: item.last_name,
            age: calculateAge(item.birth_date),
            country: item.country,
            westernSign: item.western_sign,
            chineseSign: item.chinese_sign,
          compatibility: compatibilityScores.combined,
          westernCompatibility: compatibilityScores.western,
          chineseCompatibility: compatibilityScores.chinese,
            isInHotlist: isInHotlist(hotlist, item.id),
            bio: item.bio,
          };

          if (item.profile_photo) {
            const photoPath = item.profile_photo;
            const photoPromise = (async () => {
              try {
                let url = await getCachedProfileUrl(photoPath);
                if (!url) {
                  url = await getSignedUrl('profile-photos', photoPath);
                  if (url) {
                    await cacheProfileUrl(photoPath, url);
                  }
                }
                card.photoUrl = url;
              } catch (e) {
                console.error('Failed to load photo for card:', e);
              }
            })();
            photoPromises.push(photoPromise);
          }

          cards.push(card);
        }

        setCardStack(cards.map((card) => ({ ...card })));

        await Promise.all(photoPromises);
        const cardsWithPhotos = cards.map((card) => ({ ...card }));
        setCardStack(cardsWithPhotos);

        const nextHasMore = list.length === PAGE_SIZE;
        setPage(1);
        setHasMore(nextHasMore);
        await persistDeck(cardsWithPhotos, 1, nextHasMore);
      } catch (e: any) {
        console.error('Explore load error:', e);
      } finally {
        if (!background) setLoading(false);
      }
    },
    [userId, country, seekingFilter, ageRange, PAGE_SIZE, persistDeck],
  );

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      (async () => {
        try {
          const cached = await readExploreDeckCache(userId, filters);
          if (cancelled) return;
          if (cached) {
            const normalizedCards = cached.cards.map((card) => ({
              ...card,
              westernCompatibility:
                card.westernCompatibility ?? card.compatibility ?? 50,
              chineseCompatibility:
                card.chineseCompatibility ?? card.compatibility ?? 50,
            }));
            setCardStack(normalizedCards);
            setPage(cached.page);
            setHasMore(cached.hasMore);
            setLoading(false);
            load({ background: true });
          } else {
            setCardStack([]);
            load({ background: false });
          }
        } catch (error) {
          console.warn('Failed to initialize explore cache:', error);
          if (!cancelled) {
            load({ background: false });
          }
        }
      })();
    }, 250);

    return () => {
      cancelled = true;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [userId, filters, load]);

  const loadMore = useCallback(async () => {
    if (!userId || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      // Load current user for filters
      const me = await supabase
        .from('profiles')
        .select('gender, seeking')
        .eq('id', userId)
        .single();

      if (me.error) {
        console.error('Failed to load my profile for pagination:', me.error);
        return;
      }

      const myGender = (me.data?.gender ?? null) as string | null;
      const mySeeking = (me.data?.seeking ?? null) as string | null;

      // Query next page
      let query = supabase
        .from('profiles')
        .select('id, first_name, last_name, birth_date, gender, seeking, country, profile_photo, western_sign, chinese_sign, bio')
        .neq('id', userId);
      
      // Only filter by country if not "All"
      if (country !== 'All') {
        query = query.eq('country', country);
      }

      // Apply seeking dropdown filter
      if (seekingFilter !== 'All') {
        const genderValue = seekingFilter === 'Men' ? 'male' : 'female';
        query = query.eq('gender', genderValue);
      }

      const start = page * PAGE_SIZE;
      const end = start + PAGE_SIZE - 1;
      const { data, error } = await query.range(start, end);

      if (error) {
        console.error('Failed to load more profiles:', error);
        return;
      }

      let list = (data ?? []) as ExploreItem[];
      if (ageRange !== 'All') {
        list = list.filter((it) => isAgeInRange(calculateAge(it.birth_date), ageRange));
      }
      if (list.length === 0) {
        setHasMore(false);
        return;
      }

      // Build card data with signed URLs and compatibility (with caching)
      const cards: ExploreCard[] = [];
      const photoPromises: Promise<void>[] = [];
      
      for (const item of list) {
        const compatibilityScores = getCompositeCompatibility({
          westernA: mySign,
          westernB: item.western_sign,
          chineseA: myChineseSign,
          chineseB: item.chinese_sign,
        });
        const card: ExploreCard = {
          id: item.id,
          photoUrl: null,
          firstName: item.first_name,
          lastName: item.last_name,
          age: calculateAge(item.birth_date),
          country: item.country,
          westernSign: item.western_sign,
          chineseSign: item.chinese_sign,
          compatibility: compatibilityScores.combined,
          westernCompatibility: compatibilityScores.western,
          chineseCompatibility: compatibilityScores.chinese,
          isInHotlist: isInHotlist(myHotlist, item.id),
          bio: item.bio,
        };
        
        // Load photo URL with caching (non-blocking)
        if (item.profile_photo) {
          const photoPath = item.profile_photo; // Store locally to avoid null check issues
          const photoPromise = (async () => {
            try {
              // Check cache first
              let url = await getCachedProfileUrl(photoPath);
              if (!url) {
                // Cache miss - fetch and cache
                url = await getSignedUrl('profile-photos', photoPath);
                if (url) {
                  await cacheProfileUrl(photoPath, url);
                }
              }
              card.photoUrl = url;
            } catch (e) {
              console.error('Failed to load photo for card:', e);
            }
          })();
          photoPromises.push(photoPromise);
        }
        
        cards.push(card);
      }

      const placeholderCards = cards.map((card) => ({ ...card }));
      setCardStack((prev) => [...prev, ...placeholderCards]);

      await Promise.all(photoPromises);
      const cardsWithPhotos = cards.map((card) => ({ ...card }));
      const nextPage = page + 1;
      const nextHasMore = list.length === PAGE_SIZE;
      setCardStack((prev) => {
        const updated = [...prev];
        const startIdx = updated.length - cardsWithPhotos.length;
        cardsWithPhotos.forEach((card, idx) => {
          updated[startIdx + idx] = card;
        });
        persistDeck(updated, nextPage, nextHasMore).catch(() => {});
        return updated;
      });
      
      setPage(nextPage);
      setHasMore(nextHasMore);
    } catch (e: any) {
      console.error('Load more error:', e);
    } finally {
      setLoadingMore(false);
    }
  }, [userId, country, seekingFilter, ageRange, page, hasMore, loadingMore, mySign, myChineseSign, myHotlist, PAGE_SIZE, persistDeck]);

  const schedulePersist = useCallback(
    (cards: ExploreCard[], nextPage: number, nextHasMore: boolean) => {
      InteractionManager.runAfterInteractions(() => {
        persistDeck(cards, nextPage, nextHasMore).catch(() => {});
      });
    },
    [persistDeck],
  );

  const getNextStackAfterRemoval = useCallback(
    (previous: ExploreCard[]): ExploreCard[] => {
      if (previous.length === 0) {
        return previous;
      }

      const now = Date.now();
      const removedCard = previous[0];
      const nextTopCard = previous.length > 1 ? previous[1] : null;

      if (removedCard && topCardVisibleAtRef.current) {
        const secondsVisible = (now - topCardVisibleAtRef.current) / 1000;
        console.log(
          `[ExploreTiming] card ${removedCard.id} removed after ${secondsVisible.toFixed(2)}s`,
        );
      }

      lastCardRemovedAtRef.current = now;

      if (nextTopCard) {
        topCardVisibleAtRef.current = now;
        lastTopCardIdRef.current = nextTopCard.id;
        console.log(`[ExploreTiming] card ${nextTopCard.id} active immediately`);
      } else {
        topCardVisibleAtRef.current = null;
        lastTopCardIdRef.current = null;
      }

      const nextStack = previous.slice(1);
      if (nextStack.length <= 5 && hasMore && !loadingMore) {
        InteractionManager.runAfterInteractions(() => {
          loadMore();
        });
      }
      schedulePersist(nextStack, page, hasMore);
      return nextStack;
    },
    [hasMore, loadingMore, loadMore, page, schedulePersist],
  );

  const handleSwipeLeft = useCallback(() => {
    // Pass - remove top card immediately (optimistic update for instant response)
    setCardStack((prev) => getNextStackAfterRemoval(prev));
  }, [getNextStackAfterRemoval]);

  const handleSwipeRight = useCallback(() => {
    setCardStack((prev) => getNextStackAfterRemoval(prev));
  }, [getNextStackAfterRemoval]);

  const handleHeartPress = useCallback(() => {
    const topCard = cardStack[0];
    if (!topCard || !userId) return;

    if (topCard.isInHotlist) {
      Alert.alert('Already in hotlist', 'This profile is already in your hotlist.');
      return;
    }

    setMyHotlist((prev) => [...prev, topCard.id]);
    setCardStack((prev) => {
      const updated = prev.map((c, i) => (i === 0 ? { ...c, isInHotlist: true } : c));
      schedulePersist(updated, page, hasMore);
      return updated;
    });

    InteractionManager.runAfterInteractions(() => {
      (async () => {
        try {
          await addToHotlist(userId, topCard.id);
          const match = await checkAndCreateMatch(userId, topCard.id);
          if (match) {
            const name = topCard.firstName || 'this person';
            Alert.alert("🎉 It's a Match!", `You and ${name} liked each other!`);
          } else {
            Alert.alert('Added', 'Added to hotlist!');
          }
        } catch (e: any) {
          Alert.alert('Failed', String(e?.message ?? e));
        }
      })();
    });
  }, [cardStack, hasMore, page, schedulePersist, userId]);

  const handleMessagePress = useCallback(() => {
    const topCard = cardStack[0];
    if (!topCard) return;
    if (onNavigateToConversation) {
      // Pass compatibility score for intro message requirement
      onNavigateToConversation(topCard.id, topCard.compatibility);
    }
  }, [cardStack, onNavigateToConversation]);

  const handleCardPress = useCallback(() => {
    const topCard = cardStack[0];
    if (!topCard) return;
    setSelectedProfileId(topCard.id);
    setSelectedCompatibility(topCard.compatibility);
    setSelectedWesternCompatibility(topCard.westernCompatibility);
    setSelectedChineseCompatibility(topCard.chineseCompatibility);
  }, [cardStack]);

  useEffect(() => {
    const currentTopId = cardStack[0]?.id ?? null;
    if (currentTopId === lastTopCardIdRef.current) {
      return;
    }

    if (currentTopId) {
      topCardVisibleAtRef.current = Date.now();
    } else {
      topCardVisibleAtRef.current = null;
    }

    lastTopCardIdRef.current = currentTopId;
  }, [cardStack]);

  const handleBackFromDetail = useCallback(() => {
    setSelectedProfileId(null);
  }, []);

  // Handle Android back button when viewing profile detail
  useEffect(() => {
    if (!selectedProfileId) return;

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBackFromDetail();
      return true; // Prevent default behavior
    });

    return () => backHandler.remove();
  }, [selectedProfileId, handleBackFromDetail]);

  if (selectedProfileId) {
    return (
      <ProfileDetailScreen
        profileId={selectedProfileId}
        mySign={mySign}
        myChineseSign={myChineseSign}
        myHotlist={myHotlist}
        compatibility={selectedCompatibility}
        westernCompatibility={selectedWesternCompatibility}
        chineseCompatibility={selectedChineseCompatibility}
        onBack={handleBackFromDetail}
        onNavigateToConversation={onNavigateToConversation}
      />
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f3f4f6' }} edges={['top']}>
      <View style={{ flex: 1, paddingBottom: 100 }}>
      <View style={{ flexDirection: 'row', padding: 12, alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff' }}>
        <Text accessibilityRole="header" style={{ fontSize: 18, fontWeight: '700' }}>Explore</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {/* Filters Button */}
          <TouchableOpacity
            accessibilityLabel="Open filters"
            onPress={() => setFiltersOpen(true)}
            style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f3f4f6' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name={"filter-cog" as any} size={18} color="#374151" />
              <Text style={{ fontSize: 14, color: '#374151', fontWeight: '600', marginLeft: 6 }}>Filters</Text>
            </View>
          </TouchableOpacity>
          {/* Reset Filters */}
          
        </View>
      </View>

      {/* Unified Filters Modal with Dropdown Lists */}
      <Modal visible={filtersOpen} transparent animationType="fade" onRequestClose={() => setFiltersOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '90%', backgroundColor: '#fff', borderRadius: 12, padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>Filters</Text>
              <TouchableOpacity accessibilityLabel="Close filters" onPress={() => setFiltersOpen(false)} style={{ padding: 8 }}>
                <Text style={{ fontSize: 18, color: '#374151' }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Country Dropdown (within modal) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>Country</Text>
              <TouchableOpacity
                onPress={() => { setCountryDDOpen((o) => !o); setSeekingDDOpen(false); setAgeDDOpen(false); }}
                style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{`${getCountryFlag(country)} ${getCountryAbbrev(country)}`}</Text>
              </TouchableOpacity>
              {countryDDOpen && (
                <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  {(['All','Philippines','Thailand'] as const).map((c) => (
                    <TouchableOpacity
                      key={c}
                      onPress={() => { setCountry(c); setCountryDDOpen(false); setPage(0); }}
                      style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: country === c ? 'rgba(53, 5, 82, 0.1)' : '#fff' }}
                    >
                      <Text style={{ fontSize: 14, color: '#111827' }}>{`${getCountryFlag(c)} ${getCountryAbbrev(c)}`}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Seeking Dropdown (within modal) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>Seeking</Text>
              <TouchableOpacity
                onPress={() => { setSeekingDDOpen((o) => !o); setCountryDDOpen(false); setAgeDDOpen(false); }}
                style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{seekingFilter}</Text>
              </TouchableOpacity>
              {seekingDDOpen && (
                <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  {(['All','Men','Women'] as const).map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => { setSeekingFilter(s); setSeekingDDOpen(false); setPage(0); }}
                      style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: seekingFilter === s ? 'rgba(53, 5, 82, 0.1)' : '#fff' }}
                    >
                      <Text style={{ fontSize: 14, color: '#111827' }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Age Dropdown (within modal) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>Age</Text>
              <TouchableOpacity
                onPress={() => { setAgeDDOpen((o) => !o); setCountryDDOpen(false); setSeekingDDOpen(false); }}
                style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{ageRange}</Text>
              </TouchableOpacity>
              {ageDDOpen && (
                <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  {(['All','18-25','26-35','36-45','46+'] as const).map((a) => (
                    <TouchableOpacity
                      key={a}
                      onPress={() => { setAgeRange(a); setAgeDDOpen(false); setPage(0); }}
                      style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: ageRange === a ? 'rgba(53, 5, 82, 0.1)' : '#fff' }}
                    >
                      <Text style={{ fontSize: 14, color: '#111827' }}>{a}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
              <TouchableOpacity onPress={() => { setCountry('All'); setSeekingFilter('All'); setAgeRange('All'); setPage(0); }} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, backgroundColor: 'rgba(53, 5, 82, 0.05)' }}>
                <Text style={{ fontSize: 14, color: 'rgba(53, 5, 82, 0.77)', fontWeight: '700' }}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setFiltersOpen(false)} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, backgroundColor: 'rgba(53, 5, 82, 0.77)' }}>
                <Text style={{ fontSize: 14, color: '#fff', fontWeight: '700' }}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      ) : cardStack.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Text style={{ color: 'rgba(53, 5, 82, 0.77)' }}>No profiles found</Text>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          {cardStack.slice(0, 5).map((card, index) => (
            <SwipeableCard
              key={card.id}
              item={card}
              onSwipeLeft={index === 0 ? handleSwipeLeft : undefined}
              onSwipeRight={index === 0 ? handleSwipeRight : undefined}
              onHeartPress={index === 0 ? handleHeartPress : undefined}
              onMessagePress={index === 0 ? handleMessagePress : undefined}
              onCardPress={index === 0 ? handleCardPress : undefined}
              index={index}
              totalCards={Math.min(cardStack.length, 5)}
            />
          ))}
        </View>
      )}
      </View>
    </SafeAreaView>
  );
};

export default ExploreScreen;
