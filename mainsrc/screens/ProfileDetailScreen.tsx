import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { ActivityIndicator, Alert, BackHandler, Dimensions, FlatList, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';
import { fetchPublicProfile, PublicProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { calculateAge, formatName } from '../lib/utils/age';
import { addToHotlist, removeFromHotlist, isInHotlist } from '../lib/hotlist/api';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { getCompositeCompatibility } from '../lib/compatibility';
import { fetchAstrologyDescription } from '../lib/astrology/api';
import { fetchQuote } from '../lib/astrology/quotesApi';
import { getDailyGuidanceForSign } from '../lib/astrology/dailyCache';
import { DailyQuoteCard } from '../components/DailyQuoteCard';
import { getCountryDefaults, parseBirthDate } from '../lib/utils/location';
import { BirthData } from '../lib/astrology/astrologerApi';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type ProfileDetailScreenProps = {
  profileId: string;
  mySign: string | null;
  myChineseSign?: string | null;
  myHotlist: string[];
  compatibility?: number; // Made optional, will recalculate
  westernCompatibility?: number;
  chineseCompatibility?: number;
  onBack: () => void;
  onNavigateToConversation?: (targetUserId: string, compatibility?: number) => void;
};

export const ProfileDetailScreen: React.FC<ProfileDetailScreenProps> = ({
  profileId,
  mySign,
  myChineseSign,
  myHotlist,
  compatibility: compatibilityProp,
  westernCompatibility: westernCompatibilityProp,
  chineseCompatibility: chineseCompatibilityProp,
  onBack,
  onNavigateToConversation,
}) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Array<{ path: string; url: string | null }>>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isInMyHotlist, setIsInMyHotlist] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalPhotoIndex, setModalPhotoIndex] = useState(0);
  const [astrologyDescription, setAstrologyDescription] = useState<string | null>(null);
  const [loadingDescription, setLoadingDescription] = useState(false);
  const [dailyQuote, setDailyQuote] = useState<string | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const photoFlatListRef = useRef<FlatList>(null);
  const modalFlatListRef = useRef<FlatList>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchPublicProfile(profileId);
        if (!mounted || !data) return;
        setProfile(data);
        setIsInMyHotlist(isInHotlist(myHotlist, profileId));

        // Load all photos
        const photoPaths = (data.photos ?? []) as string[];
        
        // If profile_photo exists but isn't in photos array, add it first (migration)
        let allPhotos = [...photoPaths];
        if (data.profile_photo && !photoPaths.includes(data.profile_photo)) {
          allPhotos = [data.profile_photo, ...photoPaths];
        }
        
        // If no photos array but profile_photo exists, use that
        if (allPhotos.length === 0 && data.profile_photo) {
          allPhotos = [data.profile_photo];
        }

        // Load signed URLs for all photos, filter out ones without URLs
        const photosWithUrls: Array<{ path: string; url: string | null }> = [];
        for (const path of allPhotos) {
          try {
            const url = await getSignedUrl('profile-photos', path);
            if (url) {
              photosWithUrls.push({ path, url });
            }
          } catch (e) {
            console.error('Failed to get signed URL for', path, e);
          }
        }
        
        if (mounted) {
          setPhotoUrls(photosWithUrls);
          // Find index of profile photo if it exists
          if (data.profile_photo && photosWithUrls.length > 0) {
            const profilePhotoIndex = photosWithUrls.findIndex((p) => p.path === data.profile_photo);
            if (profilePhotoIndex >= 0) {
              setCurrentPhotoIndex(profilePhotoIndex);
            }
          }
          
          // Load western astrology description if sign is available
          if (data.western_sign) {
            setLoadingDescription(true);
            try {
              const desc = await fetchAstrologyDescription('western', data.western_sign);
              if (mounted) {
                setAstrologyDescription(desc?.description ?? null);
              }
            } catch (e) {
              console.error('Failed to load astrology description:', e);
            } finally {
              if (mounted) {
                setLoadingDescription(false);
              }
            }
          }

          // Load daily quote for the profile being viewed
          if (mounted) {
            setDailyQuote(null);
            setLoadingQuote(false);
          }

          if (data.western_sign) {
            setLoadingQuote(true);
            try {
              const today = new Date().toISOString().split('T')[0];
              const cachedGuidance = await getDailyGuidanceForSign(data.western_sign, today);
              if (cachedGuidance) {
                if (mounted) {
                  setDailyQuote(cachedGuidance);
                }
                return;
              }

              const quote = await fetchQuote(
                profileId,
                'western',
                today,
                'life',
                undefined,
                data.western_sign,
              );
              if (mounted) {
                setDailyQuote(quote?.content ?? null);
              }
            } catch (e) {
              console.error('Failed to load daily quote:', e);
            } finally {
              if (mounted) {
                setLoadingQuote(false);
              }
            }
          }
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
  }, [profileId, myHotlist]);

  // Scroll to profile photo when photos are loaded
  useEffect(() => {
    if (photoUrls.length > 0 && currentPhotoIndex >= 0 && photoFlatListRef.current) {
      // Small delay to ensure FlatList is rendered
      const timer = setTimeout(() => {
        photoFlatListRef.current?.scrollToIndex({
          index: currentPhotoIndex,
          animated: false,
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [photoUrls.length, currentPhotoIndex]);

  // Scroll modal to correct photo when it opens
  useEffect(() => {
    if (modalVisible && modalPhotoIndex >= 0 && modalFlatListRef.current) {
      const timer = setTimeout(() => {
        modalFlatListRef.current?.scrollToIndex({
          index: modalPhotoIndex,
          animated: false,
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [modalVisible, modalPhotoIndex]);

  // Recalculate compatibility to ensure consistency - always calculate fresh
  // Must be called before any conditional returns to follow Rules of Hooks
  const compatibilityScores = useMemo(() => {
    if (!profile) {
      const combined = compatibilityProp ?? 50;
      return {
        combined,
        western: westernCompatibilityProp ?? combined,
        chinese: chineseCompatibilityProp ?? combined,
      };
    }
    return getCompositeCompatibility({
      westernA: mySign,
      westernB: profile.western_sign,
      chineseA: myChineseSign,
      chineseB: profile.chinese_sign,
    });
  }, [
    profile,
    mySign,
    myChineseSign,
    compatibilityProp,
    westernCompatibilityProp,
    chineseCompatibilityProp,
  ]);

  const compatibility = compatibilityScores.combined;

  const handleToggleHotlist = useCallback(async () => {
    if (!userId) return;
    try {
      if (isInMyHotlist) {
        await removeFromHotlist(userId, profileId);
        setIsInMyHotlist(false);
      } else {
        await addToHotlist(userId, profileId);
        setIsInMyHotlist(true);
      }
    } catch (e: any) {
      Alert.alert('Failed', String(e?.message ?? e));
    }
  }, [userId, profileId, isInMyHotlist]);

  const handleMessage = useCallback(() => {
    if (onNavigateToConversation && profileId) {
      // Pass compatibility score for intro message requirement
      onNavigateToConversation(profileId, compatibility);
    }
  }, [onNavigateToConversation, profileId, compatibility]);

  const handleImagePress = useCallback(() => {
    setModalPhotoIndex(currentPhotoIndex);
    setModalVisible(true);
  }, [currentPhotoIndex]);

  const handleModalClose = useCallback(() => {
    setModalVisible(false);
  }, []);

  const handleModalScroll = useCallback((event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setModalPhotoIndex(index);
  }, []);

  // Handle Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // If modal is open, close it first
      if (modalVisible) {
        handleModalClose();
        return true; // Prevent default behavior
      }

      // Otherwise, go back to previous screen
      onBack();
      return true; // Prevent default behavior
    });

    return () => backHandler.remove();
  }, [modalVisible, handleModalClose, onBack]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Text style={{ color: '#6b7280' }}>Profile not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const name = formatName(profile.first_name, profile.last_name);
  const age = calculateAge(profile.birth_date);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 120 }}>
        {photoUrls.length > 0 && (
          <View style={{ width: '100%', height: 400, position: 'relative' }}>
            <FlatList
              ref={photoFlatListRef}
              data={photoUrls}
              horizontal
              pagingEnabled={photoUrls.length > 1}
              scrollEnabled={photoUrls.length > 1}
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, index) => `${item.path}-${index}`}
              onMomentumScrollEnd={(event) => {
                const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setCurrentPhotoIndex(index);
              }}
              getItemLayout={(data, index) => ({
                length: SCREEN_WIDTH,
                offset: SCREEN_WIDTH * index,
                index,
              })}
              onScrollToIndexFailed={(info) => {
                // Fallback: scroll to offset if index scroll fails
                const wait = new Promise((resolve) => setTimeout(resolve, 500));
                wait.then(() => {
                  photoFlatListRef.current?.scrollToOffset({
                    offset: info.averageItemLength * info.index,
                    animated: false,
                  });
                });
              }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={handleImagePress}
                  style={{ width: SCREEN_WIDTH, height: 400 }}
                >
                  <Image source={{ uri: item.url! }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                </TouchableOpacity>
              )}
            />
            {photoUrls.length > 1 && (
              <>
                <View style={styles.photoIndicator}>
                  <Text style={styles.photoIndicatorText}>
                    {currentPhotoIndex + 1} / {photoUrls.length}
                  </Text>
                </View>
                <View style={styles.photoDots}>
                  {photoUrls.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.dot,
                        index === currentPhotoIndex && styles.dotActive,
                      ]}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        )}
        <View style={{ padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 }}>
          <Text style={{ fontSize: 32, fontWeight: '700', marginRight: 12 }}>{name}</Text>
          {age !== null && <Text style={{ fontSize: 24, color: '#6b7280' }}>{age}</Text>}
        </View>
        {(profile.western_sign || profile.chinese_sign) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 12 }}>
            {profile.western_sign && (() => {
              const spec = getWesternZodiacIcon(profile.western_sign);
              return (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {spec?.family === 'mci' && (
                    <MaterialCommunityIcons name={spec.name as any} size={18} color="rgba(53, 5, 82, 0.77)" />
                  )}
                  {spec?.family === 'fa5' && (
                    <FontAwesome5 name={spec.name as any} size={16} color="rgba(53, 5, 82, 0.77)" />
                  )}
                  <Text style={{ fontSize: 18, color: '#6b7280' }}>{' '}{profile.western_sign}</Text>
                </View>
              );
            })()}
            {profile.western_sign && profile.chinese_sign && (
              <Text style={{ fontSize: 18, color: '#6b7280' }}> • </Text>
            )}
            {profile.chinese_sign && (() => {
              const emoji = getChineseZodiacEmoji(profile.chinese_sign);
              return (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {!!emoji && <Text style={{ fontSize: 18, color: 'rgba(53, 5, 82, 0.77)' }}>{emoji}</Text>}
                  <Text style={{ fontSize: 18, color: '#6b7280' }}>{' '}{profile.chinese_sign}</Text>
                </View>
              );
            })()}
          </View>
        )}
        <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 }}>
          {compatibility}% Compatible
        </Text>
        <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 4 }}>
          {`Western ${compatibilityScores.western}% • Chinese ${compatibilityScores.chinese}%`}
        </Text>
        <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 24 }}>
          {profile.country} • {profile.gender}
        </Text>

        {profile.bio && (
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>About</Text>
            <Text style={{ fontSize: 15, color: '#374151', lineHeight: 22 }}>{profile.bio}</Text>
          </View>
        )}

        {profile.western_sign && (
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
              {profile.western_sign} Profile
            </Text>
            {loadingDescription ? (
              <ActivityIndicator size="small" color="#6b7280" />
            ) : astrologyDescription ? (
              <Text style={{ fontSize: 15, color: '#374151', lineHeight: 22 }}>
                {astrologyDescription}
              </Text>
            ) : (
              <Text style={{ fontSize: 14, color: '#9ca3af', fontStyle: 'italic' }}>
                Astrology description not available
              </Text>
            )}
          </View>
        )}

        

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
          <TouchableOpacity
            accessibilityLabel={isInMyHotlist ? 'Remove from hotlist' : 'Add to hotlist'}
            onPress={handleToggleHotlist}
            style={{
              flex: 1,
              backgroundColor: isInMyHotlist ? '#dc2626' : '#111827',
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>
              {isInMyHotlist ? '❤️ In Hotlist' : '❤️ Add to Hotlist'}
            </Text>
          </TouchableOpacity>
          {compatibility >= 75 && (
            <TouchableOpacity
              accessibilityLabel="Send message"
              onPress={handleMessage}
              style={{
                flex: 1,
                backgroundColor: '#2563eb',
                padding: 16,
                borderRadius: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>💬 Send Message</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      </ScrollView>

      {/* Full-screen image modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleModalClose}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={handleModalClose}
            accessibilityLabel="Close image viewer"
          >
            <Text style={styles.modalCloseText}>✕</Text>
          </TouchableOpacity>
          <FlatList
            ref={modalFlatListRef}
            data={photoUrls}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `modal-${item.path}-${index}`}
            onMomentumScrollEnd={handleModalScroll}
            getItemLayout={(data, index) => ({
              length: SCREEN_WIDTH,
              offset: SCREEN_WIDTH * index,
              index,
            })}
            onScrollToIndexFailed={(info) => {
              const wait = new Promise((resolve) => setTimeout(resolve, 500));
              wait.then(() => {
                modalFlatListRef.current?.scrollToOffset({
                  offset: info.averageItemLength * info.index,
                  animated: false,
                });
              });
            }}
            renderItem={({ item }) => (
              <View style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, justifyContent: 'center', alignItems: 'center' }}>
                <Image
                  source={{ uri: item.url! }}
                  style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT }}
                  resizeMode="contain"
                />
              </View>
            )}
          />
          {photoUrls.length > 1 && (
            <View style={styles.modalIndicator}>
              <Text style={styles.modalIndicatorText}>
                {modalPhotoIndex + 1} / {photoUrls.length}
              </Text>
            </View>
          )}
          {photoUrls.length > 1 && (
            <View style={styles.modalDots}>
              {photoUrls.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.modalDot,
                    index === modalPhotoIndex && styles.modalDotActive,
                  ]}
                />
              ))}
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    backgroundColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  photoIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  photoIndicatorText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  photoDots: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: '#fff',
    width: 24,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '600',
  },
  modalIndicator: {
    position: 'absolute',
    top: 60,
    left: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  modalIndicatorText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalDots: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    zIndex: 10,
  },
  modalDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  modalDotActive: {
    backgroundColor: '#fff',
    width: 24,
  },
});

export default ProfileDetailScreen;

