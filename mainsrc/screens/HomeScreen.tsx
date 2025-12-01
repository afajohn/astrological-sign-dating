import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { fetchMyProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { calculateAge } from '../lib/utils/age';
import { Button } from '../components/Button';
import { calculateWesternSign, calculateChineseSign } from '../lib/utils/signCalculator';
import { deleteAccount } from '../lib/account/deleteAccount';
import { Alert } from 'react-native';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

type HomeScreenProps = {
  onNavigateToEdit: () => void;
  onNavigateToPhoto: () => void;
  onNavigateToConversation?: (targetUserId: string) => void;
};

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateToEdit, onNavigateToPhoto, onNavigateToConversation }) => {
  const { session, signOut } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutInProgress = React.useRef(false);

  const westernSign = useMemo(() => {
    if (profile?.western_sign) {
      return profile.western_sign;
    }
    if (profile?.birth_date) {
      return calculateWesternSign(profile.birth_date);
    }
    return null;
  }, [profile?.western_sign, profile?.birth_date]);

  const chineseSign = useMemo(() => {
    if (profile?.chinese_sign) {
      return profile.chinese_sign;
    }
    if (profile?.birth_date) {
      return calculateChineseSign(profile.birth_date);
    }
    return null;
  }, [profile?.chinese_sign, profile?.birth_date]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userId) return;
      setLoading(true);
      try {
        const data = await fetchMyProfile(userId);
        if (!mounted) return;
        setProfile(data);
        if (data?.profile_photo) {
          const url = await getSignedUrl('profile-photos', data.profile_photo);
          if (mounted) setPhotoUrl(url);
        } else {
          setPhotoUrl(null);
        }

      } catch (e: any) {
        console.error('Failed to load profile:', e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }

  const displayName = profile
    ? [profile.first_name ?? '', profile.last_name ?? ''].filter(Boolean).join(' ').trim() || 'Your Profile'
    : 'Your Profile';
  const age = profile?.birth_date ? calculateAge(profile.birth_date) : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.photo} />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]} />
        )}
        <Text style={styles.name}>{displayName}</Text>
        {age !== null && <Text style={styles.age}>{age} years old</Text>}
        {(westernSign || chineseSign) && (
          <View style={styles.signsRow}>
            {westernSign && (() => {
              const spec = getWesternZodiacIcon(westernSign);
              return (
                <View style={styles.signGroup}>
                  {spec?.family === 'mci' && (
                    <MaterialCommunityIcons name={spec.name as any} size={16} color="rgba(53, 5, 82, 0.77)" style={styles.signIcon} />
                  )}
                  {spec?.family === 'fa5' && (
                    <FontAwesome5 name={spec.name as any} size={14} color="rgba(53, 5, 82, 0.77)" style={styles.signIcon} />
                  )}
                  <Text style={styles.signText}>{westernSign}</Text>
                </View>
              );
            })()}
            {westernSign && chineseSign && <Text style={styles.signSeparator}>•</Text>}
            {chineseSign && (
              <View style={styles.signGroup}>
                {(() => {
                  const emoji = getChineseZodiacEmoji(chineseSign);
                  return emoji ? <Text style={styles.signEmoji}>{emoji}</Text> : null;
                })()}
                <Text style={styles.signText}>{chineseSign}</Text>
              </View>
            )}
          </View>
        )}
        {profile?.bio && <Text style={styles.bio}>{profile.bio}</Text>}
      </View>

      <View style={styles.section}>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Gender:</Text>
          <Text style={styles.value}>{profile?.gender || 'Not set'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Seeking:</Text>
          <Text style={styles.value}>{profile?.seeking || 'Not set'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Country:</Text>
          <Text style={styles.value}>{profile?.country || 'Not set'}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button title="Edit Profile" onPress={onNavigateToEdit} variant="primary" fullWidth size="large" />
        <Button title="Change Photo" onPress={onNavigateToPhoto} variant="outline" fullWidth size="large" />
      </View>

      {/* Account Settings Section */}
      <View style={styles.settingsSection}>
        <Text style={styles.settingsTitle}>Account Settings</Text>
        
        <View style={styles.settingsItem}>
          <Text style={styles.settingsLabel}>Sign Out</Text>
          <Text style={styles.settingsDescription}>Sign out of your account</Text>
          <Button
            title="Sign Out"
            size="large"
            onPress={async () => {
              if (signOutInProgress.current || signingOut) {
                return;
              }
              try {
                signOutInProgress.current = true;
                setSigningOut(true);
                await signOut();
              } catch (error: any) {
                setSigningOut(false);
                signOutInProgress.current = false;
                Alert.alert(
                  'Sign Out Failed',
                  error?.message || 'Failed to sign out. Please check your connection and try again.',
                  [{ text: 'OK' }]
                );
              }
            }}
            variant="secondary"
            fullWidth
            disabled={signingOut || signOutInProgress.current}
            loading={signingOut}
            style={{ marginTop: 8 }}
          />
        </View>

        <View style={[styles.settingsItem, styles.dangerZone]}>
          <Text style={styles.dangerZoneTitle}>Danger Zone</Text>
          <Text style={styles.settingsDescription}>
            Permanently delete your account and all associated data. This action cannot be undone.
          </Text>
          <Button
            title="Delete Account"
            size="large"
            onPress={() => {
              if (!userId) {
                Alert.alert('Error', 'User ID not found.');
                return;
              }
              Alert.alert(
                'Delete Account',
                'This will permanently delete your profile, photos, and all associated data. This action cannot be undone.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                      Alert.alert(
                        'Final Confirmation',
                        'Are you absolutely sure? All your data will be permanently deleted.',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Yes, Delete',
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                setDeleting(true);
                                await deleteAccount(userId);
                              } catch (e: any) {
                                setDeleting(false);
                                Alert.alert('Deletion Failed', String(e?.message ?? e));
                              }
                            },
                          },
                        ],
                      );
                    },
                  },
                ],
              );
            }}
            disabled={deleting}
            loading={deleting}
            variant="danger"
            fullWidth
            style={{ marginTop: 8 }}
          />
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
    alignItems: 'center',
    marginBottom: 32,
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 16,
  },
  photoPlaceholder: {
    backgroundColor: '#e5e7eb',
  },
  name: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  age: {
    fontSize: 18,
    color: '#6b7280',
    marginBottom: 12,
  },
  bio: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 8,
  },
  signsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  signGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signIcon: {
    marginRight: 2,
  },
  signEmoji: {
    fontSize: 16,
    color: 'rgba(53, 5, 82, 0.77)',
  },
  signText: {
    fontSize: 16,
    color: '#4b5563',
    fontWeight: '600',
  },
  signSeparator: {
    fontSize: 16,
    color: '#9ca3af',
  },
  section: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  value: {
    fontSize: 16,
    color: '#6b7280',
  },
  actions: {
    gap: 12,
    fontSize: 18
  },
  settingsSection: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  settingsItem: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  settingsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  settingsDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
    lineHeight: 20,
  },
  dangerZone: {
    borderTopWidth: 1,
    borderTopColor: '#fee2e2',
    paddingTop: 16,
    marginTop: 8,
  },
  dangerZoneTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
    marginBottom: 4,
  },
});

