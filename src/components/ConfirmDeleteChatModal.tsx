import React from 'react';
import { Trash2, X } from 'lucide-react';
import type { Chat } from '../types/messenger';

interface ConfirmDeleteChatModalProps {
  chat: Chat | null;
  onClose: () => void;
  onConfirm: (chatId: string) => void;
}

export const ConfirmDeleteChatModal: React.FC<ConfirmDeleteChatModalProps> = ({
  chat,
  onClose,
  onConfirm,
}) => {
  if (!chat) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Подтверждение удаления чата"
        className="w-full max-w-[380px] rounded-2xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 h-14 border-b border-[var(--tg-border)]">
          <h2 className="text-[16px] font-semibold text-[var(--tg-text-primary)]">
            Удалить чат?
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно подтверждения"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-[14px] text-[var(--tg-text-secondary)] leading-relaxed">
            Чат{' '}
            <span className="font-semibold text-[var(--tg-text-primary)]">
              «{chat.title}»
            </span>{' '}
            и вся его переписка будут удалены без возможности восстановления.
          </p>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-xl text-[14px] font-medium text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)]"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm(chat.id);
                onClose();
              }}
              className="px-4 h-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Удалить чат</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
