import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { validatePickedImage } from '../lib/image/validateImage';
import { uploadProfileImage } from '../lib/storage/uploadImage';
import { fetchMyProfile, addPhotoToProfile, removePhotoFromProfile, setProfilePhoto } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { Button } from '../components/Button';

type ProfilePhotoScreenProps = {
  onBack?: () => void;
};

type PhotoItem = {
  path: string;
  url: string | null;
};

export const ProfilePhotoScreen: React.FC<ProfilePhotoScreenProps> = ({ onBack }) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [profilePhoto, setProfilePhotoState] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);

  const bucket = useMemo(() => 'profile-photos', []);

  const loadPhotos = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const profile = await fetchMyProfile(userId);
      if (!profile) {
        setPhotos([]);
        setProfilePhotoState(null);
        return;
      }

      let photoPaths = (profile.photos ?? []) as string[];
      const profilePhotoPath = profile.profile_photo;
      
      // Migration: If profile_photo exists but isn't in photos array, add it
      if (profilePhotoPath && !photoPaths.includes(profilePhotoPath)) {
        photoPaths = [profilePhotoPath, ...photoPaths];
        // Update the database to include it
        try {
          await addPhotoToProfile(userId, profilePhotoPath);
        } catch (e) {
          console.error('Failed to migrate profile_photo to photos array:', e);
        }
      }
      
      setProfilePhotoState(profilePhotoPath);

      // Load signed URLs for all photos
      const photoItems: PhotoItem[] = [];
      for (const path of photoPaths) {
        try {
          const url = await getSignedUrl(bucket, path);
          photoItems.push({ path, url });
        } catch (e) {
          console.error('Failed to get signed URL for', path, e);
          photoItems.push({ path, url: null });
        }
      }
      setPhotos(photoItems);
    } catch (e: any) {
      Alert.alert('Failed to load photos', String(e?.message ?? e));
    } finally {
      setLoading(false);
    }
  }, [userId, bucket]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const handlePick = useCallback(async () => {
    if (photos.length >= 6) {
      Alert.alert('Limit reached', 'You can upload up to 6 photos.');
      return;
    }
    
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'We need media library permission to pick a photo. Please enable it in your device settings.');
        return;
      }
      
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaType.Images,
        quality: 0.8,
        allowsMultipleSelection: false,
        allowsEditing: true,
        aspect: [1, 1], // Square aspect ratio for profile photos
        exif: false,
      });
      
      if (res.canceled) {
        console.log('Image picker was canceled');
        return;
      }
      
      const asset = res.assets?.[0];
      if (!asset) {
        console.error('No asset selected from image picker');
        Alert.alert('Error', 'No image was selected. Please try again.');
        return;
      }

      const validation = validatePickedImage({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        fileSize: (asset as any).fileSize ?? null,
        mimeType: asset.mimeType ?? null,
      });
      
      if (!validation.ok) {
        Alert.alert('Invalid image', validation.reason ?? 'Please choose another image');
        return;
      }

      await handleUpload(asset);
    } catch (error: any) {
      console.error('Error in handlePick:', error);
      Alert.alert('Error', `Failed to pick image: ${error?.message ?? 'Unknown error'}`);
    }
  }, [photos.length, handleUpload]);

  const handleCamera = useCallback(async () => {
    if (photos.length >= 6) {
      Alert.alert('Limit reached', 'You can upload up to 6 photos.');
      return;
    }
    
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'We need camera permission to take a photo. Please enable it in your device settings.');
        return;
      }
      
      const res = await ImagePicker.launchCameraAsync({ 
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1], // Square aspect ratio for profile photos
        exif: false,
      });
      
      if (res.canceled) {
        console.log('Camera was canceled');
        return;
      }
      
      const asset = res.assets?.[0];
      if (!asset) {
        console.error('No asset captured from camera');
        Alert.alert('Error', 'No image was captured. Please try again.');
        return;
      }

      const validation = validatePickedImage({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        fileSize: (asset as any).fileSize ?? null,
        mimeType: asset.mimeType ?? null,
      });
      
      if (!validation.ok) {
        Alert.alert('Invalid image', validation.reason ?? 'Please choose another image');
        return;
      }

      await handleUpload(asset);
    } catch (error: any) {
      console.error('Error in handleCamera:', error);
      Alert.alert('Error', `Failed to capture image: ${error?.message ?? 'Unknown error'}`);
    }
  }, [photos.length, handleUpload]);

  const handleUpload = useCallback(async (asset: ImagePicker.ImagePickerAsset) => {
    if (!userId) {
      Alert.alert('Not signed in', 'Please sign in again.');
      return;
    }
    try {
      setUploading(true);
      // Ensure profile exists
      const existing = await fetchMyProfile(userId);
      if (!existing) {
        Alert.alert('Complete profile first', 'Please fill required fields in Edit profile before uploading photos.');
        return;
      }
      const requiredMissing = !existing.gender || !existing.seeking || !existing.country || !(session?.user.email);
      if (requiredMissing) {
        Alert.alert('Complete profile first', 'Please ensure Gender, Seeking, Country, and Email are set in your profile.');
        return;
      }

      const { path } = await uploadProfileImage(userId, asset.uri, bucket, asset.mimeType ?? null);
      await addPhotoToProfile(userId, path);

      // If this is the first photo, set it as profile photo
      if (photos.length === 0) {
        await setProfilePhoto(userId, path);
      }

      // Reload photos
      await loadPhotos();
      Alert.alert('Uploaded', 'Photo uploaded successfully.');
    } catch (e: any) {
      Alert.alert('Upload failed', String(e?.message ?? e));
    } finally {
      setUploading(false);
    }
  }, [userId, session, bucket, photos.length, loadPhotos]);

  const handleDelete = useCallback(async (path: string) => {
    if (!userId) return;
    Alert.alert(
      'Delete Photo',
      'Are you sure you want to delete this photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingPath(path);
              await removePhotoFromProfile(userId, path, bucket);
              await loadPhotos();
              Alert.alert('Deleted', 'Photo deleted successfully.');
            } catch (e: any) {
              Alert.alert('Delete failed', String(e?.message ?? e));
            } finally {
              setDeletingPath(null);
            }
          },
        },
      ],
    );
  }, [userId, bucket, loadPhotos]);

  const handleSetAsProfilePhoto = useCallback(async (path: string) => {
    if (!userId) return;
    try {
      await setProfilePhoto(userId, path);
      setProfilePhotoState(path);
      await loadPhotos(); // Reload to update UI
      Alert.alert('Updated', 'Profile photo updated.');
    } catch (e: any) {
      Alert.alert('Failed', String(e?.message ?? e));
    }
  }, [userId, loadPhotos]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text>Loading photos...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
          )}
          <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: '700', flex: 1 }}>
            My Photos
          </Text>
        </View>

        <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 16 }}>
          {photos.length}/6 photos uploaded. Select a photo to set as your profile photo.
        </Text>

        <View style={styles.grid}>
          {photos.map((photo, index) => (
            <View key={photo.path} style={styles.photoContainer}>
              {photo.url ? (
                <Image source={{ uri: photo.url }} style={styles.photo} resizeMode="cover" />
              ) : (
                <View style={[styles.photo, styles.photoPlaceholder]} />
              )}
              {profilePhoto === photo.path && (
                <View style={styles.profilePhotoBadge}>
                  <Text style={styles.profilePhotoText}>Profile Photo</Text>
                </View>
              )}
              <View style={styles.photoActions}>
                {profilePhoto !== photo.path && (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleSetAsProfilePhoto(photo.path)}
                  >
                    <Text style={styles.actionButtonText}>Set as Profile</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={() => handleDelete(photo.path)}
                  disabled={deletingPath === photo.path}
                >
                  <Text style={styles.actionButtonText}>
                    {deletingPath === photo.path ? 'Deleting...' : 'Delete'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
          {photos.length < 6 && (
            <TouchableOpacity
              style={styles.addPhotoButton}
              onPress={handlePick}
              disabled={uploading}
            >
              <Text style={styles.addPhotoIcon}>+</Text>
              <Text style={styles.addPhotoText}>Add Photo</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
          <Button
            title="Pick from library"
            onPress={handlePick}
            disabled={uploading || photos.length >= 6}
            variant="primary"
            style={{ flex: 1 }}
            accessibilityLabel="Pick photo"
          />
          <Button
            title="Take photo"
            onPress={handleCamera}
            disabled={uploading || photos.length >= 6}
            variant="primary"
            style={{ flex: 1 }}
            accessibilityLabel="Take photo"
          />
        </View>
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
  container: {
    padding: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  photoContainer: {
    width: '47%',
    aspectRatio: 1,
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f3f4f6',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    backgroundColor: '#e5e7eb',
  },
  profilePhotoBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#10b981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  profilePhotoText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  photoActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
    gap: 4,
  },
  actionButton: {
    backgroundColor: '#374151',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  addPhotoButton: {
    width: '47%',
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
  },
  addPhotoIcon: {
    fontSize: 32,
    color: '#6b7280',
    marginBottom: 4,
  },
  addPhotoText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
});

export default ProfilePhotoScreen;
