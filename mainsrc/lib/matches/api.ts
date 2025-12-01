import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export type Match = {
  id: string;
  participant_a: string;
  participant_b: string;
  created_at: string;
  last_message: string | null;
  last_message_at: string | null;
  last_message_sender: string | null;
};

/**
 * Check if two users have mutual likes (both in each other's hotlist)
 * and create a conversation/match if they do
 */
export const checkAndCreateMatch = async (userId: string, targetUserId: string): Promise<Match | null> => {
  return withRetry(async () => {
    // Check if target user has current user in their hotlist
    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles')
      .select('hotlist')
      .eq('id', targetUserId)
      .single();

    if (targetError) throw targetError;

    const targetHotlist = (targetProfile?.hotlist ?? []) as string[];
    const isMutualLike = targetHotlist.includes(userId);

    if (!isMutualLike) {
      return null; // Not a match yet
    }

    // Check if conversation already exists
    const existing = await findOrCreateConversation(userId, targetUserId);
    return existing;
  });
};

/**
 * Find or create a conversation between two users
 */
export const findOrCreateConversation = async (userId: string, targetUserId: string): Promise<Match | null> => {
  return withRetry(async () => {
    // Try to find existing conversation (order doesn't matter)
    const { data: existing, error: findError } = await supabase
      .from('conversations')
      .select('*')
      .or(`and(participant_a.eq.${userId},participant_b.eq.${targetUserId}),and(participant_a.eq.${targetUserId},participant_b.eq.${userId})`)
      .maybeSingle();

    if (findError && findError.code !== 'PGRST116') {
      throw findError;
    }

    if (existing) {
      return existing as Match;
    }

    // Create new conversation
    const { data: newConv, error: createError } = await supabase
      .from('conversations')
      .insert({
        participant_a: userId,
        participant_b: targetUserId,
        initiated_by: userId,
      })
      .select()
      .single();

    if (createError) throw createError;
    return newConv as Match;
  });
};

/**
 * Get all conversations for a user
 */
export const getMyConversations = async (userId: string): Promise<Match[]> => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as Match[];
  });
};

/**
 * Get a specific conversation by ID
 */
export const getConversation = async (conversationId: string, userId?: string): Promise<Match | null> => {
  return withRetry(async () => {
    let query = supabase
      .from('conversations')
      .select('*')
      .eq('id', conversationId);
    
    // If userId is provided, ensure user is a participant (RLS should handle this, but adding for safety)
    if (userId) {
      query = query.or(`participant_a.eq.${userId},participant_b.eq.${userId}`);
    }
    
    const { data, error } = await query.single();

    // PGRST116 = no rows returned (not found)
    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Conversation not found
      }
      throw error; // Other error
    }
    return (data as Match) ?? null;
  });
};

/**
 * Get the other participant in a conversation
 */
export const getOtherParticipant = (conversation: Match, userId: string): string => {
  return conversation.participant_a === userId
    ? conversation.participant_b
    : conversation.participant_a;
};

