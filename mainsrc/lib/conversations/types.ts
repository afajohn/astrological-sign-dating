import type { Match } from '../matches/api';

export type ConversationMessage = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string | null;
  image_url: string | null;
  message_type: 'text' | 'image';
  is_read: boolean;
  created_at: string;
};

export type ConversationPreview = {
  conversation: Match;
  otherUserId: string;
  otherUserName: string;
  otherUserPhoto: string | null;
  unreadCount: number;
};


