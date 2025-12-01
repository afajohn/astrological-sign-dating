import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export const addToHotlist = async (userId: string, targetUserId: string): Promise<void> => {
  return withRetry(async () => {
    // Fetch current hotlist
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('hotlist')
      .eq('id', userId)
      .single();

    if (fetchError) throw fetchError;

    const currentHotlist = (profile?.hotlist ?? []) as string[];
    if (currentHotlist.includes(targetUserId)) {
      return; // Already in hotlist
    }

    // Add to hotlist
    const updatedHotlist = [...currentHotlist, targetUserId];
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ hotlist: updatedHotlist })
      .eq('id', userId);

    if (updateError) throw updateError;
  });
};

export const removeFromHotlist = async (userId: string, targetUserId: string): Promise<void> => {
  return withRetry(async () => {
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('hotlist')
      .eq('id', userId)
      .single();

    if (fetchError) throw fetchError;

    const currentHotlist = (profile?.hotlist ?? []) as string[];
    const updatedHotlist = currentHotlist.filter((id) => id !== targetUserId);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ hotlist: updatedHotlist })
      .eq('id', userId);

    if (updateError) throw updateError;
  });
};

export const isInHotlist = (hotlist: string[] | null, userId: string): boolean => {
  return (hotlist ?? []).includes(userId);
};

