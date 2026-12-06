import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Megaphone,
  Send,
  Settings2,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import type { ChatMessage } from '../types/messenger';
import type {
  DevBuildTask,
  DevConnectionSettings,
  DevTaskAttachment,
  DevTaskStage,
} from '../types/settings';
import { formatChatListTime } from '../utils/messengerLogic';
import {
  APP_VERSION_LABEL,
  buildDevDispatchPayload,
  formatDevTaskDateTime,
  getDevStageLabel,
  loadDevBuildTasks,
  loadDevConnectionSettings,
  resolveDevTarget,
  saveDevBuildTasks,
  saveDevConnectionSettings,
  UNCONFIGURED_DEV_WARNING,
  type StorageStats,
} from '../utils/settingsLogic';
import { SuperXLogo } from './SuperXLogo';

interface DeveloperPanelContentProps {
  accountEmail: string;
  superXPosts: ChatMessage[];
  storageStats: StorageStats;
  onPublishSuperXUpdate: (text: string) => void;
  onDeleteSuperXMessage: (messageId: string) => void;
  onOpenSuperXChannel: () => void;
}

function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Неподдерживаемый формат изображения'));
      }
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}

export const DeveloperPanelContent: React.FC<DeveloperPanelContentProps> = ({
  accountEmail,
  superXPosts,
  storageStats,
  onPublishSuperXUpdate,
  onDeleteSuperXMessage,
  onOpenSuperXChannel,
}) => {
  // AI Developer state
  const [taskPrompt, setTaskPrompt] = useState('');
  const [attachments, setAttachments] = useState<DevTaskAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [connection, setConnection] = useState<DevConnectionSettings>(() =>
    loadDevConnectionSettings(accountEmail)
  );
  const [showApiToken, setShowApiToken] = useState(false);
  const [buildHistory, setBuildHistory] = useState<DevBuildTask[]>(() =>
    loadDevBuildTasks(accountEmail)
  );
  const [activeStage, setActiveStage] = useState<DevTaskStage | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'warning' | 'error' | 'success';
    text: string;
  } | null>(null);
  const [isRunningBuild, setIsRunningBuild] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // News / Updates publish state
  const [updateTitleDraft, setUpdateTitleDraft] = useState('');
  const [updateBodyDraft, setUpdateBodyDraft] = useState('');
  const [updatePublishedNotice, setUpdatePublishedNotice] = useState(false);

  // Sync per account
  useEffect(() => {
    setConnection(loadDevConnectionSettings(accountEmail));
    setBuildHistory(loadDevBuildTasks(accountEmail));
    setStatusBanner(null);
    setActiveStage(null);
  }, [accountEmail]);

  const handleUpdateConnection = (patch: Partial<DevConnectionSettings>) => {
    setConnection((prev) => {
      const next = { ...prev, ...patch };
      saveDevConnectionSettings(accountEmail, next);
      return next;
    });
    if (statusBanner) setStatusBanner(null);
  };

  const handleAttachFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setAttachmentError('');
    const selected = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (selected.length === 0) {
      setAttachmentError('Выберите файлы изображений (PNG, JPG, WebP)');
      e.target.value = '';
      return;
    }

    try {
      const loaded = await Promise.all(
        selected.slice(0, 6).map(async (file, idx) => ({
          id: `att-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          dataUrl: await readImageFileAsDataUrl(file),
        }))
      );
      setAttachments((prev) => [...prev, ...loaded].slice(0, 8));
    } catch {
      setAttachmentError('Не удалось загрузить одно из изображений');
    } finally {
      e.target.value = '';
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const persistTaskToHistory = (task: DevBuildTask) => {
    setBuildHistory((prev) => {
      const next = [task, ...prev];
      saveDevBuildTasks(accountEmail, next);
      return next;
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setBuildHistory((prev) => {
      const next = prev.filter((t) => t.id !== taskId);
      saveDevBuildTasks(accountEmail, next);
      return next;
    });
  };

  const resolvedTarget = resolveDevTarget(
    connection.endpointOrRepo,
    connection.apiToken
  );

  const handleSubmitBuildTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRunningBuild) return;

    const trimmedPrompt = taskPrompt.trim();
    if (!trimmedPrompt && attachments.length === 0) return;

    const target = resolveDevTarget(
      connection.endpointOrRepo,
      connection.apiToken
    );

    if (target.mode === 'invalid') {
      setStatusBanner({ kind: 'error', text: target.error });
      setConnectionOpen(true);
      return;
    }

    const createdAt = Date.now();
    const taskId = `task-${createdAt}-${Math.random().toString(36).slice(2, 6)}`;
    const snapshotAttachments = [...attachments];
    const displayPrompt = trimmedPrompt || 'Задача со скриншотами';

    if (target.mode === 'unconfigured') {
      setActiveStage('queued');
      setStatusBanner({ kind: 'warning', text: UNCONFIGURED_DEV_WARNING });
      persistTaskToHistory({
        id: taskId,
        prompt: displayPrompt,
        attachments: snapshotAttachments,
        createdAt,
        stage: 'queued',
        mode: 'draft',
        statusDetail: UNCONFIGURED_DEV_WARNING,
      });
      setTaskPrompt('');
      setAttachments([]);
      return;
    }

    setStatusBanner(null);
    setIsRunningBuild(true);
    setActiveStage('sending');

    const payload = buildDevDispatchPayload(
      displayPrompt,
      snapshotAttachments,
      target.mode,
      createdAt
    );
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (target.mode === 'github') {
      headers.Accept = 'application/vnd.github+json';
    }
    if (connection.apiToken.trim()) {
      headers.Authorization = `Bearer ${connection.apiToken.trim()}`;
    }

    try {
      const res = await fetch(target.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const okMsg =
        target.mode === 'github'
          ? `Задача отправлена в GitHub (${target.repo}, HTTP ${res.status})`
          : `Задача успешно отправлена на Webhook (HTTP ${res.status})`;

      setActiveStage('done');
      setStatusBanner({ kind: 'success', text: okMsg });
      persistTaskToHistory({
        id: taskId,
        prompt: displayPrompt,
        attachments: snapshotAttachments,
        createdAt,
        stage: 'done',
        mode: target.mode,
        statusDetail: okMsg,
      });
      setTaskPrompt('');
      setAttachments([]);
    } catch (err) {
      const reason =
        err instanceof Error && err.message
          ? `Ошибка сервера: ${err.message}`
          : 'Не удалось отправить запрос на Webhook / GitHub';
      setActiveStage('error');
      setStatusBanner({ kind: 'error', text: reason });
      persistTaskToHistory({
        id: taskId,
        prompt: displayPrompt,
        attachments: snapshotAttachments,
        createdAt,
        stage: 'error',
        mode: target.mode,
        statusDetail: reason,
      });
    } finally {
      setIsRunningBuild(false);
    }
  };

  const handlePublishUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const title = updateTitleDraft.trim();
    const body = updateBodyDraft.trim();
    if (!body && !title) return;

    const fullText = title && body ? `${title}\n\n${body}` : title || body;
    onPublishSuperXUpdate(fullText);
    setUpdateTitleDraft('');
    setUpdateBodyDraft('');
    setUpdatePublishedNotice(true);
    setTimeout(() => setUpdatePublishedNotice(false), 2500);
  };

  const connectionBadgeLabel =
    resolvedTarget.mode === 'github'
      ? `GitHub: ${resolvedTarget.repo}`
      : resolvedTarget.mode === 'webhook'
        ? 'Webhook подключён'
        : 'Подключение не настроено';

  return (
    <div className="space-y-4">
      {/* 1. Primary Block: AI Developer (Code Auto-Update) */}
      <section
        aria-label="ИИ-разработчик (Автообновление кода)"
        className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#007be5] to-[#00b8ff] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-semibold text-[var(--tg-text-primary)] leading-snug">
                ИИ-разработчик (Автообновление кода)
              </h3>
              <p className="text-[12px] text-[var(--tg-text-secondary)] truncate">
                {connectionBadgeLabel}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmitBuildTask} className="space-y-3">
          <div>
            <label
              htmlFor="dev-ai-task-prompt"
              className="block text-[12px] font-medium text-[var(--tg-text-secondary)] mb-1"
            >
              Задача или описание новой функции
            </label>
            <textarea
              id="dev-ai-task-prompt"
              rows={4}
              value={taskPrompt}
              onChange={(e) => setTaskPrompt(e.target.value)}
              placeholder="Например: Добавь первые подарки, как на скрине"
              className="w-full p-2.5 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none resize-y min-h-[92px]"
            />
          </div>

          {/* Attach Screenshots */}
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleAttachFiles}
              aria-label="Прикрепить скриншоты"
              className="sr-only"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded-xl border border-[var(--tg-border)] bg-[var(--tg-bg-primary)] hover:bg-[var(--tg-bg-hover)] text-[13px] font-medium text-[var(--tg-text-primary)] inline-flex items-center gap-1.5 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-[var(--tg-accent)]" />
                <span>Прикрепить скриншоты</span>
              </button>
              {attachments.length > 0 && (
                <span className="text-[12px] text-[var(--tg-text-secondary)] tabular-nums">
                  Файлов: {attachments.length}
                </span>
              )}
            </div>

            {attachmentError && (
              <p role="alert" className="text-[12.5px] text-rose-500 font-medium">
                {attachmentError}
              </p>
            )}

            {attachments.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="relative group rounded-xl overflow-hidden border border-[var(--tg-border)] bg-[var(--tg-bg-primary)] aspect-square"
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(att.id)}
                      aria-label={`Удалить ${att.name}`}
                      title="Удалить изображение"
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white hover:bg-rose-500 flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Collapsible Connection Settings (GitHub / Webhook API) */}
          <div className="rounded-xl border border-[var(--tg-border)] bg-[var(--tg-bg-primary)] overflow-hidden">
            <button
              type="button"
              aria-expanded={connectionOpen}
              onClick={() => setConnectionOpen((prev) => !prev)}
              className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-[13px] font-medium text-[var(--tg-text-primary)] hover:bg-[var(--tg-bg-hover)] transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Settings2 className="w-4 h-4 text-[var(--tg-accent)] shrink-0" />
                <span className="truncate">
                  Настройки подключения (GitHub / Webhook API)
                </span>
              </span>
              {connectionOpen ? (
                <ChevronUp className="w-4 h-4 text-[var(--tg-text-secondary)] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--tg-text-secondary)] shrink-0" />
              )}
            </button>

            {connectionOpen && (
              <div className="px-3 pb-3 pt-1 border-t border-[var(--tg-border)] space-y-2.5">
                <div>
                  <label
                    htmlFor="dev-conn-endpoint"
                    className="block text-[11.5px] font-medium text-[var(--tg-text-secondary)] mb-1"
                  >
                    URL Webhook или GitHub Repository (owner/repo)
                  </label>
                  <div className="relative flex items-center">
                    <Webhook className="w-3.5 h-3.5 text-[var(--tg-text-muted)] absolute left-3 pointer-events-none" />
                    <input
                      id="dev-conn-endpoint"
                      type="text"
                      value={connection.endpointOrRepo}
                      onChange={(e) =>
                        handleUpdateConnection({ endpointOrRepo: e.target.value })
                      }
                      placeholder="https://... или owner/repo"
                      autoComplete="off"
                      className="w-full h-9 pl-8 pr-3 rounded-lg bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] text-[13px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="dev-conn-token"
                    className="block text-[11.5px] font-medium text-[var(--tg-text-secondary)] mb-1"
                  >
                    API Token / Секретный ключ
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="dev-conn-token"
                      type={showApiToken ? 'text' : 'password'}
                      value={connection.apiToken}
                      onChange={(e) =>
                        handleUpdateConnection({ apiToken: e.target.value })
                      }
                      placeholder="Токен доступа"
                      autoComplete="off"
                      className="w-full h-9 pl-3 pr-9 rounded-lg bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] text-[13px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiToken((prev) => !prev)}
                      aria-label={showApiToken ? 'Скрыть токен' : 'Показать токен'}
                      className="absolute right-1 w-7 h-7 rounded-md flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-[var(--tg-text-primary)]"
                    >
                      {showApiToken ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isRunningBuild || (!taskPrompt.trim() && attachments.length === 0)}
            className="w-full h-10 px-4 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-45 disabled:pointer-events-none text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {isRunningBuild ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>
              {activeStage === 'sending' && isRunningBuild
                ? getDevStageLabel('sending')
                : 'Отправить задачу ИИ на сборку'}
            </span>
          </button>

          {statusBanner && (
            <div
              role="alert"
              data-testid="dev-status-banner"
              className={`rounded-xl border px-3 py-2.5 flex items-start gap-2 text-[12.5px] font-medium leading-snug ${
                statusBanner.kind === 'error'
                  ? 'bg-rose-500/10 border-rose-500/25 text-rose-500'
                  : statusBanner.kind === 'warning'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                    : 'bg-[#4fae4e]/10 border-[#4fae4e]/30 text-[#4fae4e]'
              }`}
            >
              {statusBanner.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : statusBanner.kind === 'warning' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{statusBanner.text}</span>
            </div>
          )}
        </form>

        {/* Compact Task History */}
        <div className="pt-1 border-t border-[var(--tg-border)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[var(--tg-text-primary)]">
              История задач на обновление ({buildHistory.length})
            </span>
          </div>

          {buildHistory.length === 0 ? (
            <p className="text-[12.5px] text-[var(--tg-text-secondary)]">
              Отправленные задачи ИИ-разработчику появятся здесь.
            </p>
          ) : (
            <div className="space-y-2">
              {buildHistory.map((task) => {
                const isErr = task.stage === 'error';
                const isDone = task.stage === 'done';
                return (
                  <div
                    key={task.id}
                    className="p-2.5 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-[var(--tg-text-primary)] whitespace-pre-wrap break-words line-clamp-3">
                          {task.prompt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        aria-label="Удалить задачу из истории"
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 shrink-0 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {task.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {task.attachments.map((att) =>
                          att.dataUrl ? (
                            <img
                              key={att.id}
                              src={att.dataUrl}
                              alt={att.name}
                              className="w-10 h-10 rounded-lg object-cover border border-[var(--tg-border)]"
                            />
                          ) : (
                            <span
                              key={att.id}
                              className="px-2 py-0.5 rounded-md bg-[var(--tg-bg-secondary)] text-[11px] text-[var(--tg-text-secondary)]"
                            >
                              {att.name}
                            </span>
                          )
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="text-[var(--tg-text-muted)] tabular-nums">
                        {formatDevTaskDateTime(task.createdAt)}
                      </span>
                      <span
                        className={`font-medium ${
                          isErr
                            ? 'text-rose-500'
                            : isDone
                              ? 'text-[#4fae4e]'
                              : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {getDevStageLabel(task.stage)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 2. Existing Super X Channel Publishing Block */}
      <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 flex items-center gap-3">
        <SuperXLogo size="sm" shape="circle" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold text-[var(--tg-text-primary)]">
            Публикация обновлений Super X
          </div>
          <div className="text-[12.5px] text-[var(--tg-text-secondary)]">
            Сообщения публикуются напрямую в системный канал «Super X»
          </div>
        </div>
      </div>

      <form
        onSubmit={handlePublishUpdate}
        className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-3"
      >
        <div>
          <label
            htmlFor="dev-update-title"
            className="block text-[12px] font-medium text-[var(--tg-text-secondary)] mb-1"
          >
            Заголовок обновления
          </label>
          <input
            id="dev-update-title"
            type="text"
            value={updateTitleDraft}
            onChange={(e) => setUpdateTitleDraft(e.target.value)}
            placeholder="Например: Super X 1.1"
            className="w-full h-10 px-3 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="dev-update-body"
            className="block text-[12px] font-medium text-[var(--tg-text-secondary)] mb-1"
          >
            Текст обновления
          </label>
          <textarea
            id="dev-update-body"
            rows={4}
            value={updateBodyDraft}
            onChange={(e) => setUpdateBodyDraft(e.target.value)}
            placeholder="Опишите нововведения, исправления или важное уведомление..."
            className="w-full p-2.5 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] text-[14px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="submit"
            disabled={!updateTitleDraft.trim() && !updateBodyDraft.trim()}
            className="h-9 px-4 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] disabled:opacity-45 disabled:pointer-events-none text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Опубликовать в Super X</span>
          </button>

          <button
            type="button"
            onClick={onOpenSuperXChannel}
            className="h-9 px-3 rounded-xl border border-[var(--tg-border)] bg-[var(--tg-bg-primary)] hover:bg-[var(--tg-bg-hover)] text-[13px] font-medium text-[var(--tg-accent)] inline-flex items-center gap-1.5 transition-colors"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Открыть канал Super X</span>
          </button>
        </div>

        {updatePublishedNotice && (
          <div className="text-[12.5px] font-medium text-[#4fae4e]">
            Обновление опубликовано в канале «Super X»
          </div>
        )}
      </form>

      {/* Published updates list */}
      <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[13.5px] font-semibold text-[var(--tg-text-primary)]">
            Опубликованные записи ({superXPosts.length})
          </span>
          <span className="text-[12px] text-[var(--tg-text-muted)]">
            {APP_VERSION_LABEL}
          </span>
        </div>

        {superXPosts.length === 0 ? (
          <p className="text-[13px] text-[var(--tg-text-secondary)]">
            В канале «Super X» пока нет опубликованных обновлений.
          </p>
        ) : (
          <div className="space-y-2">
            {superXPosts.map((post) => (
              <div
                key={post.id}
                className="p-2.5 rounded-xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[var(--tg-text-primary)] whitespace-pre-wrap break-words line-clamp-3">
                    {post.text}
                  </p>
                  <div className="text-[11.5px] text-[var(--tg-text-muted)] mt-1 tabular-nums">
                    {formatChatListTime(post.timestamp)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSuperXMessage(post.id)}
                  aria-label="Удалить запись обновления"
                  title="Удалить"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 shrink-0 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* System diagnostics */}
      <div className="rounded-2xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] p-4 space-y-1.5 text-[12.5px] text-[var(--tg-text-secondary)]">
        <div className="flex justify-between">
          <span>Сборка</span>
          <span className="font-medium text-[var(--tg-text-primary)]">
            {APP_VERSION_LABEL}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Активных чатов</span>
          <span className="font-medium text-[var(--tg-text-primary)] tabular-nums">
            {storageStats.chatsCount}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Всего сообщений</span>
          <span className="font-medium text-[var(--tg-text-primary)] tabular-nums">
            {storageStats.messagesCount}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Локальные данные</span>
          <span className="font-medium text-[var(--tg-accent)] tabular-nums">
            {storageStats.estimatedKb} КБ
          </span>
        </div>
      </div>
    </div>
  );
};
