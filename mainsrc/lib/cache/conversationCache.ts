import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ConversationMessage, ConversationPreview } from '../conversations/types';

const CONVO_LIST_PREFIX = '@astrodating:conversations:list:';
const CONVO_THREAD_PREFIX = '@astrodating:conversations:thread:';
const CACHE_VERSION = 1;
const LIST_TTL_MS = 30 * 60 * 1000;
const THREAD_TTL_MS = 15 * 60 * 1000;

type ConversationListCache = {
  version: number;
  updatedAt: string;
  items: ConversationPreview[];
};

export type ConversationThreadCache = {
  version: number;
  updatedAt: string;
  messages: ConversationMessage[];
  otherUserName: string;
  otherUserPhoto: string | null;
};

const isExpired = (updatedAt: string, ttl: number): boolean => {
  const ts = new Date(updatedAt).getTime();
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > ttl;
};

const buildListKey = (userId: string): string => `${CONVO_LIST_PREFIX}${userId}`;
const buildThreadKey = (conversationId: string): string => `${CONVO_THREAD_PREFIX}${conversationId}`;

export const readConversationListCache = async (userId: string): Promise<ConversationPreview[] | null> => {
  try {
    const raw = await AsyncStorage.getItem(buildListKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConversationListCache;
    if (parsed.version !== CACHE_VERSION || isExpired(parsed.updatedAt, LIST_TTL_MS)) {
      await AsyncStorage.removeItem(buildListKey(userId));
      return null;
    }
    return parsed.items;
  } catch (error) {
    console.warn('Failed to read conversation list cache:', error);
    return null;
  }
};

export const writeConversationListCache = async (userId: string, items: ConversationPreview[]): Promise<void> => {
  try {
    const payload: ConversationListCache = {
      version: CACHE_VERSION,
      updatedAt: new Date().toISOString(),
      items,
    };
    await AsyncStorage.setItem(buildListKey(userId), JSON.stringify(payload));
  } catch (error) {
    console.warn('Failed to write conversation list cache:', error);
  }
};

export const readConversationThreadCache = async (conversationId: string): Promise<ConversationThreadCache | null> => {
  try {
    const raw = await AsyncStorage.getItem(buildThreadKey(conversationId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConversationThreadCache;
    if (parsed.version !== CACHE_VERSION || isExpired(parsed.updatedAt, THREAD_TTL_MS)) {
      await AsyncStorage.removeItem(buildThreadKey(conversationId));
      return null;
    }
    return parsed;
  } catch (error) {
    console.warn('Failed to read conversation thread cache:', error);
    return null;
  }
};

export const writeConversationThreadCache = async (
  conversationId: string,
  data: Omit<ConversationThreadCache, 'version' | 'updatedAt'>,
): Promise<void> => {
  try {
    const payload: ConversationThreadCache = {
      version: CACHE_VERSION,
      updatedAt: new Date().toISOString(),
      ...data,
    };
    await AsyncStorage.setItem(buildThreadKey(conversationId), JSON.stringify(payload));
  } catch (error) {
    console.warn('Failed to write conversation thread cache:', error);
  }
};

export const appendMessageToThreadCache = async (
  conversationId: string,
  message: ConversationMessage,
): Promise<void> => {
  try {
    const existing = await readConversationThreadCache(conversationId);
    if (!existing) return;
    const messages = [...existing.messages.filter((msg) => msg.id !== message.id), message].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
    await writeConversationThreadCache(conversationId, {
      messages,
      otherUserName: existing.otherUserName,
      otherUserPhoto: existing.otherUserPhoto,
    });
  } catch (error) {
    console.warn('Failed to append message to cache:', error);
  }
};


