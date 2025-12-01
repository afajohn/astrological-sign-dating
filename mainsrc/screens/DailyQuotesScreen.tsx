import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { fetchMyProfile } from '../lib/profiles/api';
import { DailyQuoteCard } from '../components/DailyQuoteCard';
import { generateDailyQuote, generateAllDailyQuotes } from '../lib/astrology/generateDailyQuote';
import { fetchQuotesForDateRange } from '../lib/astrology/quotesApi';
import { buildBirthDataFromProfile } from '../lib/astrology/buildBirthData';
import { calculateWesternSign, calculateChineseSign } from '../lib/utils/signCalculator';
import { QuoteCategory } from '../lib/astrology/quoteGenerator';
import { Button } from '../components/Button';
import { getDailyGuidanceForSign, readGuidanceFromDevice, writeGuidanceToDevice } from '../lib/astrology/dailyCache';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

const CATEGORIES: { key: QuoteCategory; label: string; emoji: string }[] = [
  { key: 'life', label: 'Life', emoji: '✨' },
  { key: 'career', label: 'Career', emoji: '💼' },
  { key: 'heartbreak', label: 'Love', emoji: '💕' },
  { key: 'finances', label: 'Finances', emoji: '💰' },
  { key: 'losses', label: 'Transformation', emoji: '🌙' },
  { key: 'health', label: 'Health', emoji: '🌿' },
  { key: 'motivation', label: 'Motivation', emoji: '🔥' },
];

const WESTERN_SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

const CHINESE_SIGNS = [
  'Rat',
  'Ox',
  'Tiger',
  'Rabbit',
  'Dragon',
  'Snake',
  'Horse',
  'Goat',
  'Monkey',
  'Rooster',
  'Dog',
  'Pig',
] as const;

export const DailyQuotesScreen: React.FC = () => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [quotes, setQuotes] = useState<Partial<Record<QuoteCategory, string>>>({});
  const [loadingQuotes, setLoadingQuotes] = useState<Record<QuoteCategory, boolean>>({
    life: false,
    career: false,
    heartbreak: false,
    finances: false,
    losses: false,
    health: false,
    motivation: false,
  });
  const [selectedWesternSign, setSelectedWesternSign] = useState<string>('');
  const [showWesternDropdown, setShowWesternDropdown] = useState(false);
  const [selectedChineseSign, setSelectedChineseSign] = useState<string>('');
  const [showChineseDropdown, setShowChineseDropdown] = useState(false);
  const [guidanceMap, setGuidanceMap] = useState<Record<'western' | 'chinese', Record<string, string>>>({
    western: {},
    chinese: {},
  });
  const [guidanceLoading, setGuidanceLoading] = useState<Record<'western' | 'chinese', string | null>>({
    western: null,
    chinese: null,
  });
  const [guidanceStatus, setGuidanceStatus] = useState<Record<'western' | 'chinese', Record<string, 'missing' | 'error'>>>({
    western: {},
    chinese: {},
  });

  const userWesternSign = useMemo(() => {
    if (!profile?.birth_date) return null;
    return calculateWesternSign(profile.birth_date);
  }, [profile?.birth_date]);

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const todayLabel = useMemo(
    () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    [],
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userId) return;
      try {
        const data = await fetchMyProfile(userId);
        if (mounted) {
          setProfile(data);
          // Load existing quotes
          await loadQuotes(data);
        }
      } catch (e: any) {
        Alert.alert('Failed to load profile', String(e?.message ?? e));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);

  const loadQuotes = async (profileData: any) => {
    if (!profileData?.birth_date || !profileData?.country) return;

    const sign = calculateWesternSign(profileData.birth_date);
    if (!sign) return;

    const today = new Date().toISOString().split('T')[0];
    
    // Try to load existing quotes
    try {
      if (!userId) return;
      const existingQuotes = await fetchQuotesForDateRange(
        userId,
        'western',
        today,
        today,
      );

      if (existingQuotes.length > 0) {
        setQuotes((prev) => {
          const next = { ...prev };
          existingQuotes.forEach((quote) => {
            next[quote.category as QuoteCategory] = quote.content;
          });
          return next;
        });
      }
    } catch (e) {
      console.error('Failed to load quotes:', e);
    }
  };

  const loadGuidanceForSign = useCallback(
    async (system: 'western' | 'chinese', sign: string, options?: { forceRefresh?: boolean }) => {
      if (!sign) return;
      const forceRefresh = options?.forceRefresh ?? false;

      if (!forceRefresh) {
        const existing = guidanceMap[system][sign];
        if (existing) return;
        const cached = await readGuidanceFromDevice(sign, todayIso);
        if (cached) {
          setGuidanceMap((prev) => ({
            ...prev,
            [system]: {
              ...prev[system],
              [sign]: cached,
            },
          }));
          return;
        }
      }

      setGuidanceLoading((prev) => ({
        ...prev,
        [system]: sign,
      }));

      try {
        const guidance = await getDailyGuidanceForSign(sign, todayIso);
        if (guidance) {
          setGuidanceMap((prev) => ({
            ...prev,
            [system]: {
              ...prev[system],
              [sign]: guidance,
            },
          }));
          setGuidanceStatus((prev) => {
            const next = { ...prev };
            next[system] = { ...next[system] };
            delete next[system][sign];
            return next;
          });
          await writeGuidanceToDevice(sign, todayIso, guidance);
        } else {
          setGuidanceStatus((prev) => ({
            ...prev,
            [system]: {
              ...prev[system],
              [sign]: 'missing',
            },
          }));
        }
      } catch (error) {
        console.error('Failed to load daily guidance:', error);
        setGuidanceStatus((prev) => ({
          ...prev,
          [system]: {
            ...prev[system],
            [sign]: 'error',
          },
        }));
      } finally {
        setGuidanceLoading((current) => ({
          ...current,
          [system]: current[system] === sign ? null : current[system],
        }));
      }
    },
    [guidanceMap, todayIso],
  );

  useEffect(() => {
    const fallbackSign = userWesternSign || WESTERN_SIGNS[0];
    if (!selectedWesternSign && fallbackSign) {
      setSelectedWesternSign(fallbackSign);
      loadGuidanceForSign('western', fallbackSign);
    }
  }, [userWesternSign, selectedWesternSign, loadGuidanceForSign]);

  useEffect(() => {
    if (!selectedWesternSign) return;
    if (guidanceMap.western[selectedWesternSign]) return;
    loadGuidanceForSign('western', selectedWesternSign);
  }, [selectedWesternSign, guidanceMap.western, loadGuidanceForSign]);

  const userChineseSign = useMemo(() => calculateChineseSign(profile?.birth_date ?? null), [profile?.birth_date]);

  useEffect(() => {
    const fallbackSign = userChineseSign || CHINESE_SIGNS[0];
    if (!selectedChineseSign && fallbackSign) {
      setSelectedChineseSign(fallbackSign);
      loadGuidanceForSign('chinese', fallbackSign);
    }
  }, [userChineseSign, selectedChineseSign, loadGuidanceForSign]);

  useEffect(() => {
    if (!selectedChineseSign) return;
    if (guidanceMap.chinese[selectedChineseSign]) return;
    loadGuidanceForSign('chinese', selectedChineseSign);
  }, [selectedChineseSign, guidanceMap.chinese, loadGuidanceForSign]);

  const handleGenerateAll = useCallback(async () => {
    if (!userId || !profile?.birth_date || !profile?.country) {
      Alert.alert('Error', 'Please complete your profile with birth date and country to generate quotes.');
      return;
    }

    const sign = calculateWesternSign(profile.birth_date);
    if (!sign) {
      Alert.alert('Error', 'Could not determine your zodiac sign from birth date.');
      return;
    }

    const birthData = buildBirthDataFromProfile(
      profile.birth_date,
      profile.country,
      profile.first_name,
    );

    if (!birthData) {
      Alert.alert('Error', 'Could not build birth data. Please check your profile.');
      return;
    }

    setGenerating(true);
    try {
      // Check if Astrologer API is configured
      const apiUrl = process.env.EXPO_PUBLIC_ASTROLOGER_API_URL;
      if (!apiUrl || apiUrl === 'https://api.astrologer-api.com') {
        Alert.alert(
          'Configuration Required',
          'The Astrologer API endpoint needs to be configured. Please set EXPO_PUBLIC_ASTROLOGER_API_URL in your environment variables.\n\nFor now, showing sample quotes.',
          [{ text: 'OK' }],
        );
        // Show sample quotes instead
        const sampleQuotes: Record<QuoteCategory, string> = {
          life: 'Your sign brings new perspectives today. Embrace change and welcome fresh opportunities.',
          career: 'Professional opportunities align with your natural talents. Trust your instincts.',
          heartbreak: 'New connections bloom as the cosmos transits your relationship sector. Open your heart.',
          finances: 'Favorable transits create opportunities for financial growth. Trust your instincts.',
          losses: 'Transformation through difficulty brings growth. Find strength in what you\'ve overcome.',
          health: 'The stars support your vitality. Prioritize self-care throughout the day.',
          motivation: 'Powerful energy fuels your ambitions. Set clear intentions and take bold action.',
        };
        setQuotes(sampleQuotes);
        return;
      }

      const generatedQuotes = await generateAllDailyQuotes(userId, birthData, sign);
      setQuotes(generatedQuotes);
      Alert.alert('Success', 'Your daily quotes have been generated and cached!');
    } catch (e: any) {
      console.error('Failed to generate quotes:', e);
      Alert.alert(
        'Generation Failed',
        `Could not generate quotes: ${e?.message || 'Unknown error'}. This might be because the Astrologer API is not configured or unavailable.`,
      );
    } finally {
      setGenerating(false);
    }
  }, [userId, profile]);

  const handleGenerateCategory = useCallback(
    async (category: QuoteCategory) => {
      if (!userId || !profile?.birth_date || !profile?.country) {
        Alert.alert('Error', 'Please complete your profile with birth date and country.');
        return;
      }

      const sign = calculateWesternSign(profile.birth_date);
      if (!sign) {
        Alert.alert('Error', 'Could not determine your zodiac sign.');
        return;
      }

      const birthData = buildBirthDataFromProfile(
        profile.birth_date,
        profile.country,
        profile.first_name,
      );

      if (!birthData) {
        Alert.alert('Error', 'Could not build birth data.');
        return;
      }

      setLoadingQuotes((prev) => ({ ...prev, [category]: true }));
      try {
        const quote = await generateDailyQuote(userId, birthData, sign, category);
        setQuotes((prev) => ({ ...prev, [category]: quote }));
      } catch (e: any) {
        Alert.alert('Error', `Failed to generate quote: ${e?.message || 'Unknown error'}`);
      } finally {
        setLoadingQuotes((prev) => ({ ...prev, [category]: false }));
      }
    },
    [userId, profile],
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  const canGenerate = !!(profile?.birth_date && profile?.country && userWesternSign);
  const selectedWesternGuidance = selectedWesternSign ? guidanceMap.western[selectedWesternSign] : '';
  const westernStatus = selectedWesternSign ? guidanceStatus.western[selectedWesternSign] : undefined;
  const isWesternGuidanceLoading =
    selectedWesternSign ? guidanceLoading.western === selectedWesternSign : false;
  const selectedWesternIcon = selectedWesternSign ? getWesternZodiacIcon(selectedWesternSign) : null;
  const isUserWesternSelected =
    selectedWesternSign && userWesternSign ? selectedWesternSign === userWesternSign : false;

  const selectedChineseGuidance = selectedChineseSign ? guidanceMap.chinese[selectedChineseSign] : '';
  const chineseStatus = selectedChineseSign ? guidanceStatus.chinese[selectedChineseSign] : undefined;
  const isChineseGuidanceLoading =
    selectedChineseSign ? guidanceLoading.chinese === selectedChineseSign : false;
  const selectedChineseEmoji = selectedChineseSign ? getChineseZodiacEmoji(selectedChineseSign) : '';
  const isUserChineseSelected =
    selectedChineseSign && userChineseSign ? selectedChineseSign === userChineseSign : false;

  const buildGuidanceMessage = (
    content: string | undefined,
    status: 'missing' | 'error' | undefined,
    hasSelection: boolean,
  ): string => {
    if (content && content.trim().length > 0) {
      return content;
    }
    if (!hasSelection) {
      return 'Select a sign to begin.';
    }
    if (status === 'missing') {
      return 'Today’s guidance is not available yet. Please check back soon.';
    }
    if (status === 'error') {
      return 'Unable to load guidance right now. Please retry shortly.';
    }
    return 'Guidance will appear here once it becomes available.';
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Daily Quotes</Text>
          <Text style={styles.guidanceSubtitle}>{todayLabel}</Text>
        </View>

        {!canGenerate && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Complete your profile with birth date and country to generate personalized daily quotes.
            </Text>
          </View>
        )}

        <View style={styles.guidanceSection}>
          <View style={styles.guidanceHeaderRow}>
            <View>
              <Text style={styles.guidanceTitle}>
                {isUserWesternSelected ? 'Your Western Sign' : 'Western Sign Today'}
              </Text>
            </View>
            <View style={styles.signPickerContainer}>
              {userWesternSign && !isUserWesternSelected && (
                <TouchableOpacity
                  style={styles.mySignButton}
                  onPress={() => {
                    setSelectedWesternSign(userWesternSign);
                    setShowWesternDropdown(false);
                    loadGuidanceForSign('western', userWesternSign);
                  }}
                >
                  <Text style={styles.mySignButtonText}>My Sign</Text>
                </TouchableOpacity>
              )}
              <View style={styles.dropdownWrapper}>
                <TouchableOpacity
                  style={styles.signSelector}
                  onPress={() => setShowWesternDropdown((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.signSelectorLabel}>{selectedWesternSign || 'Select Sign'}</Text>
                  <MaterialCommunityIcons
                    name={showWesternDropdown ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#111827"
                  />
                </TouchableOpacity>
                {showWesternDropdown && (
                  <View style={styles.signDropdown}>
                    {WESTERN_SIGNS.map((signName) => {
                      const isActive = selectedWesternSign === signName;
                      return (
                        <TouchableOpacity
                          key={signName}
                          style={[styles.signDropdownItem, isActive && styles.signDropdownItemActive]}
                          onPress={() => {
                            setSelectedWesternSign(signName);
                            setShowWesternDropdown(false);
                            loadGuidanceForSign('western', signName);
                          }}
                        >
                          <Text style={[styles.signDropdownItemText, isActive && styles.signDropdownItemTextActive]}>
                            {signName}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          </View>

          <View style={styles.guidanceCard}>
            <View style={styles.guidanceCardHeader}>
              {selectedWesternIcon?.family === 'mci' && (
                <MaterialCommunityIcons
                  name={selectedWesternIcon.name as any}
                  size={28}
                  color="#4c1d95"
                  style={{ marginRight: 12 }}
                />
              )}
              {selectedWesternIcon?.family === 'fa5' && (
                <FontAwesome5
                  name={selectedWesternIcon.name as any}
                  size={24}
                  color="#4c1d95"
                  style={{ marginRight: 12 }}
                />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.guidanceCardTitle}>
                  {selectedWesternSign || 'Select a sign to begin'}
                </Text>
                {isUserWesternSelected && <Text style={styles.guidanceBadge}>Highlighted: My Sign</Text>}
              </View>
              {selectedWesternSign ? (
                <TouchableOpacity
                  style={styles.refreshButton}
                  onPress={() => loadGuidanceForSign('western', selectedWesternSign, { forceRefresh: true })}
                  accessibilityLabel="Refresh western guidance"
                >
                  <MaterialCommunityIcons name="reload" size={20} color="#4c1d95" />
                </TouchableOpacity>
              ) : null}
            </View>
            {isWesternGuidanceLoading ? (
              <View style={styles.guidanceLoadingWrapper}>
                <ActivityIndicator color="#6366f1" />
                <Text style={styles.guidanceLoadingText}>Fetching guidance...</Text>
              </View>
            ) : (
              <Text style={styles.guidanceContent}>
                {buildGuidanceMessage(selectedWesternGuidance, westernStatus, !!selectedWesternSign)}
              </Text>
            )}
          </View>
        </View>


        <View style={[styles.guidanceSection, styles.chineseSection]}>
          <View style={styles.guidanceHeaderRow}>
            <View>
              <Text style={styles.guidanceTitle}>
                {isUserChineseSelected ? 'Your Chinese Sign' : 'Chinese Sign Today'}
              </Text>
            </View>
            <View style={styles.signPickerContainer}>
              {userChineseSign && !isUserChineseSelected && (
                <TouchableOpacity
                  style={styles.mySignButton}
                  onPress={() => {
                    setSelectedChineseSign(userChineseSign);
                    setShowChineseDropdown(false);
                    loadGuidanceForSign('chinese', userChineseSign);
                  }}
                >
                  <Text style={styles.mySignButtonText}>My Sign</Text>
                </TouchableOpacity>
              )}
              <View style={styles.dropdownWrapper}>
                <TouchableOpacity
                  style={styles.signSelector}
                  onPress={() => setShowChineseDropdown((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.signSelectorLabel}>{selectedChineseSign || 'Select Sign'}</Text>
                  <MaterialCommunityIcons
                    name={showChineseDropdown ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#111827"
                  />
                </TouchableOpacity>
                {showChineseDropdown && (
                  <View style={styles.signDropdown}>
                    {CHINESE_SIGNS.map((signName) => {
                      const isActive = selectedChineseSign === signName;
                      return (
                        <TouchableOpacity
                          key={signName}
                          style={[styles.signDropdownItem, isActive && styles.signDropdownItemActive]}
                          onPress={() => {
                            setSelectedChineseSign(signName);
                            setShowChineseDropdown(false);
                            loadGuidanceForSign('chinese', signName);
                          }}
                        >
                          <Text style={[styles.signDropdownItemText, isActive && styles.signDropdownItemTextActive]}>
                            {signName}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          </View>

          <View style={styles.guidanceCard}>
            <View style={styles.guidanceCardHeader}>
              {!!selectedChineseEmoji && (
                <Text style={styles.chineseEmoji}>{selectedChineseEmoji}</Text>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.guidanceCardTitle}>
                  {selectedChineseSign || 'Select a sign to begin'}
                </Text>
                {isUserChineseSelected && <Text style={styles.guidanceBadge}>Highlighted: My Sign</Text>}
              </View>
              {selectedChineseSign ? (
                <TouchableOpacity
                  style={styles.refreshButton}
                  onPress={() => loadGuidanceForSign('chinese', selectedChineseSign, { forceRefresh: true })}
                  accessibilityLabel="Refresh Chinese guidance"
                >
                  <MaterialCommunityIcons name="reload" size={20} color="#4c1d95" />
                </TouchableOpacity>
              ) : null}
            </View>
            {isChineseGuidanceLoading ? (
              <View style={styles.guidanceLoadingWrapper}>
                <ActivityIndicator color="#6366f1" />
                <Text style={styles.guidanceLoadingText}>Fetching guidance...</Text>
              </View>
            ) : (
              <Text style={styles.guidanceContent}>
                {buildGuidanceMessage(selectedChineseGuidance, chineseStatus, !!selectedChineseSign)}
              </Text>
            )}
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    paddingBottom: 120,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  warningBox: {
    backgroundColor: '#fef3c7',
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  warningText: {
    fontSize: 14,
    color: '#92400e',
    lineHeight: 20,
  },
  guidanceSection: {
    marginBottom: 32,
    padding: 20,
    backgroundColor: '#f5f3ff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ddd6fe',
  },
  guidanceHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 16,
  },
  guidanceTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#312e81',
  },
  guidanceSubtitle: {
    fontSize: 14,
    color: '#4c1d95',
    marginTop: 4,
  },
  signPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mySignButton: {
    backgroundColor: '#ede9fe',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c4b5fd',
  },
  mySignButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4c1d95',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  signSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#c4b5fd',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  signSelectorLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  dropdownWrapper: {
    position: 'relative',
  },
  signDropdown: {
    position: 'absolute',
    top: 48,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e7ff',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 6,
    width: 160,
    zIndex: 20,
    paddingVertical: 6,
  },
  signDropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  signDropdownItemActive: {
    backgroundColor: '#ede9fe',
  },
  signDropdownItemText: {
    fontSize: 14,
    color: '#374151',
  },
  signDropdownItemTextActive: {
    color: '#4c1d95',
    fontWeight: '600',
  },
  guidanceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e0e7ff',
    padding: 18,
  },
  guidanceCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  guidanceCardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  guidanceBadge: {
    fontSize: 12,
    color: '#4c1d95',
    marginTop: 2,
    fontWeight: '600',
  },
  refreshButton: {
    padding: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(76, 29, 149, 0.08)',
  },
  guidanceLoadingWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guidanceLoadingText: {
    fontSize: 14,
    color: '#6366f1',
    fontStyle: 'italic',
  },
  guidanceContent: {
    fontSize: 15,
    color: '#1f2937',
    lineHeight: 22,
    marginTop: 4,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 20,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 20,
  },
  quotesSection: {
    gap: 20,
  },
  quoteBlock: {
    gap: 12,
  },
  quotePlaceholder: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#c4b5fd',
  },
  quotePlaceholderLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4c1d95',
    marginBottom: 6,
  },
  quotePlaceholderText: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  quoteActionButton: {
    alignSelf: 'flex-start',
  },
  chineseSection: {
    backgroundColor: '#fdf2f8',
    borderColor: '#fce7f3',
  },
  chineseEmoji: {
    fontSize: 28,
    marginRight: 12,
  },
});

export default DailyQuotesScreen;

