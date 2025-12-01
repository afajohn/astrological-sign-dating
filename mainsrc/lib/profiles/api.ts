import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export type Profile = {
  id: string;
  email?: string | null;
  first_name: string | null;
  last_name: string | null;
  bio: string | null;
  birth_date: string | null; // ISO date
  profile_photo: string | null;
  photos: string[] | null;
  gender: string | null;
  country: string | null;
  seeking: string | null;
};

export const fetchMyProfile = async (userId: string): Promise<Profile | null> => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, first_name, last_name, bio, birth_date, profile_photo, photos, gender, country, seeking')
      .eq('id', userId)
      .single();
    if (error && error.code !== 'PGRST116') {
      throw error;
    }
    return (data as Profile) ?? null;
  });
};

export const upsertMyProfile = async (
  userId: string,
  updates: Partial<Pick<Profile, 'email' | 'first_name' | 'last_name' | 'bio' | 'birth_date' | 'profile_photo' | 'photos' | 'gender' | 'country' | 'seeking'>>,
  calculatedSigns?: { western_sign?: string | null; chinese_sign?: string | null },
): Promise<void> => {
  return withRetry(async () => {
    const payload: any = { id: userId, ...updates };
    
    // Include calculated signs if provided
    // Focus strictly on western and chinese signs - clear vedic_sign
    if (calculatedSigns) {
      if (calculatedSigns.western_sign !== undefined) {
        payload.western_sign = calculatedSigns.western_sign;
      }
      if (calculatedSigns.chinese_sign !== undefined) {
        payload.chinese_sign = calculatedSigns.chinese_sign;
      }
      // Clear vedic_sign when focusing on western and chinese only
      payload.vedic_sign = null;
    }
    
    const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
    if (error) throw error;
  });
};

export const addPhotoToProfile = async (userId: string, photoPath: string): Promise<void> => {
  return withRetry(async () => {
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('photos')
      .eq('id', userId)
      .single();
    if (fetchError) throw fetchError;
    const currentPhotos = (profile?.photos ?? []) as string[];
    if (currentPhotos.length >= 6) {
      throw new Error('Maximum of 6 photos allowed');
    }
    if (currentPhotos.includes(photoPath)) {
      return; // Already exists
    }
    const updatedPhotos = [...currentPhotos, photoPath];
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ photos: updatedPhotos })
      .eq('id', userId);
    if (updateError) throw updateError;
  });
};

export const removePhotoFromProfile = async (userId: string, photoPath: string, bucket = 'profile-photos'): Promise<void> => {
  return withRetry(async () => {
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('photos, profile_photo')
      .eq('id', userId)
      .single();
    if (fetchError) throw fetchError;
    const currentPhotos = (profile?.photos ?? []) as string[];
    const updatedPhotos = currentPhotos.filter((p) => p !== photoPath);
    const updates: any = { photos: updatedPhotos };
    // If the removed photo was the profile photo, clear it
    if (profile?.profile_photo === photoPath) {
      updates.profile_photo = null;
    }
    
    // Delete file from storage
    const { error: storageError } = await supabase.storage.from(bucket).remove([photoPath]);
    if (storageError) {
      console.error('Failed to delete photo from storage:', storageError);
      // Continue with database update even if storage deletion fails
    }
    
    const { error: updateError } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId);
    if (updateError) throw updateError;
  });
};

export const setProfilePhoto = async (userId: string, photoPath: string): Promise<void> => {
  return withRetry(async () => {
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('photos')
      .eq('id', userId)
      .single();
    if (fetchError) throw fetchError;
    const photos = (profile?.photos ?? []) as string[];
    if (!photos.includes(photoPath)) {
      throw new Error('Photo must be in your photos array first');
    }
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ profile_photo: photoPath })
      .eq('id', userId);
    if (updateError) throw updateError;
  });
};

export type PublicProfile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  bio: string | null;
  birth_date: string | null;
  profile_photo: string | null;
  photos: string[] | null;
  gender: string | null;
  country: string | null;
  western_sign: string | null;
  chinese_sign: string | null;
  vedic_sign: string | null;
};

export const fetchPublicProfile = async (profileId: string): Promise<PublicProfile | null> => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, bio, birth_date, profile_photo, photos, gender, country, western_sign, chinese_sign, vedic_sign')
      .eq('id', profileId)
      .single();
    if (error && error.code !== 'PGRST116') {
      throw error;
    }
    return (data as PublicProfile) ?? null;
  });
};


