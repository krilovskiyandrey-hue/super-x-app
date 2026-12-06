export type SettingsSectionId =
  | 'profile'
  | 'appearance'
  | 'privacy'
  | 'notifications'
  | 'storage'
  | 'power'
  | 'folders'
  | 'devices'
  | 'language'
  | 'advanced'
  | 'premium'
  | 'stars'
  | 'gift'
  | 'ask'
  | 'faq'
  | 'features'
  | 'policy';

export interface UserSettings {
  bio: string;
  showOnlineStatus: boolean;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  channelNotifications: boolean;
  animationsEnabled: boolean;
  powerSavingMode: boolean;
  language: 'ru' | 'uk' | 'en';
  compactMessages: boolean;
}

export interface SettingsMenuItem {
  id: SettingsSectionId;
  label: string;
  group: 'main' | 'plus' | 'help';
}

export type DevTaskStage = 'queued' | 'sending' | 'done' | 'error';

export type DevTaskMode = 'webhook' | 'github' | 'draft';

export interface DevTaskAttachment {
  id: string;
  name: string;
  dataUrl: string;
}

export interface DevConnectionSettings {
  endpointOrRepo: string;
  apiToken: string;
}

export interface DevBuildTask {
  id: string;
  prompt: string;
  attachments: DevTaskAttachment[];
  createdAt: number;
  stage: DevTaskStage;
  mode: DevTaskMode;
  statusDetail?: string;
}
