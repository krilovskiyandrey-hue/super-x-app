export interface ChatMessage {
  id: string;
  chatId: string;
  text: string;
  isOutgoing: boolean;
  timestamp: number;
}

export interface Chat {
  id: string;
  title: string;
  description: string;
  username?: string;
  isOnline: boolean;
  isNotes?: boolean;
  isSavedMessages?: boolean;
  isSystemChannel?: boolean;
  isPinned?: boolean;
  avatarColor: string;
  createdAt: number;
}

export type SearchCategoryTab =
  | 'chats'
  | 'channels'
  | 'media'
  | 'files'
  | 'links'
  | 'music'
  | 'voice';

export interface SearchMessageResult {
  chat: Chat;
  message: ChatMessage;
}

export interface MessengerState {
  chats: Chat[];
  messagesByChat: Record<string, ChatMessage[]>;
  activeChatId: string | null;
}
