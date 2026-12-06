import type { Chat, ChatMessage } from '../types/messenger';
import type {
  DevBuildTask,
  DevConnectionSettings,
  DevTaskAttachment,
  DevTaskStage,
  SettingsMenuItem,
  UserSettings,
} from '../types/settings';
import { normalizeEmail } from './authLogic';

const SETTINGS_KEY_PREFIX = 'superx_settings_v1::';
const DEV_CONNECTION_KEY_PREFIX = 'superx_dev_conn_v1::';
const DEV_TASKS_KEY_PREFIX = 'superx_dev_tasks_v1::';

export const APP_VERSION_LABEL = 'Super X 1.0 X64';

export const DEFAULT_DEV_CONNECTION: DevConnectionSettings = {
  endpointOrRepo: '',
  apiToken: '',
};

export const UNCONFIGURED_DEV_WARNING =
  'Не настроен Webhook / GitHub API — задача сохранена в черновик/очередь, но код автоматически не изменён';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  bio: '',
  showOnlineStatus: true,
  notificationsEnabled: true,
  soundEnabled: true,
  channelNotifications: true,
  animationsEnabled: true,
  powerSavingMode: false,
  language: 'ru',
  compactMessages: false,
};

export const SETTINGS_MENU_ITEMS: ReadonlyArray<SettingsMenuItem> = [
  { id: 'profile', label: 'Мой профиль', group: 'main' },
  { id: 'appearance', label: 'Внешний вид', group: 'main' },
  { id: 'privacy', label: 'Конфиденциальность и безопасность', group: 'main' },
  { id: 'notifications', label: 'Уведомления и звуки', group: 'main' },
  { id: 'storage', label: 'Данные и хранилище', group: 'main' },
  { id: 'power', label: 'Энергосбережение и анимация', group: 'main' },
  { id: 'folders', label: 'Папки для чатов', group: 'main' },
  { id: 'devices', label: 'Устройства', group: 'main' },
  { id: 'language', label: 'Язык', group: 'main' },
  { id: 'advanced', label: 'Продвинутые', group: 'main' },
  { id: 'premium', label: 'Super X Premium', group: 'plus' },
  { id: 'stars', label: 'Мои звёзды', group: 'plus' },
  { id: 'gift', label: 'Отправить подарок', group: 'plus' },
  { id: 'ask', label: 'Задать вопрос', group: 'help' },
  { id: 'faq', label: 'Частые вопросы о Super X', group: 'help' },
  { id: 'features', label: 'Возможности Super X', group: 'help' },
  { id: 'policy', label: 'Политика конфиденциальности', group: 'help' },
];

export function filterSettingsMenuItems(
  items: ReadonlyArray<SettingsMenuItem>,
  query: string
): SettingsMenuItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter((item) => item.label.toLowerCase().includes(q));
}

export interface StorageStats {
  chatsCount: number;
  messagesCount: number;
  estimatedKb: number;
}

export function calculateStorageStats(
  chats: Chat[],
  messagesByChat: Record<string, ChatMessage[]>
): StorageStats {
  const messagesCount = Object.values(messagesByChat).reduce(
    (sum, list) => sum + list.length,
    0
  );
  const rawBytes = JSON.stringify({ chats, messagesByChat }).length * 2;
  return {
    chatsCount: chats.length,
    messagesCount,
    estimatedKb: Math.max(1, Math.round((rawBytes / 1024) * 10) / 10),
  };
}

export function getLanguageLabel(lang: UserSettings['language']): string {
  switch (lang) {
    case 'uk':
      return 'Українська';
    case 'en':
      return 'English';
    default:
      return 'Русский';
  }
}

export function loadUserSettings(email: string): UserSettings {
  try {
    const raw = localStorage.getItem(`${SETTINGS_KEY_PREFIX}${normalizeEmail(email)}`);
    if (!raw) return { ...DEFAULT_USER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_USER_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_USER_SETTINGS };
  }
}

export function saveUserSettings(email: string, settings: UserSettings): void {
  try {
    localStorage.setItem(
      `${SETTINGS_KEY_PREFIX}${normalizeEmail(email)}`,
      JSON.stringify(settings)
    );
  } catch {
    // ignore storage errors
  }
}

const DEV_PANEL_PASSWORD_HASH =
  '83843b5dbe632f13a3008e3c8953df04728d26fa75ebe1c38024a6d9d355d096';

export async function verifyDeveloperPassword(candidate: string): Promise<boolean> {
  if (!candidate) return false;
  const encoded = new TextEncoder().encode(candidate);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return hex === DEV_PANEL_PASSWORD_HASH;
}

export type ResolvedDevTarget =
  | { mode: 'unconfigured' }
  | { mode: 'webhook'; url: string }
  | { mode: 'github'; repo: string; url: string }
  | { mode: 'invalid'; error: string };

const GITHUB_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export function resolveDevTarget(
  endpointOrRepo: string,
  apiToken = ''
): ResolvedDevTarget {
  const trimmed = endpointOrRepo.trim();
  const trimmedToken = apiToken.trim();
  if (!trimmed) {
    return { mode: 'unconfigured' };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return { mode: 'webhook', url: parsed.toString() };
      }
    } catch {
      return { mode: 'invalid', error: 'Некорректный URL Webhook' };
    }
  }

  if (GITHUB_REPO_RE.test(trimmed)) {
    if (!trimmedToken) {
      return { mode: 'unconfigured' };
    }
    return {
      mode: 'github',
      repo: trimmed,
      url: `https://api.github.com/repos/${trimmed}/dispatches`,
    };
  }

  return {
    mode: 'invalid',
    error: 'Укажите URL (https://...) или репозиторий в формате owner/repo',
  };
}

export function buildDevDispatchPayload(
  prompt: string,
  attachments: DevTaskAttachment[],
  mode: 'webhook' | 'github',
  createdAt = Date.now()
): Record<string, unknown> {
  const images = attachments.map((item) => ({
    name: item.name,
    base64: item.dataUrl,
  }));

  if (mode === 'github') {
    return {
      event_type: 'superx-ai-build',
      client_payload: {
        app: 'Super X',
        version: APP_VERSION_LABEL,
        task: prompt.trim(),
        images,
        createdAt,
      },
    };
  }

  return {
    app: 'Super X',
    version: APP_VERSION_LABEL,
    task: prompt.trim(),
    images,
    createdAt,
  };
}

export function getDevStageLabel(stage: DevTaskStage | string): string {
  switch (stage) {
    case 'queued':
      return 'Черновик (в очереди)';
    case 'sending':
      return 'Отправка задачи...';
    case 'done':
      return 'Отправлено';
    case 'error':
      return 'Ошибка отправки';
    default:
      return 'Черновик (в очереди)';
  }
}

export function formatDevTaskDateTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function loadDevConnectionSettings(email: string): DevConnectionSettings {
  try {
    const raw = localStorage.getItem(
      `${DEV_CONNECTION_KEY_PREFIX}${normalizeEmail(email)}`
    );
    if (!raw) return { ...DEFAULT_DEV_CONNECTION };
    const parsed = JSON.parse(raw) as Partial<DevConnectionSettings>;
    return {
      endpointOrRepo:
        typeof parsed.endpointOrRepo === 'string' ? parsed.endpointOrRepo : '',
      apiToken: typeof parsed.apiToken === 'string' ? parsed.apiToken : '',
    };
  } catch {
    return { ...DEFAULT_DEV_CONNECTION };
  }
}

export function saveDevConnectionSettings(
  email: string,
  conn: DevConnectionSettings
): void {
  try {
    localStorage.setItem(
      `${DEV_CONNECTION_KEY_PREFIX}${normalizeEmail(email)}`,
      JSON.stringify(conn)
    );
  } catch {
    // ignore storage errors
  }
}

export function loadDevBuildTasks(email: string): DevBuildTask[] {
  try {
    const raw = localStorage.getItem(`${DEV_TASKS_KEY_PREFIX}${normalizeEmail(email)}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DevBuildTask[]) : [];
  } catch {
    return [];
  }
}

export function saveDevBuildTasks(email: string, tasks: DevBuildTask[]): void {
  const key = `${DEV_TASKS_KEY_PREFIX}${normalizeEmail(email)}`;
  const capped = tasks.slice(0, 25);
  try {
    localStorage.setItem(key, JSON.stringify(capped));
  } catch {
    // Fallback without heavy Base64 payloads if quota exceeded
    try {
      const lite = capped.map((t) => ({
        ...t,
        attachments: t.attachments.map((a) => ({ ...a, dataUrl: '' })),
      }));
      localStorage.setItem(key, JSON.stringify(lite));
    } catch {
      // ignore storage errors
    }
  }
}
