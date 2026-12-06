import type {
  Chat,
  ChatMessage,
  MessengerState,
  SearchCategoryTab,
  SearchMessageResult,
} from '../types/messenger';

export const CHAT_AVATAR_GRADIENTS = [
  'from-[#007be5] to-[#00b8ff]',
  'from-[#0284c7] to-[#22d3ee]',
  'from-[#1d4ed8] to-[#0ea5e9]',
  'from-[#0369a1] to-[#06b6d4]',
  'from-[#2563eb] to-[#38bdf8]',
] as const;

export function isSavedChat(chat: Pick<Chat, 'id' | 'isNotes' | 'isSavedMessages'>): boolean {
  return Boolean(
    chat.isSavedMessages ||
      chat.isNotes ||
      chat.id === 'chat-saved' ||
      chat.id === 'chat-notes'
  );
}

export function isSuperXChat(chat: Pick<Chat, 'id' | 'isSystemChannel'>): boolean {
  return Boolean(chat.isSystemChannel || chat.id === 'chat-superx');
}

export function isSystemChat(
  chat: Pick<Chat, 'id' | 'isNotes' | 'isSavedMessages' | 'isSystemChannel'>
): boolean {
  return isSavedChat(chat) || isSuperXChat(chat);
}

export function createSavedSystemChat(createdAt = Date.now()): Chat {
  return {
    id: 'chat-saved',
    title: 'Збережене',
    description: '',
    isOnline: false,
    isSavedMessages: true,
    isPinned: true,
    avatarColor: 'from-[#4da2f5] to-[#2e8cd1]',
    createdAt,
  };
}

export function createSuperXSystemChat(createdAt = Date.now()): Chat {
  return {
    id: 'chat-superx',
    title: 'Super X',
    description: 'Уведомления, новости и обновления',
    isOnline: false,
    isSystemChannel: true,
    isPinned: true,
    avatarColor: 'from-[#007be5] to-[#00b8ff]',
    createdAt,
  };
}

export function createDefaultMessengerState(now = Date.now()): MessengerState {
  const savedChat = createSavedSystemChat(now);
  const superXChat = createSuperXSystemChat(now);

  return {
    chats: [savedChat, superXChat],
    messagesByChat: {
      [savedChat.id]: [],
      [superXChat.id]: [],
    },
    activeChatId: savedChat.id,
  };
}

export function getLastMessage(
  messagesByChat: Record<string, ChatMessage[]>,
  chatId: string
): ChatMessage | undefined {
  const list = messagesByChat[chatId];
  if (!list || list.length === 0) return undefined;
  return list[list.length - 1];
}

export function filterAndSortChats(
  chats: Chat[],
  messagesByChat: Record<string, ChatMessage[]>,
  searchQuery: string
): Chat[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = q
    ? chats.filter((chat) => {
        if (chat.title.toLowerCase().includes(q)) return true;
        if (chat.description.toLowerCase().includes(q)) return true;
        if (chat.username?.toLowerCase().includes(q)) return true;
        const msgs = messagesByChat[chat.id] ?? [];
        return msgs.some((m) => m.text.toLowerCase().includes(q));
      })
    : [...chats];

  return filtered.sort((a, b) => {
    const savedA = isSavedChat(a);
    const savedB = isSavedChat(b);
    if (savedA !== savedB) return savedA ? -1 : 1;

    const superA = isSuperXChat(a);
    const superB = isSuperXChat(b);
    if (superA !== superB) return superA ? -1 : 1;

    const pinnedA = Boolean(a.isPinned);
    const pinnedB = Boolean(b.isPinned);
    if (pinnedA !== pinnedB) {
      return pinnedA ? -1 : 1;
    }

    const timeA = Math.max(
      getLastMessage(messagesByChat, a.id)?.timestamp ?? 0,
      a.createdAt
    );
    const timeB = Math.max(
      getLastMessage(messagesByChat, b.id)?.timestamp ?? 0,
      b.createdAt
    );
    return timeB - timeA;
  });
}

export const SEARCH_FILTER_TABS: ReadonlyArray<{
  id: SearchCategoryTab;
  label: string;
}> = [
  { id: 'chats', label: 'Чаты' },
  { id: 'channels', label: 'Каналы' },
  { id: 'media', label: 'Медиа' },
  { id: 'files', label: 'Файлы' },
  { id: 'links', label: 'Ссылки' },
  { id: 'music', label: 'Музыка' },
  { id: 'voice', label: 'Голосовые' },
];

export function isChannelChat(chat: Pick<Chat, 'id' | 'isSystemChannel' | 'title' | 'description'>): boolean {
  if (isSuperXChat(chat)) return true;
  const text = `${chat.title} ${chat.description}`.toLowerCase();
  return text.includes('канал');
}

export function filterChatsBySearchTab(
  chats: Chat[],
  messagesByChat: Record<string, ChatMessage[]>,
  tab: 'chats' | 'channels',
  searchQuery: string
): Chat[] {
  const baseChats =
    tab === 'channels' ? chats.filter((c) => isChannelChat(c)) : chats;
  return filterAndSortChats(baseChats, messagesByChat, searchQuery);
}

const URL_REGEX = /(https?:\/\/|www\.|t\.me\/)/i;
const MEDIA_REGEX =
  /(?:\.(?:jpg|jpeg|png|gif|webp|heic|mp4|mov|avi|webm)(?=$|[\s.,!?;:)"'])|(?:^|[\s,("'])(?:фото\p{L}*|видео|картинк\p{L}*|изображен\p{L}*|скриншот\p{L}*|photo|video)(?=$|[\s.,!?;:)"']))/iu;
const FILE_REGEX =
  /(?:\.(?:pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|7z|txt|csv|json)(?=$|[\s.,!?;:)"'])|(?:^|[\s,("'])(?:файл\p{L}*|документ\p{L}*|архив\p{L}*|отч[её]т\p{L}*|file|document)(?=$|[\s.,!?;:)"']))/iu;
const MUSIC_REGEX =
  /(?:\.(?:mp3|wav|flac|aac|m4a)(?=$|[\s.,!?;:)"'])|(?:^|[\s,("'])(?:музык\p{L}*|трек\p{L}*|песн\p{L}*|альбом\p{L}*|аудио\p{L}*|music|track)(?=$|[\s.,!?;:)"']))/iu;
const VOICE_REGEX =
  /(?:\.(?:ogg|opus)(?=$|[\s.,!?;:)"'])|(?:^|[\s,("'])(?:голосово\p{L}*|голосовы\p{L}*|гс|voice)(?=$|[\s.,!?;:)"']))/iu;

export function matchesMessageCategory(
  text: string,
  category: Exclude<SearchCategoryTab, 'chats' | 'channels'>
): boolean {
  switch (category) {
    case 'links':
      return URL_REGEX.test(text);
    case 'media':
      return MEDIA_REGEX.test(text);
    case 'files':
      return FILE_REGEX.test(text);
    case 'music':
      return MUSIC_REGEX.test(text);
    case 'voice':
      return VOICE_REGEX.test(text);
  }
}

export function searchMessagesByCategory(
  chats: Chat[],
  messagesByChat: Record<string, ChatMessage[]>,
  category: Exclude<SearchCategoryTab, 'chats' | 'channels'>,
  searchQuery: string
): SearchMessageResult[] {
  const q = searchQuery.trim().toLowerCase();
  const chatMap = new Map(chats.map((c) => [c.id, c]));
  const results: SearchMessageResult[] = [];

  for (const [chatId, messages] of Object.entries(messagesByChat)) {
    const chat = chatMap.get(chatId);
    if (!chat) continue;
    for (const msg of messages) {
      if (!matchesMessageCategory(msg.text, category)) continue;
      if (q) {
        const matchMsg = msg.text.toLowerCase().includes(q);
        const matchChat = chat.title.toLowerCase().includes(q);
        if (!matchMsg && !matchChat) continue;
      }
      results.push({ chat, message: msg });
    }
  }

  return results.sort((a, b) => b.message.timestamp - a.message.timestamp);
}

export function createNewChat(
  title: string,
  description: string,
  existingCount: number,
  now = Date.now()
): Chat {
  const cleanTitle = title.trim() || 'Новый чат';
  const rawDesc = description.trim();
  const isUsername = rawDesc.startsWith('@');
  const cleanDesc = rawDesc || 'в сети';
  const isOnline = cleanDesc.toLowerCase() === 'в сети';
  const gradient = CHAT_AVATAR_GRADIENTS[existingCount % CHAT_AVATAR_GRADIENTS.length];

  return {
    id: `chat-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    description: cleanDesc,
    username: isUsername ? rawDesc : undefined,
    isOnline,
    avatarColor: gradient,
    createdAt: now,
  };
}

export function createOutgoingMessage(
  chatId: string,
  text: string,
  now = Date.now()
): ChatMessage {
  return {
    id: `msg-${now}-${Math.random().toString(36).slice(2, 6)}`,
    chatId,
    text: text.trim(),
    isOutgoing: true,
    timestamp: now,
  };
}

export function deleteMessageFromState(
  state: MessengerState,
  chatId: string,
  messageId: string
): MessengerState {
  const existing = state.messagesByChat[chatId];
  if (!existing) return state;

  return {
    ...state,
    messagesByChat: {
      ...state.messagesByChat,
      [chatId]: existing.filter((m) => m.id !== messageId),
    },
  };
}

export function deleteChatFromState(
  state: MessengerState,
  chatId: string
): MessengerState {
  const target = state.chats.find((c) => c.id === chatId);
  if (!target || isSystemChat(target)) {
    return state;
  }

  const nextChats = state.chats.filter((c) => c.id !== chatId);
  const nextMessagesByChat = { ...state.messagesByChat };
  delete nextMessagesByChat[chatId];

  let nextActiveId = state.activeChatId;
  if (state.activeChatId === chatId) {
    nextActiveId =
      nextChats.find((c) => isSavedChat(c))?.id ?? nextChats[0]?.id ?? null;
  }

  return {
    chats: nextChats,
    messagesByChat: nextMessagesByChat,
    activeChatId: nextActiveId,
  };
}

export function findMatchingMessageIds(
  messages: ChatMessage[],
  query: string
): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const matchedIds: string[] = [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].text.toLowerCase().includes(q)) {
      matchedIds.push(messages[i].id);
    }
  }
  return matchedIds;
}

export function stepSearchMatchIndex(
  currentIndex: number,
  total: number,
  direction: 'older' | 'newer'
): number {
  if (total <= 0) return 0;
  if (direction === 'older') {
    return (currentIndex + 1) % total;
  }
  return (currentIndex - 1 + total) % total;
}

export interface TextSegment {
  text: string;
  isMatch: boolean;
}

export function splitTextByQuery(text: string, query: string): TextSegment[] {
  const q = query.trim();
  if (!q) {
    return [{ text, isMatch: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = q.toLowerCase();
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const matchIdx = lowerText.indexOf(lowerQuery, cursor);
    if (matchIdx === -1) {
      segments.push({ text: text.slice(cursor), isMatch: false });
      break;
    }
    if (matchIdx > cursor) {
      segments.push({ text: text.slice(cursor, matchIdx), isMatch: false });
    }
    segments.push({
      text: text.slice(matchIdx, matchIdx + q.length),
      isMatch: true,
    });
    cursor = matchIdx + q.length;
  }

  return segments.length > 0 ? segments : [{ text, isMatch: false }];
}

export function formatMessageTime(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatChatListTime(timestamp: number, now = Date.now()): string {
  const d = new Date(timestamp);
  const cur = new Date(now);

  const sameDay =
    d.getFullYear() === cur.getFullYear() &&
    d.getMonth() === cur.getMonth() &&
    d.getDate() === cur.getDate();

  if (sameDay) {
    return formatMessageTime(timestamp);
  }

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}`;
}

export function getChatInitials(title: string): string {
  const parts = title.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Ч';
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}
