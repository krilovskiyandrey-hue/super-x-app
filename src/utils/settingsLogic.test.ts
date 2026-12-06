import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultMessengerState, createOutgoingMessage } from './messengerLogic';
import {
  APP_VERSION_LABEL,
  buildDevDispatchPayload,
  calculateStorageStats,
  filterSettingsMenuItems,
  getDevStageLabel,
  getLanguageLabel,
  resolveDevTarget,
  SETTINGS_MENU_ITEMS,
  UNCONFIGURED_DEV_WARNING,
  verifyDeveloperPassword,
} from './settingsLogic';

test('SETTINGS_MENU_ITEMS contains 17 Super X settings items without Super X Business or Developer Panel', () => {
  assert.equal(APP_VERSION_LABEL, 'Super X 1.0 X64');
  assert.deepEqual(
    SETTINGS_MENU_ITEMS.map((item) => item.label),
    [
      'Мой профиль',
      'Внешний вид',
      'Конфиденциальность и безопасность',
      'Уведомления и звуки',
      'Данные и хранилище',
      'Энергосбережение и анимация',
      'Папки для чатов',
      'Устройства',
      'Язык',
      'Продвинутые',
      'Super X Premium',
      'Мои звёзды',
      'Отправить подарок',
      'Задать вопрос',
      'Частые вопросы о Super X',
      'Возможности Super X',
      'Политика конфиденциальности',
    ]
  );
  assert.equal(
    SETTINGS_MENU_ITEMS.some((i) => i.label.toLowerCase().includes('разработчик')),
    false
  );
  assert.equal(
    SETTINGS_MENU_ITEMS.some((i) => i.label.toLowerCase().includes('business')),
    false
  );
});

test('filterSettingsMenuItems filters settings labels case-insensitively', () => {
  const byAppearance = filterSettingsMenuItems(SETTINGS_MENU_ITEMS, 'внешний');
  assert.equal(byAppearance.length, 1);
  assert.equal(byAppearance[0].id, 'appearance');

  const bySuperX = filterSettingsMenuItems(SETTINGS_MENU_ITEMS, 'Super X');
  assert.equal(bySuperX.length, 3);

  assert.equal(filterSettingsMenuItems(SETTINGS_MENU_ITEMS, '').length, 17);
  assert.equal(filterSettingsMenuItems(SETTINGS_MENU_ITEMS, 'разработчик').length, 0);
  assert.equal(filterSettingsMenuItems(SETTINGS_MENU_ITEMS, 'Business').length, 0);
});

test('verifyDeveloperPassword strictly accepts only the exact developer password', async () => {
  const secret =
    '7e7riofkfkroepe82o8r8k388riri392itkfkfjjrlrj373773727e7riofkfkroepe82o8r8k388riri392itkfkfjjrlrj37377372';
  assert.equal(await verifyDeveloperPassword(secret), true);
  assert.equal(await verifyDeveloperPassword(`${secret} `), false);
  assert.equal(await verifyDeveloperPassword(secret.slice(0, -1)), false);
  assert.equal(await verifyDeveloperPassword('wrong-password'), false);
  assert.equal(await verifyDeveloperPassword(''), false);
});

test('calculateStorageStats and getLanguageLabel return accurate summaries', () => {
  const state = createDefaultMessengerState(1_700_000_000_000);
  const messagesByChat = {
    ...state.messagesByChat,
    'chat-saved': [createOutgoingMessage('chat-saved', 'Тестовая заметка', 1_700_000_001_000)],
  };

  const stats = calculateStorageStats(state.chats, messagesByChat);
  assert.equal(stats.chatsCount, 2);
  assert.equal(stats.messagesCount, 1);
  assert.ok(stats.estimatedKb >= 1);

  assert.equal(getLanguageLabel('ru'), 'Русский');
  assert.equal(getLanguageLabel('uk'), 'Українська');
  assert.equal(getLanguageLabel('en'), 'English');
});

test('resolveDevTarget, buildDevDispatchPayload, and getDevStageLabel handle unconfigured, webhook, and GitHub targets', () => {
  assert.deepEqual(resolveDevTarget('', ''), { mode: 'unconfigured' });
  assert.deepEqual(resolveDevTarget('acme/super-x', ''), { mode: 'unconfigured' });
  assert.deepEqual(resolveDevTarget('https://hooks.example.com/build', ''), {
    mode: 'webhook',
    url: 'https://hooks.example.com/build',
  });
  assert.deepEqual(resolveDevTarget('acme/super-x', 'ghp_123'), {
    mode: 'github',
    repo: 'acme/super-x',
    url: 'https://api.github.com/repos/acme/super-x/dispatches',
  });
  assert.equal(resolveDevTarget('invalid target', 'tok').mode, 'invalid');

  const attachments = [
    { id: 'img-1', name: 'gift.png', dataUrl: 'data:image/png;base64,AAAA' },
  ];
  const webhookPayload = buildDevDispatchPayload(
    '  Добавь подарки  ',
    attachments,
    'webhook',
    12345
  );
  assert.equal(webhookPayload.task, 'Добавь подарки');
  assert.equal(
    (webhookPayload.images as Array<{ base64: string }>)[0].base64,
    'data:image/png;base64,AAAA'
  );

  const githubPayload = buildDevDispatchPayload(
    'Добавь подарки',
    attachments,
    'github',
    12345
  );
  assert.equal(githubPayload.event_type, 'superx-ai-build');
  assert.equal(
    (githubPayload.client_payload as { task: string }).task,
    'Добавь подарки'
  );

  assert.equal(getDevStageLabel('queued'), 'Черновик (в очереди)');
  assert.equal(getDevStageLabel('sending'), 'Отправка задачи...');
  assert.equal(getDevStageLabel('done'), 'Отправлено');
  assert.equal(getDevStageLabel('error'), 'Ошибка отправки');
  assert.ok(UNCONFIGURED_DEV_WARNING.includes('Не настроен Webhook / GitHub API'));
});
