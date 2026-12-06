import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCheck,
  FileText,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  Mic,
  Music,
  Pin,
  Search,
  Settings,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Account, ThemeMode } from '../types/auth';
import type { Chat, ChatMessage, SearchCategoryTab } from '../types/messenger';
import type { UserSettings } from '../types/settings';
import {
  filterAndSortChats,
  filterChatsBySearchTab,
  formatChatListTime,
  getLastMessage,
  isSavedChat,
  isSystemChat,
  SEARCH_FILTER_TABS,
  searchMessagesByCategory,
  splitTextByQuery,
} from '../utils/messengerLogic';
import { SettingsPanel } from './SettingsPanel';
import { SuperXLogo } from './SuperXLogo';

interface ChatSidebarProps {
  account: Account;
  theme: ThemeMode;
  chats: Chat[];
  messagesByChat: Record<string, ChatMessage[]>;
  activeChatId: string | null;
  searchQuery: string;
  activeTab: 'chats' | 'settings';
  settings: UserSettings;
  onTabChange: (tab: 'chats' | 'settings') => void;
  onSearchChange: (q: string) => void;
  onSelectChat: (chatId: string) => void;
  onOpenNewChat: (prefillTitle?: string) => void;
  onRequestDeleteChat: (chat: Chat) => void;
  onUpdateSettings: (next: UserSettings) => void;
  onUpdateAccountName: (name: string) => void;
  onPublishSuperXUpdate: (text: string) => void;
  onDeleteSuperXMessage: (messageId: string) => void;
  onOpenSuperXChannel: () => void;
  onAddAccount: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

const EMPTY_CATEGORY_COPY: Record<
  Exclude<SearchCategoryTab, 'chats'>,
  { title: string; subtitle: string }
> = {
  channels: {
    title: 'Каналы не найдены',
    subtitle: 'Подпишитесь на каналы или измените поисковый запрос.',
  },
  media: {
    title: 'Медиа не найдены',
    subtitle: 'Фото и видео из переписок появятся в этом разделе.',
  },
  files: {
    title: 'Файлы не найдены',
    subtitle: 'Документы и файлы из сообщений появятся здесь.',
  },
  links: {
    title: 'Ссылки не найдены',
    subtitle: 'Отправленные и полученные ссылки появятся в этом разделе.',
  },
  music: {
    title: 'Музыка не найдена',
    subtitle: 'Аудиофайлы и музыкальные треки появятся здесь.',
  },
  voice: {
    title: 'Голосовые не найдены',
    subtitle: 'Голосовые сообщения из чатов появятся в этом разделе.',
  },
};

function renderCategoryIcon(category: Exclude<SearchCategoryTab, 'chats' | 'channels'>) {
  switch (category) {
    case 'media':
      return <ImageIcon className="w-4 h-4" />;
    case 'files':
      return <FileText className="w-4 h-4" />;
    case 'links':
      return <Link2 className="w-4 h-4" />;
    case 'music':
      return <Music className="w-4 h-4" />;
    case 'voice':
      return <Mic className="w-4 h-4" />;
  }
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  account,
  theme,
  chats,
  messagesByChat,
  activeChatId,
  searchQuery,
  activeTab,
  settings,
  onTabChange,
  onSearchChange,
  onSelectChat,
  onOpenNewChat,
  onRequestDeleteChat,
  onUpdateSettings,
  onUpdateAccountName,
  onPublishSuperXUpdate,
  onDeleteSuperXMessage,
  onOpenSuperXChannel,
  onAddAccount,
  onToggleTheme,
  onLogout,
}) => {
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchTab, setSearchTab] = useState<SearchCategoryTab>('chats');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsSearchActive(false);
    setSearchTab('chats');
  }, [account.email]);

  const trimmedSearch = searchQuery.trim();

  const displayedChats = useMemo(() => {
    if (!isSearchActive) {
      return filterAndSortChats(chats, messagesByChat, searchQuery);
    }
    if (searchTab === 'chats' || searchTab === 'channels') {
      return filterChatsBySearchTab(chats, messagesByChat, searchTab, searchQuery);
    }
    return [];
  }, [chats, messagesByChat, isSearchActive, searchTab, searchQuery]);

  const messageCategoryResults = useMemo(() => {
    if (!isSearchActive || searchTab === 'chats' || searchTab === 'channels') {
      return [];
    }
    return searchMessagesByCategory(chats, messagesByChat, searchTab, searchQuery);
  }, [chats, messagesByChat, isSearchActive, searchTab, searchQuery]);

  const handleActivateSearch = () => {
    setIsSearchActive(true);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const handleExitSearch = () => {
    setIsSearchActive(false);
    setSearchTab('chats');
    onSearchChange('');
    searchInputRef.current?.blur();
  };

  const isMessageTab =
    isSearchActive && searchTab !== 'chats' && searchTab !== 'channels';

  return (
    <aside
      aria-label="Список чатов и настройки"
      className="relative flex flex-col h-full w-full md:w-[360px] lg:w-[380px] shrink-0 bg-[var(--tg-bg-primary)] border-r border-[var(--tg-border)] select-none"
    >
      {activeTab === 'chats' ? (
        <>
          {/* Search Bar (with back arrow "<" when search is active, no compose icon) */}
          <div className="px-3 pt-2.5 pb-2 flex items-center gap-1.5 shrink-0">
            {isSearchActive && (
              <button
                type="button"
                onClick={handleExitSearch}
                aria-label="Назад к списку чатов"
                title="Назад"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] shrink-0 transition-colors"
              >
                <ArrowLeft className="w-[18px] h-[18px]" />
              </button>
            )}

            <div className="relative flex-1 flex items-center rounded-full bg-[#eff2f6] dark:bg-[#2a2b2f] border border-transparent focus-within:border-[var(--tg-accent)]">
              <Search className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onFocus={handleActivateSearch}
                onClick={handleActivateSearch}
                onChange={(e) => {
                  if (!isSearchActive) setIsSearchActive(true);
                  onSearchChange(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    handleExitSearch();
                  }
                }}
                placeholder="Пошук"
                aria-label="Поиск по чатам"
                className={`w-full h-10 pl-10 bg-transparent text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-secondary)] focus:outline-none ${
                  searchQuery ? 'pr-9' : 'pr-4'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Очистить поиск"
                  className="absolute right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Search Filter Tabs */}
          {isSearchActive && (
            <div
              role="tablist"
              aria-label="Категории поиска"
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                  e.currentTarget.scrollLeft += e.deltaY;
                }
              }}
              className="px-2 border-b border-[var(--tg-border)] flex items-center gap-0.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0"
            >
              {SEARCH_FILTER_TABS.map((tab) => {
                const selected = searchTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setSearchTab(tab.id)}
                    className={`relative px-2.5 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selected
                        ? 'text-[var(--tg-accent)]'
                        : 'text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)]'
                    }`}
                  >
                    {tab.label}
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-t-full bg-[var(--tg-accent)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Chat List / Search Category Results */}
          <div
            data-testid="chat-list-scroll"
            className="flex-1 overflow-y-auto scroll-smooth tg-scroll px-2 pt-1 pb-28 space-y-0.5"
            role="list"
          >
            {isMessageTab ? (
              messageCategoryResults.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center px-6 py-12">
                  <div className="w-11 h-11 rounded-full bg-[var(--tg-accent-soft)] text-[var(--tg-accent)] flex items-center justify-center mb-3">
                    {renderCategoryIcon(
                      searchTab as Exclude<SearchCategoryTab, 'chats' | 'channels'>
                    )}
                  </div>
                  <p className="text-[14.5px] font-medium text-[var(--tg-text-primary)]">
                    {
                      EMPTY_CATEGORY_COPY[
                        searchTab as Exclude<SearchCategoryTab, 'chats'>
                      ].title
                    }
                  </p>
                  <p className="text-[13px] text-[var(--tg-text-secondary)] mt-1">
                    {
                      EMPTY_CATEGORY_COPY[
                        searchTab as Exclude<SearchCategoryTab, 'chats'>
                      ].subtitle
                    }
                  </p>
                </div>
              ) : (
                messageCategoryResults.map(({ chat, message }) => {
                  const savedChat = isSavedChat(chat);
                  const segments = splitTextByQuery(message.text, trimmedSearch);

                  return (
                    <div key={message.id} role="listitem">
                      <button
                        type="button"
                        onClick={() => onSelectChat(chat.id)}
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--tg-bg-hover)] transition-[background-color]"
                      >
                        <div className="relative shrink-0">
                          {savedChat ? (
                            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#4da2f5] to-[#2e8cd1] text-white flex items-center justify-center shadow-2xs">
                              <Bookmark className="w-4 h-4 fill-white" />
                            </div>
                          ) : (
                            <SuperXLogo size="sm" shape="circle" className="shadow-2xs" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[14px] text-[var(--tg-text-primary)] truncate">
                              {chat.title}
                            </span>
                            <span className="text-[12px] text-[var(--tg-text-secondary)] tabular-nums shrink-0">
                              {formatChatListTime(message.timestamp)}
                            </span>
                          </div>
                          <p className="text-[13px] text-[var(--tg-text-secondary)] truncate mt-0.5 flex items-center gap-1.5">
                            <span className="text-[var(--tg-accent)] shrink-0">
                              {renderCategoryIcon(
                                searchTab as Exclude<
                                  SearchCategoryTab,
                                  'chats' | 'channels'
                                >
                              )}
                            </span>
                            <span className="truncate">
                              {segments.map((seg, idx) =>
                                seg.isMatch ? (
                                  <mark
                                    key={idx}
                                    className="bg-amber-200/80 dark:bg-amber-400/35 text-inherit rounded-[2px]"
                                  >
                                    {seg.text}
                                  </mark>
                                ) : (
                                  <React.Fragment key={idx}>{seg.text}</React.Fragment>
                                )
                              )}
                            </span>
                          </p>
                        </div>
                      </button>
                    </div>
                  );
                })
              )
            ) : displayedChats.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center px-6 py-12">
                <Search className="w-9 h-9 text-[var(--tg-text-muted)] mb-2.5 opacity-60" />
                <p className="text-[14.5px] font-medium text-[var(--tg-text-primary)]">
                  {isSearchActive && searchTab === 'channels'
                    ? EMPTY_CATEGORY_COPY.channels.title
                    : 'Чаты не найдены'}
                </p>
                <p className="text-[13px] text-[var(--tg-text-secondary)] mt-1">
                  {isSearchActive && searchTab === 'channels'
                    ? EMPTY_CATEGORY_COPY.channels.subtitle
                    : 'Попробуйте другой запрос или создайте новый чат.'}
                </p>
                {trimmedSearch && (!isSearchActive || searchTab === 'chats') && (
                  <button
                    type="button"
                    onClick={() => onOpenNewChat(trimmedSearch)}
                    className="mt-4 h-9 px-4 rounded-full bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Создать «{trimmedSearch}»</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {displayedChats.map((chat) => {
                  const isActive = chat.id === activeChatId;
                  const savedChat = isSavedChat(chat);
                  const systemChat = isSystemChat(chat);
                  const isPinned = Boolean(chat.isPinned || systemChat);
                  const lastMsg = getLastMessage(messagesByChat, chat.id);

                  const previewText = lastMsg ? lastMsg.text : 'Нет сообщений';

                  const timeLabel = lastMsg
                    ? formatChatListTime(lastMsg.timestamp)
                    : systemChat
                      ? ''
                      : formatChatListTime(chat.createdAt);

                  const showReadCheck = Boolean(lastMsg && lastMsg.isOutgoing);

                  return (
                    <div
                      key={chat.id}
                      role="listitem"
                      className={`group flex items-center gap-1 rounded-xl transition-[background-color] ${
                        isActive
                          ? 'bg-[var(--tg-accent)] text-white'
                          : 'hover:bg-[var(--tg-bg-hover)] text-[var(--tg-text-primary)]'
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={`Чат ${chat.title}`}
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => onSelectChat(chat.id)}
                        className="flex-1 min-w-0 flex items-center gap-3 px-2.5 py-2 text-left rounded-xl"
                      >
                        {/* Avatar */}
                        <div className="relative shrink-0">
                          {savedChat ? (
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#4da2f5] to-[#2e8cd1] text-white flex items-center justify-center shadow-2xs">
                              <Bookmark className="w-5 h-5 fill-white" />
                            </div>
                          ) : (
                            <SuperXLogo size="chat" shape="circle" className="shadow-2xs" />
                          )}

                          {!systemChat && chat.isOnline && (
                            <span
                              aria-label="в сети"
                              className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 bg-[#4fae4e] ${
                                isActive
                                  ? 'border-[var(--tg-accent)]'
                                  : 'border-[var(--tg-bg-primary)]'
                              }`}
                            />
                          )}
                        </div>

                        {/* Text & Meta */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[14.5px] truncate leading-tight">
                              {chat.title}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              {showReadCheck && timeLabel && (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    isActive ? 'text-white/90' : 'text-[var(--tg-check-read)]'
                                  }`}
                                />
                              )}
                              {timeLabel && (
                                <span
                                  className={`text-[12px] tabular-nums ${
                                    isActive ? 'text-white/85' : 'text-[var(--tg-text-secondary)]'
                                  }`}
                                >
                                  {timeLabel}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-0.5 min-h-[19px]">
                            <p
                              className={`text-[13.5px] truncate leading-snug ${
                                isActive ? 'text-white/90' : 'text-[var(--tg-text-secondary)]'
                              }`}
                            >
                              {previewText}
                            </p>

                            {isPinned && (
                              <Pin
                                aria-label="Закреплённый чат"
                                className={`w-3.5 h-3.5 shrink-0 rotate-45 ${
                                  isActive ? 'text-white/85' : 'text-[var(--tg-text-muted)]'
                                }`}
                              />
                            )}
                          </div>
                        </div>
                      </button>

                      {!systemChat && (
                        <button
                          type="button"
                          onClick={() => onRequestDeleteChat(chat)}
                          aria-label={`Удалить чат ${chat.title}`}
                          title="Удалить чат"
                          className={`mr-1.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-opacity ${
                            isActive
                              ? 'text-white/85 hover:text-white hover:bg-white/15 opacity-75 sm:opacity-50 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                              : 'text-[var(--tg-text-secondary)] hover:text-rose-500 hover:bg-rose-500/12 opacity-65 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                          }`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {/* Quick create shortcut while searching non-empty query in Chats */}
                {trimmedSearch &&
                  (!isSearchActive || searchTab === 'chats') &&
                  !displayedChats.some(
                    (c) => c.title.toLowerCase() === trimmedSearch.toLowerCase()
                  ) && (
                    <button
                      type="button"
                      onClick={() => onOpenNewChat(trimmedSearch)}
                      className="w-full mt-1 flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-[var(--tg-accent)] hover:bg-[var(--tg-accent-soft)] transition-colors"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        Создать чат «{trimmedSearch}»
                      </span>
                    </button>
                  )}
              </>
            )}
          </div>
        </>
      ) : (
        /* Settings Panel ("Налаштування") */
        <SettingsPanel
          account={account}
          theme={theme}
          chats={chats}
          messagesByChat={messagesByChat}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onUpdateAccountName={onUpdateAccountName}
          onPublishSuperXUpdate={onPublishSuperXUpdate}
          onDeleteSuperXMessage={onDeleteSuperXMessage}
          onOpenSuperXChannel={onOpenSuperXChannel}
          onToggleTheme={onToggleTheme}
          onAddAccount={onAddAccount}
          onLogout={onLogout}
        />
      )}

      {/* Floating Bottom Pill Navigation ("Чати" and "Налаштування") */}
      <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex justify-center px-4 z-20">
        <nav
          aria-label="Навигация мессенджера"
          className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-white/92 dark:bg-[#232429]/92 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
        >
          <button
            type="button"
            onClick={() => onTabChange('chats')}
            aria-current={activeTab === 'chats' ? 'page' : undefined}
            className={`px-4 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors min-w-[82px] ${
              activeTab === 'chats'
                ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                : 'text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)]'
            }`}
          >
            <MessageCircle
              className={`w-[18px] h-[18px] ${
                activeTab === 'chats' ? 'fill-current' : ''
              }`}
            />
            <span>Чати</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('settings')}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`px-3.5 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors min-w-[88px] ${
              activeTab === 'settings'
                ? 'bg-[var(--tg-accent-soft)] text-[var(--tg-accent)]'
                : 'text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)]'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
            <span>Налаштування</span>
          </button>
        </nav>
      </div>
    </aside>
  );
};
