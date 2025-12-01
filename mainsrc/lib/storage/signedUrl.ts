import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export const getSignedUrl = async (
  bucket: string,
  path: string,
  expiresInSeconds = 86400, // 24 hours instead of 1 hour
): Promise<string | null> => {
  return withRetry(
    async () => {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
      if (error) return null;
      return data?.signedUrl ?? null;
    },
    { maxRetries: 2 }, // Fewer retries for URLs since they're not critical
  );
};


