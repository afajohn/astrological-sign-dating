import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { supabase } from '../lib/supabase';
import { getMyConversations, getOtherParticipant, Match } from '../lib/matches/api';
import { fetchPublicProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { formatName } from '../lib/utils/age';

type ConversationItem = {
  conversation: Match;
  otherUserId: string;
  otherUserName: string;
  otherUserPhoto: string | null;
  unreadCount: number;
};

type ConversationsListScreenProps = {
  onNavigateToConversation: (conversationId: string, targetUserId?: string) => void;
};

export const ConversationsListScreen: React.FC<ConversationsListScreenProps> = ({
  onNavigateToConversation,
}) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);

  const loadConversations = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const matches = await getMyConversations(userId);
      
      // Load profile data for each conversation
      const items: ConversationItem[] = [];
      for (const match of matches) {
        const otherId = getOtherParticipant(match, userId);
        try {
          const profile = await fetchPublicProfile(otherId);
          if (profile) {
            let photoUrl: string | null = null;
            if (profile.profile_photo) {
              try {
                photoUrl = await getSignedUrl('profile-photos', profile.profile_photo);
              } catch (e) {
                console.error('Failed to load photo for conversation:', e);
              }
            }

            // Count unread messages
            const { count } = await supabase
              .from('messages')
              .select('*', { count: 'exact', head: true })
              .eq('conversation_id', match.id)
              .eq('recipient_id', userId)
              .eq('is_read', false);

            items.push({
              conversation: match,
              otherUserId: otherId,
              otherUserName: formatName(profile.first_name, profile.last_name),
              otherUserPhoto: photoUrl,
              unreadCount: count ?? 0,
            });
          }
        } catch (e) {
          console.error('Failed to load profile for conversation:', e);
        }
      }
      
      setConversations(items);
    } catch (e: any) {
      console.error('Failed to load conversations:', e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Subscribe to conversation updates
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('conversations-list')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `participant_a.eq.${userId},participant_b.eq.${userId}`,
        },
        () => {
          // Reload conversations when they change
          loadConversations();
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          // Reload to update unread counts
          loadConversations();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, loadConversations]);

  const formatTime = (dateString: string | null): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const handleConversationPress = (item: ConversationItem) => {
    onNavigateToConversation(item.conversation.id, item.otherUserId);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Messages</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.headerTitle}>Messages</Text>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>💬</Text>
          <Text style={styles.emptyTitle}>No messages yet</Text>
          <Text style={styles.emptyText}>
            Start matching with people in Explore to begin conversations!
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.conversation.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => {
            const isLastMessageFromMe = item.conversation.last_message_sender === userId;
            const preview = isLastMessageFromMe && item.conversation.last_message
              ? `You: ${item.conversation.last_message}`
              : item.conversation.last_message || 'No messages yet';

            return (
              <TouchableOpacity
                style={styles.conversationItem}
                onPress={() => handleConversationPress(item)}
                activeOpacity={0.7}
              >
                {item.otherUserPhoto ? (
                  <Image source={{ uri: item.otherUserPhoto }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Text style={styles.avatarText}>
                      {item.otherUserName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.conversationContent}>
                  <View style={styles.conversationHeader}>
                    <Text style={styles.conversationName} numberOfLines={1}>
                      {item.otherUserName}
                    </Text>
                    {item.conversation.last_message_at && (
                      <Text style={styles.conversationTime}>
                        {formatTime(item.conversation.last_message_at)}
                      </Text>
                    )}
                  </View>
                  <View style={styles.conversationFooter}>
                    <Text style={styles.conversationPreview} numberOfLines={1}>
                      {preview}
                    </Text>
                    {item.unreadCount > 0 && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>{item.unreadCount}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  listContent: {
    paddingVertical: 8,
  },
  conversationItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    backgroundColor: '#fff',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 12,
  },
  avatarPlaceholder: {
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#6b7280',
  },
  conversationContent: {
    flex: 1,
    justifyContent: 'center',
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  conversationTime: {
    fontSize: 12,
    color: '#9ca3af',
    marginLeft: 8,
  },
  conversationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  conversationPreview: {
    fontSize: 14,
    color: '#6b7280',
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ConversationsListScreen;

