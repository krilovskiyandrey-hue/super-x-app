import type { MessengerState } from '../types/messenger';
import { normalizeEmail } from './authLogic';
import {
  createDefaultMessengerState,
  createSavedSystemChat,
  createSuperXSystemChat,
  isSavedChat,
  isSuperXChat,
} from './messengerLogic';

const MESSENGER_KEY_PREFIX = 'tg_messenger_state_v1::';

const LEGACY_FAKE_CHAT_IDS = new Set([
  'chat-general',
  'chat-archive',
  'chat-andrey',
  'chat-ukraine-gta',
  'chat-mama',
  'chat-sanyok',
  'chat-starsov',
  'chat-ternivka',
  'chat-himera',
  'chat-kirill',
]);

function getStorageKey(email: string): string {
  return `${MESSENGER_KEY_PREFIX}${normalizeEmail(email)}`;
}

export function loadMessengerState(email: string): MessengerState {
  try {
    const raw = localStorage.getItem(getStorageKey(email));
    if (!raw) {
      return createDefaultMessengerState();
    }
    const parsed = JSON.parse(raw) as Partial<MessengerState>;
    if (!Array.isArray(parsed.chats) || typeof parsed.messagesByChat !== 'object' || !parsed.messagesByChat) {
      return createDefaultMessengerState();
    }

    const migratedMessagesByChat = { ...parsed.messagesByChat };

    const migratedChats = parsed.chats
      .filter((c) => {
        if (LEGACY_FAKE_CHAT_IDS.has(c.id)) {
          const msgs = migratedMessagesByChat[c.id] ?? [];
          return msgs.length > 0 && !(c.id === 'chat-general' && msgs.length <= 1);
        }
        return true;
      })
      .map((chat) => {
        if (isSavedChat(chat)) {
          if (Array.isArray(migratedMessagesByChat[chat.id])) {
            migratedMessagesByChat[chat.id] = migratedMessagesByChat[chat.id].filter(
              (m) => m.id !== 'msg-notes-welcome'
            );
          }
          return {
            ...createSavedSystemChat(chat.createdAt),
            id: chat.id,
          };
        }
        if (isSuperXChat(chat)) {
          return {
            ...createSuperXSystemChat(chat.createdAt),
            id: chat.id,
          };
        }
        return chat;
      });

    if (!migratedChats.some((c) => isSavedChat(c))) {
      const saved = createSavedSystemChat();
      migratedChats.unshift(saved);
      migratedMessagesByChat[saved.id] = migratedMessagesByChat[saved.id] ?? [];
    }

    if (!migratedChats.some((c) => isSuperXChat(c))) {
      const superX = createSuperXSystemChat();
      const savedIdx = migratedChats.findIndex((c) => isSavedChat(c));
      migratedChats.splice(savedIdx >= 0 ? savedIdx + 1 : 0, 0, superX);
      migratedMessagesByChat[superX.id] = migratedMessagesByChat[superX.id] ?? [];
    }

    const savedId = migratedChats.find((c) => isSavedChat(c))?.id ?? null;
    const validActiveId =
      parsed.activeChatId && migratedChats.some((c) => c.id === parsed.activeChatId)
        ? parsed.activeChatId
        : savedId;

    return {
      chats: migratedChats,
      messagesByChat: migratedMessagesByChat,
      activeChatId: validActiveId,
    };
  } catch {
    return createDefaultMessengerState();
  }
}

export function saveMessengerState(email: string, state: MessengerState): void {
  try {
    localStorage.setItem(getStorageKey(email), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
