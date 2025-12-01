import React, { useCallback, useEffect, useState, useRef } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { supabase } from '../lib/supabase';
import { findOrCreateConversation, getConversation, getOtherParticipant, checkAndCreateMatch, Match } from '../lib/matches/api';
import { fetchPublicProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { formatName } from '../lib/utils/age';

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string | null;
  image_url: string | null;
  message_type: 'text' | 'image';
  is_read: boolean;
  created_at: string;
};

type ConversationScreenProps = {
  conversationId?: string;
  targetUserId?: string;
  compatibility?: number;
  onBack: () => void;
};

export const ConversationScreen: React.FC<ConversationScreenProps> = ({
  conversationId: initialConversationId,
  targetUserId,
  compatibility,
  onBack,
}) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [conversation, setConversation] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [otherUserName, setOtherUserName] = useState<string>('');
  const [otherUserPhoto, setOtherUserPhoto] = useState<string | null>(null);
  const messagesListRef = useRef<FlatList>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!userId) return;

      try {
        let conv: Match | null = null;

        if (initialConversationId) {
          conv = await getConversation(initialConversationId, userId);
          // Verify user is a participant (should already be filtered by query, but double-check)
          if (conv && conv.participant_a !== userId && conv.participant_b !== userId) {
            console.error('Access denied: User is not a participant', { 
              conversationId: initialConversationId, 
              userId,
              participant_a: conv.participant_a,
              participant_b: conv.participant_b,
            });
            throw new Error('You do not have access to this conversation');
          }
          if (!conv) {
            console.error('Conversation not found or access denied', { 
              conversationId: initialConversationId, 
              userId 
            });
          }
        } else if (targetUserId) {
          // Check if there's a mutual match first
          const match = await checkAndCreateMatch(userId, targetUserId);
          if (match) {
            // Mutual match exists - use the conversation
            conv = match;
          } else {
            // No mutual match - check if we can still allow intro message
            if (compatibility) {
              // Allow creating conversation for intro message (even without mutual match)
              // This allows users to send intro messages when there's no message history
              conv = await findOrCreateConversation(userId, targetUserId);
            } else {
              if (mounted) {
                Alert.alert(
                  'Not Matched',
                  'You can only message users who have also liked you back. Keep exploring to find your match!'
                );
                onBack();
              }
              return;
            }
          }
        }

        if (!mounted) return;

        if (!conv) {
          console.error('Conversation not found', { initialConversationId, targetUserId, userId });
          Alert.alert('Error', 'Could not load conversation. Please try again.');
          onBack();
          return;
        }

        setConversation(conv);

        // Load other user's profile
        const otherId = getOtherParticipant(conv, userId);
        const profile = await fetchPublicProfile(otherId);
        if (mounted && profile) {
          setOtherUserName(formatName(profile.first_name, profile.last_name));
          if (profile.profile_photo) {
            const photoUrl = await getSignedUrl('profile-photos', profile.profile_photo);
            if (mounted) setOtherUserPhoto(photoUrl);
          }
        }

        // Load messages (text-only for now)
        const { data: msgs, error } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .eq('message_type', 'text') // Only load text messages
          .order('created_at', { ascending: true });

        if (error) throw error;
        if (mounted) {
          setMessages((msgs ?? []) as Message[]);
        }
      } catch (e: any) {
        console.error('Failed to load conversation:', e);
        if (mounted) {
          const errorMessage = e?.message || 'Unknown error';
          console.error('Conversation load error details:', {
            error: errorMessage,
            initialConversationId,
            targetUserId,
            userId,
          });
          Alert.alert('Error', `Failed to load conversation: ${errorMessage}`);
          onBack();
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [userId, initialConversationId, targetUserId, onBack]);

  // Subscribe to new messages
  useEffect(() => {
    if (!conversation?.id || !userId) return;

    const channel = supabase
      .channel(`conversation:${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        async (payload) => {
          const newMessage = payload.new as Message;
          // Only add text messages (enforce condition)
          if (newMessage.message_type === 'text') {
            setMessages((prev) => {
              // Check if message already exists (from optimistic update or duplicate)
              const exists = prev.some((msg) => msg.id === newMessage.id);
              if (exists) {
                // Update existing message (in case it was optimistic)
                return prev.map((msg) =>
                  msg.id === newMessage.id ? newMessage : msg
                );
              }
              // Add new message
              return [...prev, newMessage];
            });
            
            // Auto-scroll to bottom when new message arrives
            setTimeout(() => {
              messagesListRef.current?.scrollToEnd({ animated: true });
            }, 100);
            
            // Mark as read if it's a message received by current user
            if (newMessage.recipient_id === userId && !newMessage.is_read) {
              await supabase
                .from('messages')
                .update({ is_read: true, read_at: new Date().toISOString() })
                .eq('id', newMessage.id);
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversation?.id, userId]);

  // Mark all messages as read when conversation is viewed
  useEffect(() => {
    if (!conversation?.id || !userId || messages.length === 0) return;

    const unreadMessages = messages.filter(
      (msg) => msg.recipient_id === userId && !msg.is_read
    );

    if (unreadMessages.length > 0) {
      const messageIds = unreadMessages.map((msg) => msg.id);
      supabase
        .from('messages')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .in('id', messageIds)
        .then(() => {
          // Update local state
          setMessages((prev) =>
            prev.map((msg) =>
              messageIds.includes(msg.id) ? { ...msg, is_read: true } : msg
            )
          );
        });
    }
  }, [conversation?.id, userId, messages.length]);

  const handleSend = useCallback(async () => {
    if (!conversation || !userId || !messageText.trim() || sending) return;

    // Ensure message is text-only (enforce condition)
    const trimmed = messageText.trim();
    if (!trimmed || trimmed.length === 0) return;
    
    // Limit message length
    if (trimmed.length > 1000) {
      Alert.alert('Message too long', 'Messages must be 1000 characters or less.');
      return;
    }

    // If no message history exists, only allow intro message (first message)
    const isFirstMessage = messages.length === 0;
    if (isFirstMessage) {
      // Validate intro message - should mention compatibility or be a proper introduction
      const introMinLength = 20; // Minimum length for intro message
      if (trimmed.length < introMinLength) {
        Alert.alert(
          'Intro Message Required',
          `Since this is your first message, please send a proper introduction (at least ${introMinLength} characters). ${compatibility ? `You're ${compatibility}% compatible - make a great first impression!` : ''}`
        );
        return;
      }
    }

    const otherId = getOtherParticipant(conversation, userId);
    
    // Verify user is a participant in this conversation
    if (conversation.participant_a !== userId && conversation.participant_b !== userId) {
      Alert.alert('Error', 'You do not have permission to send messages in this conversation');
      return;
    }

    // Create optimistic message for immediate display
    const optimisticMessage: Message = {
      id: `temp-${Date.now()}-${Math.random()}`,
      conversation_id: conversation.id,
      sender_id: userId,
      recipient_id: otherId,
      content: trimmed,
      message_type: 'text',
      image_url: null,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    // Add optimistic message immediately for instant feedback
    setMessages((prev) => [...prev, optimisticMessage]);
    setMessageText('');
    setSending(true);

    // Auto-scroll to bottom immediately after adding optimistic message
    setTimeout(() => {
      messagesListRef.current?.scrollToEnd({ animated: true });
    }, 50);

    try {
      const { data: insertedMessage, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversation.id,
          sender_id: userId,
          recipient_id: otherId,
          content: trimmed,
          message_type: 'text', // Text-only for now
          image_url: null, // No images allowed yet
        })
        .select()
        .single();

      if (error) throw error;

      // Replace optimistic message with real message from database
      if (insertedMessage) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === optimisticMessage.id ? (insertedMessage as Message) : msg
          )
        );
      }

      // Update conversation last message
      await supabase
        .from('conversations')
        .update({
          last_message: trimmed,
          last_message_at: new Date().toISOString(),
          last_message_sender: userId,
        })
        .eq('id', conversation.id);
      
      // Auto-scroll to bottom after real message is added
      setTimeout(() => {
        messagesListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (e: any) {
      console.error('Failed to send message:', e);
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== optimisticMessage.id));
      Alert.alert('Error', 'Failed to send message');
      setMessageText(trimmed); // Restore message
    } finally {
      setSending(false);
    }
  }, [conversation, userId, messageText, sending, messages.length, compatibility]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Loading...</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  if (!conversation) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Conversation not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{otherUserName || 'Conversation'}</Text>
        <View style={{ width: 60 }} />
      </View>

      <FlatList
        ref={messagesListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        inverted={false}
        onContentSizeChange={() => {
          // Auto-scroll to bottom when content size changes
          messagesListRef.current?.scrollToEnd({ animated: true });
        }}
        renderItem={({ item }) => {
          const isMe = item.sender_id === userId;
          return (
            <View
              style={[
                styles.messageContainer,
                isMe ? styles.myMessage : styles.otherMessage,
              ]}
            >
              <Text style={isMe ? styles.myMessageText : styles.otherMessageText}>
                {item.content || ''}
              </Text>
              {item.message_type === 'text' && (
                <Text style={[styles.messageTime, isMe && styles.messageTimeSent]}>
                  {new Date(item.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No messages yet. {compatibility ? `You're ${compatibility}% compatible - ` : ''}Start the conversation with a thoughtful introduction!
            </Text>
            {compatibility && (
              <Text style={styles.compatibilityHint}>
                Send an intro message (at least 20 characters) to break the ice!
              </Text>
            )}
          </View>
        }
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={messageText}
          onChangeText={setMessageText}
          placeholder={messages.length === 0 ? "Write an intro message (at least 20 characters)..." : "Type a message..."}
          multiline
          maxLength={1000}
          editable={!sending}
        />
        <TouchableOpacity
          onPress={handleSend}
          style={[styles.sendButton, sending && styles.sendButtonDisabled]}
          disabled={sending || !messageText.trim()}
        >
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  backButton: {
    backgroundColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#6b7280',
    fontSize: 16,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 100,
  },
  messageContainer: {
    maxWidth: '75%',
    marginBottom: 12,
    padding: 12,
    borderRadius: 16,
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5e7eb',
  },
  myMessageText: {
    color: '#fff',
    fontSize: 15,
  },
  otherMessageText: {
    color: '#111827',
    fontSize: 15,
  },
  messageTime: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 4,
  },
  messageTimeSent: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  compatibilityHint: {
    color: '#6b7280',
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 15,
    marginRight: 8,
  },
  sendButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
});

export default ConversationScreen;

