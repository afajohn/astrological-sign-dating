import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export const deleteAccount = async (userId: string): Promise<void> => {
  return withRetry(async () => {
    // 1) List and delete all storage files in user's folder
    const bucket = 'profile-photos';
    const prefix = `${userId}/`;
    
    const { data: files, error: listError } = await supabase.storage
      .from(bucket)
      .list(prefix, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
    
    if (listError && listError.message !== 'not found') {
      console.warn('Failed to list files for deletion:', listError);
      // Continue even if listing fails - may have no files
    }
    
    if (files && files.length > 0) {
      const paths = files.map((f) => `${prefix}${f.name}`);
      const { error: deleteError } = await supabase.storage
        .from(bucket)
        .remove(paths);
      
      if (deleteError) {
        console.warn('Failed to delete some storage files:', deleteError);
        // Continue - don't block on storage cleanup failures
      }
    }
    
    // 2) Delete profile row (this should cascade to related tables via FK)
    const { error: profileError } = await supabase
      .from('profiles')
      .delete()
      .eq('id', userId);
    
    if (profileError) {
      throw new Error(`Failed to delete profile: ${profileError.message}`);
    }
    
    // 3) Sign out (triggers session cleanup)
    await supabase.auth.signOut();
  });
};

