import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Forward,
  Image,
  Search,
  Send,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type { Chat, ChatMessage } from '../types/messenger';
import {
  findMatchingMessageIds,
  formatMessageTime,
  isSavedChat,
  isSuperXChat,
  isSystemChat,
  splitTextByQuery,
  stepSearchMatchIndex,
} from '../utils/messengerLogic';
import { SuperXLogo } from './SuperXLogo';

interface ChatWindowProps {
  chat: Chat | null;
  messages: ChatMessage[];
  onBackMobile: () => void;
  onSendMessage: (text: string) => void;
  onDeleteMessage: (messageId: string) => void;
  onRequestDeleteChat: (chat: Chat) => void;
}

const SAVED_MESSAGES_FEATURES = [
  { icon: Forward, text: 'Пересылайте сюда нужные сообщения' },
  { icon: Image, text: 'Храните здесь фотки и видео' },
  { icon: Smartphone, text: 'Заходите в этот чат с любых устройств' },
  { icon: Search, text: 'Найдите нужное сообщение — поможет поиск' },
] as const;

export const ChatWindow: React.FC<ChatWindowProps> = ({
  chat,
  messages,
  onBackMobile,
  onSendMessage,
  onDeleteMessage,
  onRequestDeleteChat,
}) => {
  const [draft, setDraft] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const feedRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const savedChat = chat ? isSavedChat(chat) : false;
  const superXChat = chat ? isSuperXChat(chat) : false;
  const systemChat = chat ? isSystemChat(chat) : false;

  const matchingMessageIds = useMemo(
    () => (searchOpen ? findMatchingMessageIds(messages, searchQuery) : []),
    [messages, searchOpen, searchQuery]
  );

  const matchingIdSet = useMemo(
    () => new Set(matchingMessageIds),
    [matchingMessageIds]
  );

  const activeMatchMessageId =
    matchingMessageIds.length > 0
      ? matchingMessageIds[Math.min(activeMatchIdx, matchingMessageIds.length - 1)]
      : null;

  // Reset search & draft when switching chats
  useEffect(() => {
    setDraft('');
    setSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIdx(0);
  }, [chat?.id]);

  // Clamp or reset active match index when matches change
  useEffect(() => {
    setActiveMatchIdx(0);
  }, [searchQuery, chat?.id]);

  useEffect(() => {
    if (activeMatchIdx >= matchingMessageIds.length && matchingMessageIds.length > 0) {
      setActiveMatchIdx(matchingMessageIds.length - 1);
    }
  }, [activeMatchIdx, matchingMessageIds.length]);

  // Focus search input when opened
  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  // Auto-scroll to bottom when switching chat or adding messages (when not actively browsing search results)
  useEffect(() => {
    if (searchOpen && searchQuery.trim()) return;
    const el = feedRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [chat?.id, messages.length, searchOpen, searchQuery]);

  // Smooth scroll active search match into view
  useEffect(() => {
    if (!activeMatchMessageId) return;
    const target = messageRefs.current.get(activeMatchMessageId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeMatchMessageId]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft]);

  if (!chat) {
    return (
      <main className="flex-1 tg-wallpaper relative flex items-center justify-center p-4">
        <div className="tg-wallpaper-pattern absolute inset-0" />
        <div className="relative z-10 px-4 py-2 rounded-full bg-black/25 text-white text-[14px] font-medium backdrop-blur-xs">
          Выберите чат или создайте новый
        </div>
      </main>
    );
  }

  const handleToggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setSearchQuery('');
      setActiveMatchIdx(0);
    } else {
      setSearchOpen(true);
    }
  };

  const handleCloseSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIdx(0);
  };

  const handleStepMatch = (direction: 'older' | 'newer') => {
    if (matchingMessageIds.length === 0) return;
    setActiveMatchIdx((prev) =>
      stepSearchMatchIndex(prev, matchingMessageIds.length, direction)
    );
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCloseSearch();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleStepMatch(e.shiftKey ? 'newer' : 'older');
    }
  };

  const hasSearchQuery = searchQuery.trim().length > 0;

  return (
    <main className="flex-1 flex flex-col h-full min-w-0 tg-wallpaper relative overflow-hidden">
      <div className="tg-wallpaper-pattern absolute inset-0" />

      {/* Active Chat Header */}
      <header className="relative z-20 h-14 px-3 sm:px-4 bg-[var(--tg-bg-primary)] border-b border-[var(--tg-border)] flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Назад к списку чатов"
            className="md:hidden w-11 h-11 -ml-1.5 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)] shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative shrink-0">
            {savedChat ? (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#4da2f5] to-[#2e8cd1] text-white flex items-center justify-center">
                <Bookmark className="w-4 h-4 fill-white" />
              </div>
            ) : (
              <SuperXLogo size="sm" shape="circle" className="shadow-none" />
            )}
            {!systemChat && chat.isOnline && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[var(--tg-bg-primary)] bg-[#4fae4e]"
              />
            )}
          </div>

          <div className="min-w-0">
            <h1 className="font-semibold text-[15px] text-[var(--tg-text-primary)] truncate leading-tight">
              {chat.title}
            </h1>
            {!savedChat && chat.description && (
              <p
                className={`text-[12.5px] truncate leading-tight mt-0.5 ${
                  !systemChat && chat.isOnline
                    ? 'text-[var(--tg-accent)] font-medium'
                    : 'text-[var(--tg-text-secondary)]'
                }`}
              >
                {chat.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleSearch}
            aria-label="Поиск сообщений в чате"
            aria-expanded={searchOpen}
            title="Поиск по сообщениям"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              searchOpen
                ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                : 'text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)]'
            }`}
          >
            <Search className="w-[19px] h-[19px]" />
          </button>

          {!systemChat && (
            <button
              type="button"
              onClick={() => onRequestDeleteChat(chat)}
              aria-label="Удалить чат"
              title="Удалить чат"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-rose-500 hover:bg-rose-500/12 transition-colors"
            >
              <Trash2 className="w-[18px] h-[18px]" />
            </button>
          )}
        </div>
      </header>

      {/* Compact In-Chat Message Search Bar */}
      {searchOpen && (
        <div
          role="search"
          aria-label="Поиск по сообщениям текущего чата"
          className="relative z-20 px-3 sm:px-4 py-2 bg-[var(--tg-bg-primary)]/95 backdrop-blur-xs border-b border-[var(--tg-border)] flex items-center gap-2 shrink-0"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Поиск сообщений..."
              aria-label="Поиск по сообщениям чата"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--tg-bg-secondary)] text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] border border-transparent focus:border-[var(--tg-accent)] focus:bg-[var(--tg-bg-primary)] focus:outline-none"
            />
          </div>

          {hasSearchQuery && (
            <span
              data-testid="chat-search-counter"
              className="text-[12.5px] font-medium text-[var(--tg-text-secondary)] tabular-nums whitespace-nowrap px-1"
            >
              {matchingMessageIds.length > 0
                ? `${activeMatchIdx + 1} из ${matchingMessageIds.length}`
                : '0 из 0'}
            </span>
          )}

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStepMatch('older')}
              disabled={matchingMessageIds.length === 0}
              aria-label="Предыдущее совпадение"
              title="Вверх (более раннее)"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)] hover:text-[var(--tg-text-primary)] disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepMatch('newer')}
              disabled={matchingMessageIds.length === 0}
              aria-label="Следующее совпадение"
              title="Вниз (более новое)"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)] hover:text-[var(--tg-text-primary)] disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleCloseSearch}
              aria-label="Закрыть поиск"
              title="Закрыть поиск"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)] hover:text-[var(--tg-text-primary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Message Feed */}
      <div
        ref={feedRef}
        data-testid="message-feed"
        className="relative z-10 flex-1 overflow-y-auto tg-scroll px-3 sm:px-6 py-4"
      >
        <div className="max-w-[760px] mx-auto flex flex-col justify-end min-h-full space-y-2">
          {messages.length === 0 ? (
            savedChat ? (
              <section
                aria-label="Ваше личное хранилище"
                className="my-auto mx-auto w-full max-w-[350px] px-6 py-6 rounded-2xl bg-white/88 dark:bg-[#1e1f24]/90 backdrop-blur-md border border-black/8 dark:border-white/10 shadow-lg text-[var(--tg-text-primary)]"
              >
                <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#007be5] to-[#00b8ff] dark:from-[#0284c7] dark:to-[#22d3ee] text-white flex items-center justify-center shadow-sm">
                  <Bookmark className="w-7 h-7 fill-white" />
                </div>

                <h2 className="mt-4 text-center text-[17px] font-semibold tracking-tight text-[var(--tg-text-primary)]">
                  Ваше личное хранилище
                </h2>

                <ul className="mt-4 space-y-2.5 text-[13.5px] text-[var(--tg-text-secondary)]">
                  {SAVED_MESSAGES_FEATURES.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[var(--tg-accent-soft)] text-[var(--tg-accent)] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="leading-snug text-[var(--tg-text-primary)]">
                        {text}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : superXChat ? (
              <section
                aria-label="Официальный канал Super X"
                className="my-auto mx-auto w-full max-w-[350px] px-6 py-6 rounded-2xl bg-white/88 dark:bg-[#1e1f24]/90 backdrop-blur-md border border-black/8 dark:border-white/10 shadow-lg text-center text-[var(--tg-text-primary)]"
              >
                <div className="flex justify-center">
                  <SuperXLogo size="lg" shape="circle" />
                </div>
                <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-[var(--tg-text-primary)]">
                  Канал Super X
                </h2>
                <p className="mt-2 text-[13.5px] text-[var(--tg-text-secondary)] leading-relaxed">
                  Здесь появляются важные системные уведомления, новости и обновления платформы.
                </p>
              </section>
            ) : (
              <div className="my-auto mx-auto px-5 py-4 rounded-2xl bg-black/25 dark:bg-black/40 text-white text-center max-w-xs backdrop-blur-xs">
                <div className="font-semibold text-[15px]">Сообщений пока нет</div>
                <div className="text-[13px] text-white/85 mt-1">
                  Напишите первое сообщение в этот чат.
                </div>
              </div>
            )
          ) : (
            messages.map((msg) => {
              const isOut = msg.isOutgoing;
              const isActiveMatch = msg.id === activeMatchMessageId;
              const isAnyMatch = hasSearchQuery && matchingIdSet.has(msg.id);
              const segments = splitTextByQuery(
                msg.text,
                searchOpen ? searchQuery : ''
              );

              return (
                <div
                  key={msg.id}
                  ref={(el) => {
                    if (el) {
                      messageRefs.current.set(msg.id, el);
                    } else {
                      messageRefs.current.delete(msg.id);
                    }
                  }}
                  data-testid="chat-message"
                  className={`group flex items-end gap-1.5 ${
                    isOut ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {isOut && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(msg.id)}
                      aria-label={`Удалить сообщение: ${msg.text.slice(0, 24)}`}
                      title="Удалить сообщение"
                      className="w-7 h-7 mb-0.5 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] bg-[var(--tg-bg-primary)]/80 hover:bg-rose-500/15 hover:text-rose-500 opacity-60 sm:opacity-35 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 hover:opacity-100 transition-opacity shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div
                    className={`relative max-w-[82%] sm:max-w-[72%] px-3.5 py-2 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.08)] text-[15px] leading-[1.38] break-words transition-shadow ${
                      isOut
                        ? 'bg-[var(--tg-bubble-out)] text-[var(--tg-text-primary)] rounded-br-[4px]'
                        : 'bg-[var(--tg-bubble-in)] text-[var(--tg-text-primary)] rounded-bl-[4px]'
                    } ${
                      isActiveMatch
                        ? 'ring-2 ring-[var(--tg-accent)] shadow-md'
                        : isAnyMatch
                          ? 'ring-1 ring-[var(--tg-accent)]/50'
                          : ''
                    }`}
                  >
                    {/* Tail */}
                    {isOut ? (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 11 20"
                        className="absolute -right-[8px] bottom-0 w-[11px] h-[20px] fill-[var(--tg-bubble-out)] pointer-events-none"
                      >
                        <path d="M0 0v20h11C5.5 17.5 2.5 13 0 0z" />
                      </svg>
                    ) : (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 11 20"
                        className="absolute -left-[8px] bottom-0 w-[11px] h-[20px] fill-[var(--tg-bubble-in)] pointer-events-none"
                      >
                        <path d="M11 0v20H0c5.5-2.5 8.5-7 11-20z" />
                      </svg>
                    )}

                    <div className="whitespace-pre-wrap">
                      {segments.map((seg, idx) =>
                        seg.isMatch ? (
                          <mark
                            key={idx}
                            className={`rounded-[2px] ${
                              isActiveMatch
                                ? 'bg-amber-300 text-gray-950 dark:bg-amber-400 dark:text-gray-950'
                                : 'bg-amber-200/75 text-inherit dark:bg-amber-400/35'
                            }`}
                          >
                            {seg.text}
                          </mark>
                        ) : (
                          <React.Fragment key={idx}>{seg.text}</React.Fragment>
                        )
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-1 mt-1 select-none">
                      <span
                        className={`text-[11px] tabular-nums ${
                          isOut
                            ? 'text-[#1e6fb8] dark:text-[#7fd4ff]'
                            : 'text-[var(--tg-text-secondary)]'
                        }`}
                      >
                        {formatMessageTime(msg.timestamp)}
                      </span>
                      {isOut && (
                        <CheckCheck className="w-3.5 h-3.5 text-[var(--tg-check-read)]" />
                      )}
                    </div>
                  </div>

                  {!isOut && (
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(msg.id)}
                      aria-label={`Удалить сообщение: ${msg.text.slice(0, 24)}`}
                      title="Удалить сообщение"
                      className="w-7 h-7 mb-0.5 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] bg-[var(--tg-bg-primary)]/80 hover:bg-rose-500/15 hover:text-rose-500 opacity-60 sm:opacity-35 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 hover:opacity-100 transition-opacity shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Message Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="relative z-20 px-3 sm:px-5 pb-3 pt-1 flex justify-center shrink-0"
      >
        <div className="w-full max-w-[760px] flex items-end gap-2">
          <div className="flex-1 flex items-center px-3.5 py-2 rounded-2xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] shadow-sm">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Сообщение..."
              aria-label="Текст сообщения"
              className="w-full max-h-[128px] bg-transparent text-[15px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:outline-none resize-none leading-[1.35] tg-scroll"
            />
          </div>

          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Отправить сообщение"
            className="w-12 h-12 rounded-full bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-45 disabled:hover:bg-[var(--tg-accent)] text-white shadow-md flex items-center justify-center shrink-0 transition-transform active:scale-95"
          >
            <Send className="w-5 h-5 ml-0.5" />
          </button>
        </div>
      </form>
    </main>
  );
};
