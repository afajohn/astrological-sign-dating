import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { fetchMyProfile, upsertMyProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { Button } from '../components/Button';
import { calculateWesternSign, calculateChineseSign } from '../lib/utils/signCalculator';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

type ProfileScreenProps = {
  onBack?: () => void;
};

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onBack }) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [birthDate, setBirthDate] = useState(''); // YYYY-MM-DD
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [gender, setGender] = useState<string>('');
  const [country, setCountry] = useState<string>('');
  const [seeking, setSeeking] = useState<string>('');

  const currentWesternSign = useMemo(() => (birthDate ? calculateWesternSign(birthDate) : null), [birthDate]);
  const currentChineseSign = useMemo(() => (birthDate ? calculateChineseSign(birthDate) : null), [birthDate]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userId) return;
      setLoading(true);
      try {
        const profile = await fetchMyProfile(userId);
        if (mounted && profile) {
          setFirstName(profile.first_name ?? '');
          setLastName(profile.last_name ?? '');
          setBio(profile.bio ?? '');
          setBirthDate(profile.birth_date ?? '');
          if (profile.profile_photo) {
            const url = await getSignedUrl('profile-photos', profile.profile_photo);
            if (mounted) setPhotoUrl(url);
          } else {
            setPhotoUrl(null);
          }
          setGender(profile.gender ?? '');
          setCountry(profile.country ?? '');
          setSeeking(profile.seeking ?? '');
        }
      } catch (e: any) {
        Alert.alert('Load failed', String(e?.message ?? e));
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);

  const handleSave = useCallback(async () => {
    if (!userId) return;
    if (bio.length > 500) {
      Alert.alert('Validation', 'Bio must be 500 characters or fewer.');
      return;
    }
    // rudimentary YYYY-MM-DD check
    if (birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
      Alert.alert('Validation', 'Birth date must be in format YYYY-MM-DD.');
      return;
    }
    if (!gender || !['male','female'].includes(gender)) {
      Alert.alert('Validation', 'Please select gender.');
      return;
    }
    if (!country || !['Philippines','Thailand'].includes(country)) {
      Alert.alert('Validation', 'Country must be Philippines or Thailand.');
      return;
    }
    if (!seeking || !['male','female'].includes(seeking)) {
      Alert.alert('Validation', 'Please select who you are seeking.');
      return;
    }
    try {
      setLoading(true);
      
      // Calculate signs from birth date
      const westernSign = birthDate ? calculateWesternSign(birthDate) : null;
      const chineseSign = birthDate ? calculateChineseSign(birthDate) : null;
      
      await upsertMyProfile(
        userId,
        {
          email: session?.user.email ?? undefined,
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
          bio: bio.trim() || null,
          birth_date: birthDate || null,
          gender,
          country,
          seeking,
        },
        {
          western_sign: westernSign,
          chinese_sign: chineseSign,
        }
      );
      
      const signInfo = [];
      if (westernSign) signInfo.push(`Western: ${westernSign}`);
      if (chineseSign) signInfo.push(`Chinese: ${chineseSign}`);
      
      const message = signInfo.length > 0
        ? `Your profile has been saved.\n\n${signInfo.join('\n')}`
        : 'Your profile has been saved.';
      
      Alert.alert('Saved', message);
    } catch (e: any) {
      Alert.alert('Save failed', String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }, [birthDate, bio, firstName, lastName, gender, country, seeking, userId, session]);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        )}
        <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '700', flex: 1 }}>Edit Profile</Text>
      </View>
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} style={{ width: 120, height: 120, borderRadius: 60, marginBottom: 12, alignSelf: 'center' }} />
      ) : (
        <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: '#e5e7eb', marginBottom: 12, alignSelf: 'center' }} />
      )}
      <Text style={{ marginBottom: 6 }}>First name</Text>
      <TextInput
        accessibilityLabel="First name"
        placeholder="John"
        value={firstName}
        onChangeText={setFirstName}
        style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, marginBottom: 12 }}
      />
      <Text style={{ marginBottom: 6 }}>Last name</Text>
      <TextInput
        accessibilityLabel="Last name"
        placeholder="Doe"
        value={lastName}
        onChangeText={setLastName}
        style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, marginBottom: 12 }}
      />
      <View style={styles.signSummary}>
        <Text style={styles.signSummaryTitle}>Astrological Signs</Text>
        {currentWesternSign || currentChineseSign ? (
          <View>
            {currentWesternSign && (() => {
              const spec = getWesternZodiacIcon(currentWesternSign);
              return (
                <View style={styles.signRow}>
                  <Text style={styles.signLabel}>Western</Text>
                  <View style={styles.signValueWrapper}>
                    {spec?.family === 'mci' && (
                      <MaterialCommunityIcons name={spec.name as any} size={16} color="rgba(53, 5, 82, 0.77)" style={styles.signIcon} />
                    )}
                    {spec?.family === 'fa5' && (
                      <FontAwesome5 name={spec.name as any} size={14} color="rgba(53, 5, 82, 0.77)" style={styles.signIcon} />
                    )}
                    <Text style={styles.signValueText}>{currentWesternSign}</Text>
                  </View>
                </View>
              );
            })()}
            {currentChineseSign && (
              <View style={styles.signRow}>
                <Text style={styles.signLabel}>Chinese</Text>
                <View style={styles.signValueWrapper}>
                  {(() => {
                    const emoji = getChineseZodiacEmoji(currentChineseSign);
                    return emoji ? (
                      <Text style={styles.signEmoji}>{emoji}</Text>
                    ) : null;
                  })()}
                  <Text style={styles.signValueText}>{currentChineseSign}</Text>
                </View>
              </View>
            )}
          </View>
        ) : (
          <Text style={styles.signPlaceholder}>Add your birth date to calculate your western and Chinese signs.</Text>
        )}
      </View>
      <Text style={{ marginBottom: 6 }}>Bio</Text>
      <TextInput
        accessibilityLabel="Bio"
        placeholder="Tell others about you"
        value={bio}
        onChangeText={setBio}
        multiline
        numberOfLines={4}
        style={{ borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, marginBottom: 12, minHeight: 100, textAlignVertical: 'top' }}
      />
      <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8, color: '#111827' }}>Birth Date</Text>
      {birthDate && (
        <View style={{ marginBottom: 12, padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 4 }}>Calculated Signs:</Text>
          {currentWesternSign || currentChineseSign ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
              {currentWesternSign && (() => {
                const spec = getWesternZodiacIcon(currentWesternSign);
                return (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8, marginBottom: 4 }}>
                    <Text style={{ fontSize: 14, color: '#111827' }}>Western:</Text>
                    {spec?.family === 'mci' && (
                      <MaterialCommunityIcons name={spec.name as any} size={14} color="rgba(53, 5, 82, 0.77)" style={{ marginLeft: 6 }} />
                    )}
                    {spec?.family === 'fa5' && (
                      <FontAwesome5 name={spec.name as any} size={12} color="rgba(53, 5, 82, 0.77)" style={{ marginLeft: 6 }} />
                    )}
                    <Text style={{ fontSize: 14, color: '#111827', marginLeft: 6 }}>{currentWesternSign}</Text>
                  </View>
                );
              })()}
              {currentChineseSign && (() => {
                const emoji = getChineseZodiacEmoji(currentChineseSign);
                return (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8, marginBottom: 4 }}>
                    <Text style={{ fontSize: 14, color: '#111827' }}>Chinese:</Text>
                    {!!emoji && <Text style={{ fontSize: 14, color: 'rgba(53, 5, 82, 0.77)', marginLeft: 6 }}>{emoji}</Text>}
                    <Text style={{ fontSize: 14, color: '#111827', marginLeft: 6 }}>{currentChineseSign}</Text>
                  </View>
                );
              })()}
            </View>
          ) : (
            <Text style={{ fontSize: 14, color: '#9ca3af', fontStyle: 'italic' }}>Unable to calculate signs</Text>
          )}
        </View>
      )}
      <TouchableOpacity
        accessibilityLabel="Pick birth date"
        onPress={() => setShowDatePicker(true)}
        style={{
          backgroundColor: '#f9fafb',
          borderWidth: 2,
          borderColor: birthDate ? '#111827' : '#d1d5db',
          borderRadius: 12,
          padding: 16,
          marginBottom: 20,
          
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        activeOpacity={0.7}
      >
        <View style={{ flex: 1 }}>
          {birthDate ? (
            <View>
              <Text style={{ fontSize: 18, color: '#111827', fontWeight: '600', marginBottom: 2 }}>
                {(() => {
                  const date = new Date(birthDate);
                  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                })()}
              </Text>
              <Text style={{ fontSize: 12, color: '#6b7280' }}>{birthDate}</Text>
            </View>
          ) : (
            <Text style={{ fontSize: 16, color: '#6b7280' }}>Tap to select your birth date</Text>
          )}
        </View>
        <Text style={{ fontSize: 24, marginLeft: 12 }}>📅</Text>
      </TouchableOpacity>
      {showDatePicker && (
        <View style={{ marginBottom: 20, backgroundColor: '#f9fafb', borderRadius: 12, padding: 12 }}>
          <DateTimePicker
            value={birthDate && /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? new Date(birthDate) : new Date('1990-01-01')}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_, date) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (date) {
                const yyyy = String(date.getFullYear());
                const mm = String(date.getMonth() + 1).padStart(2, '0');
                const dd = String(date.getDate()).padStart(2, '0');
                setBirthDate(`${yyyy}-${mm}-${dd}`);
              }
            }}
            style={{ alignSelf: 'center' }}
          />
          {Platform.OS === 'ios' && (
            <Button
              title="Done"
              onPress={() => setShowDatePicker(false)}
              variant="primary"
              fullWidth
              style={{ marginTop: 12 }}
            />
          )}
        </View>
      )}
      <Text style={{ marginBottom: 6 }}>Gender</Text>
      <View style={{ flexDirection: 'row', marginBottom: 12 }}>
        {['male','female'].map((g) => (
          <TouchableOpacity key={g} onPress={() => setGender(g)} accessibilityLabel={`Select ${g}`} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: gender === g ? '#111827' : '#d1d5db', marginRight: 8 }}>
            <Text style={{ color: gender === g ? '#111827' : '#374151', fontWeight: gender === g ? '700' : '400' }}>{g}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ marginBottom: 6 }}>Country</Text>
      <View style={{ flexDirection: 'row', marginBottom: 20 }}>
        {['Philippines','Thailand'].map((c) => (
          <TouchableOpacity key={c} onPress={() => setCountry(c)} accessibilityLabel={`Select ${c}`} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: country === c ? '#111827' : '#d1d5db', marginRight: 8 }}>
            <Text style={{ color: country === c ? '#111827' : '#374151', fontWeight: country === c ? '700' : '400' }}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ marginBottom: 6 }}>Seeking</Text>
      <View style={{ flexDirection: 'row', marginBottom: 20 }}>
        {['male','female'].map((s) => (
          <TouchableOpacity key={s} onPress={() => setSeeking(s)} accessibilityLabel={`Seek ${s}`} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: seeking === s ? '#111827' : '#d1d5db', marginRight: 8 }}>
            <Text style={{ color: seeking === s ? '#111827' : '#374151', fontWeight: seeking === s ? '700' : '400' }}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Button
        title="Save Profile"
        onPress={handleSave}
        disabled={loading}
        loading={loading}
        fullWidth
        variant="primary"
      />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  backButton: {
    backgroundColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
    marginRight: 12,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  signSummary: {
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 16,
  },
  signSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  signRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  signLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  signValueWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signIcon: {
    marginRight: 8,
  },
  signEmoji: {
    fontSize: 18,
    color: 'rgba(53, 5, 82, 0.77)',
    marginRight: 8,
  },
  signValueText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  signPlaceholder: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
  },
});

export default ProfileScreen;


