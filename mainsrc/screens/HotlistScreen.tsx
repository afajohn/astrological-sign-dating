import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { supabase } from '../lib/supabase';
import { fetchPublicProfile, PublicProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { calculateAge, formatName } from '../lib/utils/age';
import { removeFromHotlist } from '../lib/hotlist/api';
import { getCompositeCompatibility } from '../lib/compatibility';
import { Button } from '../components/Button';
import ProfileDetailScreen from './ProfileDetailScreen';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

type HotlistItem = {
  profile: PublicProfile;
  photoUrl: string | null;
  compatibility: number;
  westernCompatibility: number;
  chineseCompatibility: number;
};

export const HotlistScreen: React.FC = () => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [mySign, setMySign] = useState<string | null>(null);
  const [myChineseSign, setMyChineseSign] = useState<string | null>(null);
  const [hotlist, setHotlist] = useState<HotlistItem[]>([]);
  const [myHotlistIds, setMyHotlistIds] = useState<string[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedCompatibility, setSelectedCompatibility] = useState<number>(0);
  const [selectedWesternCompatibility, setSelectedWesternCompatibility] = useState<number>(0);
  const [selectedChineseCompatibility, setSelectedChineseCompatibility] = useState<number>(0);

  const loadHotlist = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      // Get my sign
      const { data: myProfile } = await supabase
        .from('profiles')
        .select('western_sign, chinese_sign, hotlist')
        .eq('id', userId)
        .single();

      if (!myProfile) return;

      const sign = myProfile.western_sign ?? null;
      const chineseSign = myProfile.chinese_sign ?? null;
      setMySign(sign);
      setMyChineseSign(chineseSign);

      const hotlistIds = (myProfile.hotlist ?? []) as string[];
      setMyHotlistIds(hotlistIds);
      if (hotlistIds.length === 0) {
        setHotlist([]);
        return;
      }

      // Fetch all profiles in hotlist
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, bio, birth_date, profile_photo, gender, country, western_sign, chinese_sign, vedic_sign')
        .in('id', hotlistIds);

      if (!profiles) {
        setHotlist([]);
        return;
      }

      // Build hotlist items with signed URLs and compatibility
      const items: HotlistItem[] = [];
      for (const profile of profiles) {
        let photoUrl: string | null = null;
        if (profile.profile_photo) {
          try {
            photoUrl = await getSignedUrl('profile-photos', profile.profile_photo);
          } catch (e) {
            console.error('Failed to get signed URL:', e);
          }
        }
        const compatibilityScores = getCompositeCompatibility({
          westernA: sign,
          westernB: profile.western_sign,
          chineseA: chineseSign,
          chineseB: profile.chinese_sign,
        });
        items.push({
          profile: profile as PublicProfile,
          photoUrl,
          compatibility: compatibilityScores.combined,
          westernCompatibility: compatibilityScores.western,
          chineseCompatibility: compatibilityScores.chinese,
        });
      }

      setHotlist(items);
    } catch (e: any) {
      console.error('Failed to load hotlist:', e);
      Alert.alert('Error', 'Failed to load hotlist');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadHotlist();
  }, [loadHotlist]);

  const handleRemove = useCallback(async (profileId: string) => {
    if (!userId) return;
    try {
      await removeFromHotlist(userId, profileId);
      setHotlist((prev) => prev.filter((item) => item.profile.id !== profileId));
      setMyHotlistIds((prev) => prev.filter((id) => id !== profileId));
      Alert.alert('Removed', 'Removed from hotlist');
    } catch (error: any) {
      Alert.alert('Failed', String(error?.message ?? error));
    }
  }, [userId]);

  const handleCardPress = useCallback((item: HotlistItem) => {
    setSelectedProfileId(item.profile.id);
    setSelectedCompatibility(item.compatibility);
    setSelectedWesternCompatibility(item.westernCompatibility);
    setSelectedChineseCompatibility(item.chineseCompatibility);
  }, []);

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

  const renderItem = ({ item }: { item: HotlistItem }) => {
    const name = formatName(item.profile.first_name, item.profile.last_name);
    const age = calculateAge(item.profile.birth_date);
    const westernScore = item.westernCompatibility ?? item.compatibility;
    const chineseScore = item.chineseCompatibility ?? item.compatibility;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => handleCardPress(item)}
      >
        {item.photoUrl ? (
          <Image source={{ uri: item.photoUrl }} style={styles.photo} resizeMode="cover" />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]} />
        )}
        <View style={styles.info}>
          <View style={styles.cardHeader}>
            <Text style={styles.name}>{name}</Text>
            {age !== null && <Text style={styles.age}>{age}</Text>}
          </View>
          {item.profile.western_sign && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              {(() => {
                const spec = getWesternZodiacIcon(item.profile.western_sign);
                return (
                  <>
                    {spec?.family === 'mci' && (
                      <MaterialCommunityIcons name={spec.name as any} size={14} color="rgba(53, 5, 82, 0.77)" />
                    )}
                    {spec?.family === 'fa5' && (
                      <FontAwesome5 name={spec.name as any} size={12} color="rgba(53, 5, 82, 0.77)" />
                    )}
                    <Text style={styles.sign}>{' '}{item.profile.western_sign}</Text>
                  </>
                );
              })()}
              {item.profile.western_sign && item.profile.chinese_sign && (
                <Text style={styles.sign}> | </Text>
              )}
              {item.profile.chinese_sign && (() => {
                const emoji = getChineseZodiacEmoji(item.profile.chinese_sign);
                return (
                  <>
                    {!!emoji && <Text style={styles.sign}>{emoji}</Text>}
                    <Text style={styles.sign}>{' '}{item.profile.chinese_sign}</Text>
                  </>
                );
              })()}
            </View>
          )}
          <View style={styles.compatibilityWrapper}>
          <View style={styles.compatibilityWrapper}>
            <Text style={styles.compatibility}>{item.compatibility}% Compatible</Text>
            <Text style={styles.compatibilityBreakdown}>
              {`Western ${westernScore}% • Chinese ${chineseScore}%`}
            </Text>
          </View>
            <Text style={styles.compatibilityBreakdown}>
              {`Western ${item.westernCompatibility}% • Chinese ${item.chineseCompatibility}%`}
            </Text>
          </View>
          {item.profile.bio && (
            <Text style={styles.bio} numberOfLines={2}>{item.profile.bio}</Text>
          )}
        </View>
        <View style={styles.buttonContainer}>
          <Button
            title="Remove"
            onPress={() => handleRemove(item.profile.id)}
            variant="danger"
            size="small"
            accessibilityLabel="Remove from hotlist"
          />
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  if (selectedProfileId) {
    return (
      <ProfileDetailScreen
        profileId={selectedProfileId}
        mySign={mySign}
        myChineseSign={myChineseSign}
        myHotlist={myHotlistIds}
        compatibility={selectedCompatibility}
        westernCompatibility={selectedWesternCompatibility}
        chineseCompatibility={selectedChineseCompatibility}
        onBack={handleBackFromDetail}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Hotlist</Text>
        <Text style={styles.subtitle}>{hotlist.length} {hotlist.length === 1 ? 'person' : 'people'}</Text>
      </View>
      {hotlist.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>❤️</Text>
          <Text style={styles.emptyText}>Your hotlist is empty</Text>
          <Text style={styles.emptySubtext}>Swipe right on profiles in Explore to add them</Text>
        </View>
      ) : (
        <FlatList
          data={hotlist}
          renderItem={renderItem}
          keyExtractor={(item) => item.profile.id}
          contentContainerStyle={[styles.list, { paddingBottom: 100 }]}
          refreshing={loading}
          onRefresh={loadHotlist}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  list: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  photoPlaceholder: {
    backgroundColor: '#e5e7eb',
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    marginRight: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginRight: 8,
  },
  age: {
    fontSize: 16,
    color: '#6b7280',
  },
  sign: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  compatibility: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '600',
    marginBottom: 4,
  },
  compatibilityWrapper: {
    marginBottom: 4,
  },
  compatibilityBreakdown: {
    fontSize: 11,
    color: '#6b7280',
  },
  bio: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  buttonContainer: {
    alignSelf: 'flex-start',
  },
});

export default HotlistScreen;

