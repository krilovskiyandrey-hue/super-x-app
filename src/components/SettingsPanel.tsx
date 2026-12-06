import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BatteryCharging,
  Bell,
  BookOpen,
  Check,
  Database,
  Eye,
  EyeOff,
  Folder,
  Gift,
  HelpCircle,
  Laptop,
  Languages,
  Lock,
  LogOut,
  MessageSquareHeart,
  Moon,
  Paintbrush,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  User,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import type { Account, ThemeMode } from '../types/auth';
import type { Chat, ChatMessage } from '../types/messenger';
import type { SettingsSectionId, UserSettings } from '../types/settings';
import {
  getChatInitials,
  isChannelChat,
  isSystemChat,
} from '../utils/messengerLogic';
import {
  APP_VERSION_LABEL,
  calculateStorageStats,
  DEFAULT_USER_SETTINGS,
  filterSettingsMenuItems,
  getLanguageLabel,
  SETTINGS_MENU_ITEMS,
  verifyDeveloperPassword,
} from '../utils/settingsLogic';
import { DeveloperPanelContent } from './DeveloperPanelContent';
import { SuperXLogo } from './SuperXLogo';

interface SettingsPanelProps {
  account: Account;
  theme: ThemeMode;
  chats: Chat[];
  messagesByChat: Record<string, ChatMessage[]>;
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onUpdateAccountName: (name: string) => void;
  onPublishSuperXUpdate: (text: string) => void;
  onDeleteSuperXMessage: (messageId: string) => void;
  onOpenSuperXChannel: () => void;
  onToggleTheme: () => void;
  onAddAccount: () => void;
  onLogout: () => void;
}

function renderItemIcon(id: SettingsSectionId) {
  switch (id) {
    case 'profile':
      return <User className="w-[18px] h-[18px] text-[#38bdf8]" />;
    case 'appearance':
      return <Paintbrush className="w-[18px] h-[18px] text-[#fb923c]" />;
    case 'privacy':
      return <Lock className="w-[18px] h-[18px] text-[#38bdf8]" />;
    case 'notifications':
      return <Bell className="w-[18px] h-[18px] text-[#60a5fa]" />;
    case 'storage':
      return <Database className="w-[18px] h-[18px] text-[#38bdf8]" />;
    case 'power':
      return <BatteryCharging className="w-[18px] h-[18px] text-[#4ade80]" />;
    case 'folders':
      return <Folder className="w-[18px] h-[18px] text-[#fbbf24]" />;
    case 'devices':
      return <Laptop className="w-[18px] h-[18px] text-[#38bdf8]" />;
    case 'language':
      return <Languages className="w-[18px] h-[18px] text-[#38bdf8]" />;
    case 'advanced':
      return <Settings className="w-[18px] h-[18px] text-[#94a3b8]" />;
    case 'premium':
      return <Star className="w-[18px] h-[18px] text-[#a78bfa] fill-[#a78bfa]" />;
    case 'stars':
      return <Sparkles className="w-[18px] h-[18px] text-[#fbbf24]" />;
    case 'gift':
      return <Gift className="w-[18px] h-[18px] text-[#f43f5e]" />;
    case 'ask':
      return <HelpCircle className="w-[18px] h-[18px] text-[#38bdf8]" />;
    case 'faq':
      return <BookOpen className="w-[18px] h-[18px] text-[#60a5fa]" />;
    case 'features':
      return <Zap className="w-[18px] h-[18px] text-[#22d3ee]" />;
    case 'policy':
      return <ShieldCheck className="w-[18px] h-[18px] text-[#4ade80]" />;
  }
}

interface SettingToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const SettingToggleRow: React.FC<SettingToggleRowProps> = ({
  label,
  description,
  checked,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--tg-bg-hover)] transition-colors"
  >
    <div className="min-w-0">
      <div className="text-[14px] font-medium text-[var(--tg-text-primary)]">
        {label}
      </div>
      {description && (
        <div className="text-[12.5px] text-[var(--tg-text-secondary)] mt-0.5 leading-snug">
          {description}
        </div>
      )}
    </div>
    <span
      aria-hidden="true"
      className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
        checked ? 'bg-[var(--tg-accent)] justify-end' : 'bg-black/20 dark:bg-white/20 justify-start'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
    </span>
  </button>
);

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  account,
  theme,
  chats,
  messagesByChat,
  settings,
  onUpdateSettings,
  onUpdateAccountName,
  onPublishSuperXUpdate,
  onDeleteSuperXMessage,
  onOpenSuperXChannel,
  onToggleTheme,
  onAddAccount,
  onLogout,
}) => {
  const [settingsSearch, setSettingsSearch] = useState('');
  const [activeSection, setActiveSection] = useState<SettingsSectionId | 'developer' | null>(
    null
  );
  const [qrOpen, setQrOpen] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState(account.name);
  const [profileBioDraft, setProfileBioDraft] = useState(settings.bio);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  // Secret developer access modal state
  const [devAuthOpen, setDevAuthOpen] = useState(false);
  const [devPassword, setDevPassword] = useState('');
  const [showDevPassword, setShowDevPassword] = useState(false);
  const [devAuthError, setDevAuthError] = useState('');
  const [devChecking, setDevChecking] = useState(false);

  const filteredItems = useMemo(
    () => filterSettingsMenuItems(SETTINGS_MENU_ITEMS, settingsSearch),
    [settingsSearch]
  );

  const storageStats = useMemo(
    () => calculateStorageStats(chats, messagesByChat),
    [chats, messagesByChat]
  );

  const superXPosts = useMemo(
    () => [...(messagesByChat['chat-superx'] ?? [])].reverse(),
    [messagesByChat]
  );

  const initials = getChatInitials(account.name);
  const activeItemMeta =
    activeSection && activeSection !== 'developer'
      ? SETTINGS_MENU_ITEMS.find((i) => i.id === activeSection) ?? null
      : null;

  const activeSectionTitle =
    activeSection === 'developer'
      ? 'Панель разработчика (Обновления)'
      : activeItemMeta?.label ?? null;

  const handleOpenSection = (id: SettingsSectionId) => {
    if (id === 'profile') {
      setProfileNameDraft(account.name);
      setProfileBioDraft(settings.bio);
      setProfileSavedNotice(false);
    }
    setActiveSection(id);
  };

  const handleOpenDevAuth = () => {
    setDevPassword('');
    setShowDevPassword(false);
    setDevAuthError('');
    setDevAuthOpen(true);
  };

  const handleCloseDevAuth = () => {
    setDevAuthOpen(false);
    setDevPassword('');
    setShowDevPassword(false);
    setDevAuthError('');
  };

  const handleDevPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (devChecking) return;
    setDevChecking(true);
    setDevAuthError('');
    try {
      const ok = await verifyDeveloperPassword(devPassword);
      if (ok) {
        setDevAuthOpen(false);
        setDevPassword('');
        setShowDevPassword(false);
        setDevAuthError('');
        setActiveSection('developer');
      } else {
        setDevAuthError('Неверный пароль');
      }
    } finally {
      setDevChecking(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = profileNameDraft.trim();
    if (trimmedName) {
      onUpdateAccountName(trimmedName);
    }
    onUpdateSettings({
      ...settings,
      bio: profileBioDraft.trim(),
    });
    setProfileSavedNotice(true);
    setTimeout(() => setProfileSavedNotice(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {activeSection && activeSectionTitle ? (
        /* Sub-panel View */
        <>
          <div className="h-12 px-2.5 border-b border-[var(--tg-border)] flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection(null)}
              aria-label="Назад к настройкам"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
            >
              <ArrowLeft className="w-[18px] h-[18px]" />
            </button>
            <h2 className="text-[15px] font-semibold text-[var(--tg-text-primary)] truncate">
              {activeSectionTitle}
            </h2>
          </div>

          <div
            key={`subpanel-${activeSection}`}
            data-testid="settings-subpanel-scroll"
            className="flex-1 overflow-y-auto scroll-smooth tg-scroll px-3.5 pt-3.5 pb-[96px] space-y-3"
          >
            {activeSection === 'profile' && (
              <>
                <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#007be5] to-[#00b8ff] text-white font-bold text-[18px] flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[16px] font-semibold text-[var(--tg-text-primary)] truncate">
                      {account.name}
                    </div>
                    <div className="text-[13px] text-[var(--tg-accent)] font-medium truncate">
                      @{account.username}
                    </div>
                    <div className="text-[12.5px] text-[var(--tg-text-secondary)] truncate">
                      {account.email}
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-3"
                >
                  <div>
                    <label
                      htmlFor="settings-profile-name"
                      className="block text-[12px] font-medium text-[var(--tg-text-secondary)] mb-1"
                    >
                      Имя
                    </label>
                    <input
                      id="settings-profile-name"
                      type="text"
                      value={profileNameDraft}
                      onChange={(e) => setProfileNameDraft(e.target.value)}
                      placeholder="Имя"
                      className="w-full h-10 px-3 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] text-[14px] text-[var(--tg-text-primary)] focus:border-[var(--tg-accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="settings-profile-bio"
                      className="block text-[12px] font-medium text-[var(--tg-text-secondary)] mb-1"
                    >
                      О себе
                    </label>
                    <textarea
                      id="settings-profile-bio"
                      rows={2}
                      value={profileBioDraft}
                      onChange={(e) => setProfileBioDraft(e.target.value)}
                      placeholder="Коротко о себе"
                      className="w-full p-2.5 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] text-[14px] text-[var(--tg-text-primary)] focus:border-[var(--tg-accent)] focus:outline-none resize-none"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="submit"
                      className="h-9 px-4 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[13.5px] font-semibold transition-colors"
                    >
                      Сохранить
                    </button>
                    {profileSavedNotice && (
                      <span className="text-[12.5px] text-[#4fae4e] font-medium">
                        Сохранено
                      </span>
                    )}
                  </div>
                </form>

                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full px-4 py-3 rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] flex items-center gap-3 text-[14px] font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Выйти из аккаунта</span>
                </button>
              </>
            )}

            {activeSection === 'appearance' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-3">
                  <div className="text-[13px] font-medium text-[var(--tg-text-secondary)]">
                    Тема оформления
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'light') onToggleTheme();
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        theme === 'light'
                          ? 'border-[var(--tg-accent)] bg-[var(--tg-accent-soft)]'
                          : 'border-[var(--tg-border)] bg-[var(--tg-bg-primary)] hover:bg-[var(--tg-bg-hover)]'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-amber-500 mb-1.5" />
                      <div className="text-[13.5px] font-semibold text-[var(--tg-text-primary)]">
                        Светлая
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'dark') onToggleTheme();
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        theme === 'dark'
                          ? 'border-[var(--tg-accent)] bg-[var(--tg-accent-soft)]'
                          : 'border-[var(--tg-border)] bg-[var(--tg-bg-primary)] hover:bg-[var(--tg-bg-hover)]'
                      }`}
                    >
                      <Moon className="w-4 h-4 text-[var(--tg-accent)] mb-1.5" />
                      <div className="text-[13.5px] font-semibold text-[var(--tg-text-primary)]">
                        Тёмная
                      </div>
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] overflow-hidden">
                  <SettingToggleRow
                    label="Компактный режим сообщений"
                    description="Уменьшает отступы в ленте сообщений"
                    checked={settings.compactMessages}
                    onChange={(v) =>
                      onUpdateSettings({ ...settings, compactMessages: v })
                    }
                  />
                </div>
              </div>
            )}

            {activeSection === 'privacy' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] divide-y divide-[var(--tg-border)] overflow-hidden">
                <SettingToggleRow
                  label="Показывать статус «в сети»"
                  description="Отображать индикатор активности в профиле"
                  checked={settings.showOnlineStatus}
                  onChange={(v) =>
                    onUpdateSettings({ ...settings, showOnlineStatus: v })
                  }
                />
                <div className="px-4 py-3">
                  <div className="text-[14px] font-medium text-[var(--tg-text-primary)]">
                    Вход по коду EmailJS и паролю
                  </div>
                  <div className="text-[12.5px] text-[var(--tg-text-secondary)] mt-0.5">
                    Аккаунт {account.email} защищён одноразовым кодом и постоянным паролем.
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] divide-y divide-[var(--tg-border)] overflow-hidden">
                <SettingToggleRow
                  label="Уведомления в чатах"
                  checked={settings.notificationsEnabled}
                  onChange={(v) =>
                    onUpdateSettings({ ...settings, notificationsEnabled: v })
                  }
                />
                <SettingToggleRow
                  label="Звуки сообщений"
                  checked={settings.soundEnabled}
                  onChange={(v) =>
                    onUpdateSettings({ ...settings, soundEnabled: v })
                  }
                />
                <SettingToggleRow
                  label="Уведомления канала Super X"
                  checked={settings.channelNotifications}
                  onChange={(v) =>
                    onUpdateSettings({ ...settings, channelNotifications: v })
                  }
                />
              </div>
            )}

            {activeSection === 'storage' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="text-[var(--tg-text-secondary)]">Чатов в памяти</span>
                    <span className="font-semibold text-[var(--tg-text-primary)] tabular-nums">
                      {storageStats.chatsCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="text-[var(--tg-text-secondary)]">Сообщений</span>
                    <span className="font-semibold text-[var(--tg-text-primary)] tabular-nums">
                      {storageStats.messagesCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="text-[var(--tg-text-secondary)]">Локальное хранилище</span>
                    <span className="font-semibold text-[var(--tg-accent)] tabular-nums">
                      {storageStats.estimatedKb} КБ
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...DEFAULT_USER_SETTINGS })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] text-[14px] font-medium text-[var(--tg-accent)] hover:bg-[var(--tg-bg-hover)] transition-colors"
                >
                  Сбросить параметры настроек
                </button>
              </div>
            )}

            {activeSection === 'power' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] divide-y divide-[var(--tg-border)] overflow-hidden">
                <SettingToggleRow
                  label="Плавные анимации"
                  checked={settings.animationsEnabled}
                  onChange={(v) =>
                    onUpdateSettings({ ...settings, animationsEnabled: v })
                  }
                />
                <SettingToggleRow
                  label="Энергосбережение"
                  description="Снижает нагрузку на анимации интерфейса"
                  checked={settings.powerSavingMode}
                  onChange={(v) =>
                    onUpdateSettings({ ...settings, powerSavingMode: v })
                  }
                />
              </div>
            )}

            {activeSection === 'folders' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] divide-y divide-[var(--tg-border)] overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[14px] font-medium">Все чаты</span>
                  <span className="text-[13px] text-[var(--tg-text-secondary)] tabular-nums">
                    {chats.length}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[14px] font-medium">Личные</span>
                  <span className="text-[13px] text-[var(--tg-text-secondary)] tabular-nums">
                    {chats.filter((c) => !isChannelChat(c) && !isSystemChat(c)).length}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[14px] font-medium">Каналы</span>
                  <span className="text-[13px] text-[var(--tg-text-secondary)] tabular-nums">
                    {chats.filter((c) => isChannelChat(c)).length}
                  </span>
                </div>
              </div>
            )}

            {activeSection === 'devices' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4">
                <div className="text-[12px] font-semibold uppercase tracking-wide text-[var(--tg-accent)] mb-2">
                  Текущая сессия
                </div>
                <div className="text-[14.5px] font-semibold text-[var(--tg-text-primary)]">
                  Super X Web ({APP_VERSION_LABEL})
                </div>
                <div className="text-[13px] text-[var(--tg-text-secondary)] mt-1">
                  Браузерная сессия • в сети
                </div>
              </div>
            )}

            {activeSection === 'language' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] divide-y divide-[var(--tg-border)] overflow-hidden">
                {(['ru', 'uk', 'en'] as const).map((langCode) => {
                  const selected = settings.language === langCode;
                  return (
                    <button
                      key={langCode}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, language: langCode })
                      }
                      className="w-full px-4 py-3 flex items-center justify-between text-[14px] font-medium text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
                    >
                      <span>{getLanguageLabel(langCode)}</span>
                      {selected && <Check className="w-4 h-4 text-[var(--tg-accent)]" />}
                    </button>
                  );
                })}
              </div>
            )}

            {activeSection === 'advanced' && (
              <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-2 text-[13.5px] text-[var(--tg-text-secondary)]">
                <div className="font-semibold text-[var(--tg-text-primary)]">
                  Системные параметры Super X
                </div>
                <p>Автосохранение переписок и параметров в локальном хранилище браузера включено.</p>
                <p className="text-[12.5px] text-[var(--tg-text-muted)]">
                  Версия сборки: {APP_VERSION_LABEL}
                </p>
              </div>
            )}

            {(activeSection === 'premium' ||
              activeSection === 'stars' ||
              activeSection === 'gift') &&
              activeItemMeta && (
                <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-5 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[var(--tg-accent-soft)] flex items-center justify-center">
                    {activeSection === 'stars' ? (
                      <Award className="w-6 h-6 text-amber-400" />
                    ) : activeSection === 'gift' ? (
                      <Gift className="w-6 h-6 text-rose-500" />
                    ) : (
                      <SuperXLogo size="sm" shape="circle" />
                    )}
                  </div>
                  <div className="text-[15.5px] font-semibold text-[var(--tg-text-primary)]">
                    {activeItemMeta.label}
                  </div>
                  <p className="text-[13px] text-[var(--tg-text-secondary)] leading-relaxed">
                    Расширенные возможности {activeItemMeta.label} будут доступны в следующих обновлениях Super X.
                  </p>
                </div>
              )}

            {(activeSection === 'ask' ||
              activeSection === 'faq' ||
              activeSection === 'features' ||
              activeSection === 'policy') &&
              activeItemMeta && (
                <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-2.5 text-[13.5px] text-[var(--tg-text-secondary)] leading-relaxed">
                  <div className="flex items-center gap-2 font-semibold text-[var(--tg-text-primary)]">
                    <MessageSquareHeart className="w-4 h-4 text-[var(--tg-accent)]" />
                    <span>{activeItemMeta.label}</span>
                  </div>
                  {activeSection === 'policy' && (
                    <p>
                      Ваши сообщения, список чатов и настройки хранятся локально на устройстве. При регистрации и входе email используется только для отправки одноразового кода подтверждения.
                    </p>
                  )}
                  {activeSection === 'features' && (
                    <p>
                      Super X поддерживает системные чаты «Збережене» и «Super X», быстрый поиск по категориям («Чаты», «Каналы», «Медиа», «Файлы», «Ссылки», «Музыка», «Голосовые»), удаление сообщений и чатов, а также светлую и тёмную темы.
                    </p>
                  )}
                  {activeSection === 'faq' && (
                    <p>
                      Для быстрого поиска переписок нажмите на строку поиска в списке чатов и выберите нужную категорию. Новые чаты можно создавать прямо через строку поиска.
                    </p>
                  )}
                  {activeSection === 'ask' && (
                    <p>
                      Если у вас возник вопрос по работе Super X, следите за уведомлениями в системном канале «Super X».
                    </p>
                  )}
                </div>
              )}

            {activeSection === 'developer' && (
              <DeveloperPanelContent
                accountEmail={account.email}
                superXPosts={superXPosts}
                storageStats={storageStats}
                onPublishSuperXUpdate={onPublishSuperXUpdate}
                onDeleteSuperXMessage={onDeleteSuperXMessage}
                onOpenSuperXChannel={onOpenSuperXChannel}
              />
            )}
          </div>
        </>
      ) : (
        /* Main Settings Menu matching reference screenshot */
        <>
          <div className="px-3 pt-2.5 pb-2 shrink-0">
            <div className="relative flex items-center rounded-full bg-[#eff2f6] dark:bg-[#2a2b2f] border border-transparent focus-within:border-[var(--tg-accent)]">
              <Search className="w-4 h-4 text-[var(--tg-text-muted)] absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={settingsSearch}
                onChange={(e) => setSettingsSearch(e.target.value)}
                placeholder="Пошук"
                aria-label="Поиск по настройкам"
                className={`w-full h-10 pl-10 bg-transparent text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-secondary)] focus:outline-none ${
                  settingsSearch ? 'pr-9' : 'pr-4'
                }`}
              />
              {settingsSearch && (
                <button
                  type="button"
                  onClick={() => setSettingsSearch('')}
                  aria-label="Очистить поиск настроек"
                  className="absolute right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            key="settings-main-scroll"
            data-testid="settings-scroll-container"
            className="flex-1 overflow-y-auto scroll-smooth tg-scroll pb-28"
          >
            {/* Current User Profile Header + QR button */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleOpenSection('profile')}
                className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl py-1 hover:opacity-90 transition-opacity"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#007be5] to-[#00b8ff] text-white font-semibold text-[16px] flex items-center justify-center shrink-0 shadow-2xs">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-[15.5px] font-semibold text-[var(--tg-text-primary)] truncate leading-tight">
                    {account.name}
                  </div>
                  <div className="text-[13px] text-[var(--tg-text-secondary)] mt-0.5 leading-tight">
                    {settings.showOnlineStatus ? 'в сети' : 'скрыт'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setQrOpen(true)}
                aria-label="QR-код профиля"
                title="QR-код"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tg-accent)] hover:bg-[var(--tg-accent-soft)] transition-colors shrink-0"
              >
                <QrCode className="w-[19px] h-[19px]" />
              </button>
            </div>

            {/* Add Account Action */}
            <button
              type="button"
              onClick={onAddAccount}
              className="w-full px-4 py-2.5 flex items-center gap-4 text-[14.5px] font-medium text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-[background-color]"
            >
              <span className="w-6 flex items-center justify-center text-[#22d3ee]">
                <UserPlus className="w-[19px] h-[19px]" />
              </span>
              <span>Добавить аккаунт</span>
            </button>

            <div className="my-1.5 border-t border-[var(--tg-border)]" />

            {/* Full Settings Items List */}
            {filteredItems.length === 0 ? (
              <div className="px-6 py-10 text-center text-[13.5px] text-[var(--tg-text-secondary)]">
                Ничего не найдено
              </div>
            ) : (
              <div className="py-0.5">
                {filteredItems.map((item, idx) => {
                  const prevGroup = idx > 0 ? filteredItems[idx - 1].group : item.group;
                  const showDivider = idx > 0 && item.group !== prevGroup;

                  const rightBadge =
                    item.id === 'appearance'
                      ? theme === 'dark'
                        ? 'Тёмная'
                        : 'Светлая'
                      : item.id === 'language'
                        ? getLanguageLabel(settings.language)
                        : null;

                  return (
                    <React.Fragment key={item.id}>
                      {showDivider && (
                        <div className="my-1.5 border-t border-[var(--tg-border)]" />
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenSection(item.id)}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[14.5px] font-medium text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-[background-color]"
                      >
                        <span className="flex items-center gap-4 min-w-0">
                          <span className="w-6 flex items-center justify-center shrink-0">
                            {renderItemIcon(item.id)}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {rightBadge && (
                          <span className="text-[12.5px] text-[var(--tg-text-secondary)] shrink-0">
                            {rightBadge}
                          </span>
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Version Footer (secret developer entry trigger) */}
            <div className="px-4 pt-4 pb-2">
              <button
                type="button"
                onClick={handleOpenDevAuth}
                aria-label={`Версия приложения ${APP_VERSION_LABEL}`}
                className="text-[12.5px] font-medium text-[var(--tg-text-muted)] hover:text-[var(--tg-text-secondary)] transition-colors text-left cursor-default select-none"
              >
                {APP_VERSION_LABEL}
              </button>
            </div>
          </div>
        </>
      )}

      {/* QR Code Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="QR-код профиля"
            className="w-full max-w-[330px] rounded-2xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] shadow-2xl p-5 text-center"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[15.5px] font-semibold text-[var(--tg-text-primary)]">
                QR-код профиля
              </h3>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                aria-label="Закрыть QR-код"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-white inline-block border border-black/10">
              <svg
                viewBox="0 0 21 21"
                className="w-40 h-40 text-[#0f172a]"
                aria-hidden="true"
              >
                <rect width="21" height="21" fill="#ffffff" />
                <path
                  d="M1 1h7v7H1zM2 2v5h5V2zM3 3h3v3H3zM13 1h7v7h-7zM14 2v5h5V2zM15 3h3v3h-3zM1 13h7v7H1zM2 14v5h5v-5zM3 15h3v3H3z"
                  fill="currentColor"
                />
                <path
                  d="M9 2h2v2H9zM10 5h2v3h-2zM2 9h3v2H2zM6 9h3v3H6zM11 9h2v2h-2zM14 9h2v4h-2zM17 9h3v2h-3zM9 13h4v2H9zM15 14h2v2h-2zM18 13h2v4h-2zM10 17h3v3h-3zM14 18h3v2h-3z"
                  fill="currentColor"
                />
              </svg>
            </div>

            <div className="mt-3 text-[15px] font-semibold text-[var(--tg-text-primary)]">
              {account.name}
            </div>
            <div className="text-[13.5px] font-medium text-[var(--tg-accent)]">
              @{account.username}
            </div>
            <div className="text-[12.5px] text-[var(--tg-text-secondary)] mt-0.5">
              {account.email}
            </div>
          </div>
        </div>
      )}

      {/* Secret Developer Password Modal */}
      {devAuthOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseDevAuth();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Вход в панель разработчика"
            className="w-full max-w-[360px] rounded-2xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] shadow-2xl p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[var(--tg-accent-soft)] text-[var(--tg-accent)] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <h3 className="text-[15.5px] font-semibold text-[var(--tg-text-primary)] truncate">
                  Панель разработчика
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseDevAuth}
                aria-label="Закрыть окно входа разработчика"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDevPasswordSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="dev-panel-password-input"
                  className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1.5"
                >
                  Пароль доступа
                </label>
                <div className="relative flex items-center">
                  <input
                    id="dev-panel-password-input"
                    type={showDevPassword ? 'text' : 'password'}
                    autoFocus
                    value={devPassword}
                    onChange={(e) => {
                      setDevPassword(e.target.value);
                      if (devAuthError) setDevAuthError('');
                    }}
                    placeholder="Введите пароль"
                    autoComplete="off"
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDevPassword((prev) => !prev)}
                    aria-label={showDevPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    title={showDevPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute right-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
                  >
                    {showDevPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {devAuthError && (
                <p role="alert" className="text-[13px] font-medium text-rose-500">
                  {devAuthError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCloseDevAuth}
                  className="h-9 px-3.5 rounded-xl border border-[var(--tg-border)] text-[13.5px] font-medium text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={devChecking}
                  className="h-9 px-4 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-60 text-white text-[13.5px] font-semibold transition-colors"
                >
                  Войти
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
