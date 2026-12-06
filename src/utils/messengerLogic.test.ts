import test from 'node:test';
import assert from 'node:assert/strict';
import type { MessengerState } from '../types/messenger';
import {
  createDefaultMessengerState,
  createNewChat,
  createOutgoingMessage,
  deleteChatFromState,
  deleteMessageFromState,
  filterAndSortChats,
  filterChatsBySearchTab,
  findMatchingMessageIds,
  formatChatListTime,
  formatMessageTime,
  getChatInitials,
  getLastMessage,
  isSavedChat,
  isSuperXChat,
  isSystemChat,
  SEARCH_FILTER_TABS,
  searchMessagesByCategory,
  splitTextByQuery,
  stepSearchMatchIndex,
} from './messengerLogic';

test('createDefaultMessengerState creates empty Збережене and Super X system chats with no fake chats', () => {
  const state = createDefaultMessengerState(1_700_000_000_000);
  assert.equal(state.chats.length, 2);

  const [saved, superX] = state.chats;
  assert.equal(isSavedChat(saved), true);
  assert.equal(isSystemChat(saved), true);
  assert.equal(saved.title, 'Збережене');
  assert.equal(saved.description, '');
  assert.equal(saved.isOnline, false);
  assert.equal(saved.isPinned, true);
  assert.deepEqual(state.messagesByChat['chat-saved'], []);

  assert.equal(isSuperXChat(superX), true);
  assert.equal(isSystemChat(superX), true);
  assert.equal(superX.title, 'Super X');
  assert.equal(superX.isPinned, true);
  assert.deepEqual(state.messagesByChat['chat-superx'], []);

  assert.equal(state.activeChatId, 'chat-saved');
});

test('filterAndSortChats pins Збережене then Super X and sorts user chats by latest activity', () => {
  const now = 1_700_000_000_000;
  const state = createDefaultMessengerState(now);
  const chatA = createNewChat('Рабочий чат', 'в сети', 1, now + 1_000);
  const chatB = createNewChat('Команда', '@team_chat', 2, now + 2_000);
  const chats = [...state.chats, chatA, chatB];

  // Before messages: chatB is newer than chatA; Збережене and Super X stay #1 and #2
  const initialSorted = filterAndSortChats(chats, state.messagesByChat, '');
  assert.deepEqual(
    initialSorted.map((c) => c.id),
    ['chat-saved', 'chat-superx', chatB.id, chatA.id]
  );

  // Sending a newer message in chatA moves chatA above chatB, while system chats stay pinned at top
  const messagesByChat = {
    ...state.messagesByChat,
    [chatA.id]: [createOutgoingMessage(chatA.id, 'Подготовить план релиза', now + 10_000)],
  };

  const sortedAfterMsg = filterAndSortChats(chats, messagesByChat, '');
  assert.deepEqual(
    sortedAfterMsg.map((c) => c.id),
    ['chat-saved', 'chat-superx', chatA.id, chatB.id]
  );

  const byMsg = filterAndSortChats(chats, messagesByChat, 'релиз');
  assert.equal(byMsg.length, 1);
  assert.equal(byMsg[0].id, chatA.id);

  const byUsername = filterAndSortChats(chats, messagesByChat, '@team_chat');
  assert.equal(byUsername.length, 1);
  assert.equal(byUsername[0].id, chatB.id);

  const bySuperX = filterAndSortChats(chats, messagesByChat, 'Super X');
  assert.equal(bySuperX.length, 1);
  assert.equal(bySuperX[0].id, 'chat-superx');
});

test('SEARCH_FILTER_TABS and category search filter chats, channels, media, files, links, music, and voice', () => {
  assert.deepEqual(
    SEARCH_FILTER_TABS.map((t) => t.label),
    ['Чаты', 'Каналы', 'Медиа', 'Файлы', 'Ссылки', 'Музыка', 'Голосовые']
  );

  const now = 1_700_000_000_000;
  const base = createDefaultMessengerState(now);
  const workChat = createNewChat('Рабочий чат', '@work', 1, now + 1000);
  const chats = [...base.chats, workChat];

  const messagesByChat = {
    ...base.messagesByChat,
    'chat-saved': [
      createOutgoingMessage('chat-saved', 'Смотри фото отпуск.jpg', now + 100),
      createOutgoingMessage('chat-saved', 'https://example.com/docs', now + 200),
      createOutgoingMessage('chat-saved', 'Голосовое сообщение о встрече', now + 300),
    ],
    [workChat.id]: [
      createOutgoingMessage(workChat.id, 'Финальный отчет.pdf готов', now + 400),
      createOutgoingMessage(workChat.id, 'Новый трек.mp3 для интро', now + 500),
    ],
  };

  // Channels tab immediately shows Super X even with empty query
  const channels = filterChatsBySearchTab(chats, messagesByChat, 'channels', '');
  assert.deepEqual(
    channels.map((c) => c.id),
    ['chat-superx']
  );

  // Media, files, links, music, voice immediately return items with empty query & filter by text
  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'media', '').length, 1);
  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'files', '').length, 1);
  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'links', '').length, 1);
  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'music', '').length, 1);
  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'voice', '').length, 1);

  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'links', 'example').length, 1);
  assert.equal(searchMessagesByCategory(chats, messagesByChat, 'links', 'nomatch').length, 0);
});

test('deleteMessageFromState deletes any message (outgoing or incoming) and updates last message', () => {
  const now = 1_700_000_000_000;
  const base = createDefaultMessengerState(now);
  const m1 = { ...createOutgoingMessage('chat-saved', 'Первое', now), id: 'm1', isOutgoing: true };
  const m2 = { ...createOutgoingMessage('chat-saved', 'Второе входящее', now + 1000), id: 'm2', isOutgoing: false };

  let next: MessengerState = {
    ...base,
    messagesByChat: {
      ...base.messagesByChat,
      'chat-saved': [m1, m2],
    },
  };

  assert.equal(getLastMessage(next.messagesByChat, 'chat-saved')?.id, 'm2');

  next = deleteMessageFromState(next, 'chat-saved', 'm2');
  assert.equal(getLastMessage(next.messagesByChat, 'chat-saved')?.id, 'm1');

  next = deleteMessageFromState(next, 'chat-saved', 'm1');
  assert.equal(getLastMessage(next.messagesByChat, 'chat-saved'), undefined);
});

test('deleteChatFromState deletes user chats only and protects Збережене and Super X', () => {
  const now = 1_700_000_000_000;
  const base = createDefaultMessengerState(now);
  const userChat = createNewChat('Рабочий чат', '@work', 1, now + 1000);
  const state = {
    chats: [...base.chats, userChat],
    messagesByChat: {
      ...base.messagesByChat,
      [userChat.id]: [createOutgoingMessage(userChat.id, 'Привет', now + 2000)],
    },
    activeChatId: userChat.id,
  };

  // System chats cannot be deleted
  assert.equal(deleteChatFromState(state, 'chat-saved').chats.length, 3);
  assert.equal(deleteChatFromState(state, 'chat-superx').chats.length, 3);

  // User chat deletes cleanly and resets activeChatId to Збережене
  const afterDelete = deleteChatFromState(state, userChat.id);
  assert.equal(afterDelete.chats.length, 2);
  assert.equal(afterDelete.messagesByChat[userChat.id], undefined);
  assert.equal(afterDelete.activeChatId, 'chat-saved');
});

test('createOutgoingMessage trims text and getLastMessage returns latest message', () => {
  const now = 1_700_000_000_000;
  const msg = createOutgoingMessage('chat-1', '  Привет!  ', now);
  assert.equal(msg.text, 'Привет!');
  assert.equal(msg.isOutgoing, true);

  const last = getLastMessage({ 'chat-1': [msg] }, 'chat-1');
  assert.equal(last?.id, msg.id);
  assert.equal(getLastMessage({}, 'missing'), undefined);
});

test('findMatchingMessageIds, stepSearchMatchIndex, and splitTextByQuery work accurately', () => {
  const now = 1_700_000_000_000;
  const m1 = { ...createOutgoingMessage('c1', 'Первая заметка про релиз', now), id: 'm1' };
  const m2 = { ...createOutgoingMessage('c1', 'Обычное сообщение', now + 1000), id: 'm2' };
  const m3 = { ...createOutgoingMessage('c1', 'Вторая заметка [v2]', now + 2000), id: 'm3' };

  const matches = findMatchingMessageIds([m1, m2, m3], 'ЗаМетка');
  assert.deepEqual(matches, ['m3', 'm1']);
  assert.deepEqual(findMatchingMessageIds([m1, m2, m3], '   '), []);

  assert.equal(stepSearchMatchIndex(0, 2, 'older'), 1);
  assert.equal(stepSearchMatchIndex(1, 2, 'older'), 0);
  assert.equal(stepSearchMatchIndex(0, 2, 'newer'), 1);
  assert.equal(stepSearchMatchIndex(1, 2, 'newer'), 0);

  const segments = splitTextByQuery('Вторая заметка [v2]', '[v2]');
  assert.deepEqual(segments, [
    { text: 'Вторая заметка ', isMatch: false },
    { text: '[v2]', isMatch: true },
  ]);
});

test('formatMessageTime and formatChatListTime format timestamps cleanly', () => {
  const ts = new Date(2026, 11, 5, 9, 4).getTime();
  assert.equal(formatMessageTime(ts), '09:04');
  assert.equal(formatChatListTime(ts, ts + 60_000), '09:04');

  const older = new Date(2026, 11, 1, 9, 4).getTime();
  assert.equal(formatChatListTime(older, ts), '01.12');
  assert.equal(getChatInitials('Новый чат'), 'НЧ');
});
