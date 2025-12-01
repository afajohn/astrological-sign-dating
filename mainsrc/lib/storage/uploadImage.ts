import { supabase } from '../supabase';
// Use legacy API for stable base64 read on current Expo SDK
import * as FileSystem from 'expo-file-system/legacy';
import { decode as decodeBase64ToArrayBuffer } from 'base64-arraybuffer';
import { withRetry } from '../utils/retry';

const guessExtFromMime = (mime?: string | null): string => {
  if (!mime) return 'jpg';
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
};

export const uploadProfileImage = async (
  userId: string,
  uri: string,
  bucket = 'profile-photos',
  mimeType?: string | null,
): Promise<{ path: string }> => {
  // Read file as base64 then decode to ArrayBuffer for supabase-js RN compatibility
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' as any });
  const arrayBuffer = decodeBase64ToArrayBuffer(base64);
  const ext = guessExtFromMime(mimeType);
  const path = `${userId}/${Date.now()}.${ext}`;
  return withRetry(async () => {
    const { error } = await supabase.storage.from(bucket).upload(path, arrayBuffer, {
      cacheControl: '3600',
      upsert: false,
      contentType: mimeType ?? 'image/jpeg',
    });
    if (error) {
      throw error;
    }
    return { path };
  });
};


