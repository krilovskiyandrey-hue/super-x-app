import React, { useEffect, useMemo, useState } from 'react';
import { LogOut, Moon, MoreHorizontal, Sun } from 'lucide-react';
import type { Account, ThemeMode } from '../types/auth';
import type { Chat, ChatMessage, MessengerState } from '../types/messenger';
import type { UserSettings } from '../types/settings';
import {
  createNewChat,
  createOutgoingMessage,
  createSuperXSystemChat,
  deleteChatFromState,
  deleteMessageFromState,
} from '../utils/messengerLogic';
import { loadMessengerState, saveMessengerState } from '../utils/messengerStorage';
import { loadUserSettings, saveUserSettings } from '../utils/settingsLogic';
import { ChatSidebar } from './ChatSidebar';
import { ChatWindow } from './ChatWindow';
import { ConfirmDeleteChatModal } from './ConfirmDeleteChatModal';
import { NewChatModal } from './NewChatModal';
import { SuperXLogo } from './SuperXLogo';

interface MessengerLayoutProps {
  account: Account;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUpdateAccountName: (name: string) => void;
  onAddAccount: () => void;
  onLogout: () => void;
}

export const MessengerLayout: React.FC<MessengerLayoutProps> = ({
  account,
  theme,
  onToggleTheme,
  onUpdateAccountName,
  onAddAccount,
  onLogout,
}) => {
  const [state, setState] = useState<MessengerState>(() =>
    loadMessengerState(account.email)
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadUserSettings(account.email)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarTab, setSidebarTab] = useState<'chats' | 'settings'>('chats');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);
  const [newChatPrefill, setNewChatPrefill] = useState('');
  const [chatToDelete, setChatToDelete] = useState<Chat | null>(null);

  // Reload state & settings when active account changes
  useEffect(() => {
    setState(loadMessengerState(account.email));
    setSettings(loadUserSettings(account.email));
    setMobileChatOpen(false);
    setSearchQuery('');
    setSidebarTab('chats');
  }, [account.email]);

  // Persist chats, messages & settings per account
  useEffect(() => {
    saveMessengerState(account.email, state);
  }, [account.email, state]);

  useEffect(() => {
    saveUserSettings(account.email, settings);
  }, [account.email, settings]);

  const activeChat = useMemo(
    () => state.chats.find((c) => c.id === state.activeChatId) ?? null,
    [state.chats, state.activeChatId]
  );

  const activeMessages = activeChat
    ? state.messagesByChat[activeChat.id] ?? []
    : [];

  const handleSelectChat = (chatId: string) => {
    setState((prev) => ({ ...prev, activeChatId: chatId }));
    setMobileChatOpen(true);
  };

  const handleOpenNewChat = (prefillTitle = '') => {
    setNewChatPrefill(prefillTitle);
    setNewChatModalOpen(true);
  };

  const handleCreateChat = (title: string, description: string) => {
    const chat = createNewChat(title, description, state.chats.length);
    setState((prev) => ({
      chats: [chat, ...prev.chats],
      messagesByChat: {
        ...prev.messagesByChat,
        [chat.id]: [],
      },
      activeChatId: chat.id,
    }));
    setSearchQuery('');
    setSidebarTab('chats');
    setMobileChatOpen(true);
  };

  const handleSendMessage = (text: string) => {
    if (!activeChat) return;
    const newMsg = createOutgoingMessage(activeChat.id, text);
    setState((prev) => ({
      ...prev,
      messagesByChat: {
        ...prev.messagesByChat,
        [activeChat.id]: [...(prev.messagesByChat[activeChat.id] ?? []), newMsg],
      },
    }));
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!activeChat) return;
    setState((prev) => deleteMessageFromState(prev, activeChat.id, messageId));
  };

  const handleConfirmDeleteChat = (chatId: string) => {
    setState((prev) => deleteChatFromState(prev, chatId));
    if (state.activeChatId === chatId) {
      setMobileChatOpen(false);
    }
  };

  const handlePublishSuperXUpdate = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const superXMsg: ChatMessage = {
      id: `superx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      chatId: 'chat-superx',
      text: trimmed,
      isOutgoing: false,
      timestamp: Date.now(),
    };
    setState((prev) => {
      const hasSuperX = prev.chats.some((c) => c.id === 'chat-superx');
      const nextChats = hasSuperX
        ? prev.chats
        : [...prev.chats, createSuperXSystemChat()];
      return {
        ...prev,
        chats: nextChats,
        messagesByChat: {
          ...prev.messagesByChat,
          'chat-superx': [...(prev.messagesByChat['chat-superx'] ?? []), superXMsg],
        },
      };
    });
  };

  const handleDeleteSuperXMessage = (messageId: string) => {
    setState((prev) => deleteMessageFromState(prev, 'chat-superx', messageId));
  };

  const handleOpenSuperXChannel = () => {
    setState((prev) => ({ ...prev, activeChatId: 'chat-superx' }));
    setSidebarTab('chats');
    setMobileChatOpen(true);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--tg-bg-primary)] text-[var(--tg-text-primary)]">
      {/* Top App Bar matching image_19.png ("..." + small X logo + "Super X") */}
      <header className="h-11 px-3 bg-[#f3f6fa] dark:bg-[#141416] border-b border-[var(--tg-border)] flex items-center justify-between gap-2 shrink-0 select-none">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setMobileChatOpen(false);
              setSidebarTab((t) => (t === 'chats' ? 'settings' : 'chats'));
            }}
            aria-label="Меню и настройки"
            title="Меню"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <SuperXLogo size="xs" shape="circle" className="!w-6 !h-6 shadow-xs" />
            <span className="text-[14px] font-semibold tracking-tight text-[var(--tg-text-primary)] truncate">
              Super X
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'
            }
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Выйти из аккаунта"
            title="Выйти"
            className="h-8 px-2.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Выйти</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar */}
        <div
          className={`${
            mobileChatOpen ? 'hidden md:flex' : 'flex'
          } w-full md:w-auto h-full shrink-0`}
        >
          <ChatSidebar
            account={account}
            theme={theme}
            chats={state.chats}
            messagesByChat={state.messagesByChat}
            activeChatId={state.activeChatId}
            searchQuery={searchQuery}
            activeTab={sidebarTab}
            settings={settings}
            onTabChange={setSidebarTab}
            onSearchChange={setSearchQuery}
            onSelectChat={handleSelectChat}
            onOpenNewChat={handleOpenNewChat}
            onRequestDeleteChat={setChatToDelete}
            onUpdateSettings={setSettings}
            onUpdateAccountName={onUpdateAccountName}
            onPublishSuperXUpdate={handlePublishSuperXUpdate}
            onDeleteSuperXMessage={handleDeleteSuperXMessage}
            onOpenSuperXChannel={handleOpenSuperXChannel}
            onAddAccount={onAddAccount}
            onToggleTheme={onToggleTheme}
            onLogout={onLogout}
          />
        </div>

        {/* Right Chat Window */}
        <div
          className={`${
            mobileChatOpen ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 h-full`}
        >
          <ChatWindow
            chat={activeChat}
            messages={activeMessages}
            onBackMobile={() => setMobileChatOpen(false)}
            onSendMessage={handleSendMessage}
            onDeleteMessage={handleDeleteMessage}
            onRequestDeleteChat={setChatToDelete}
          />
        </div>
      </div>

      <NewChatModal
        open={newChatModalOpen}
        initialTitle={newChatPrefill}
        onClose={() => setNewChatModalOpen(false)}
        onCreate={handleCreateChat}
      />

      <ConfirmDeleteChatModal
        chat={chatToDelete}
        onClose={() => setChatToDelete(null)}
        onConfirm={handleConfirmDeleteChat}
      />
    </div>
  );
};
