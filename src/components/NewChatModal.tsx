import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface NewChatModalProps {
  open: boolean;
  initialTitle?: string;
  onClose: () => void;
  onCreate: (title: string, description: string) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  open,
  initialTitle = '',
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription('');
      setError(undefined);
    }
  }, [open, initialTitle]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Введите название чата или имя контакта');
      return;
    }
    onCreate(title.trim(), description.trim() || 'в сети');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label="Новый чат"
        className="w-full max-w-[400px] rounded-2xl bg-[var(--tg-bg-primary)] border border-[var(--tg-border)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 h-14 border-b border-[var(--tg-border)]">
          <h2 className="text-[16px] font-semibold text-[var(--tg-text-primary)]">
            Новый чат
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно создания чата"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          <div>
            <label
              htmlFor="new-chat-title"
              className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1.5"
            >
              Название чата или контакта
            </label>
            <input
              id="new-chat-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(undefined);
              }}
              placeholder="Новый чат"
              aria-invalid={Boolean(error)}
              className={`w-full h-11 px-3.5 rounded-xl bg-[var(--tg-bg-secondary)] border text-[14.5px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:outline-none ${
                error
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-[var(--tg-border)] focus:border-[var(--tg-accent)]'
              }`}
            />
            {error && (
              <p role="alert" className="mt-1.5 text-[12.5px] text-rose-500 font-medium">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="new-chat-description"
              className="block text-[12.5px] font-medium text-[var(--tg-text-secondary)] mb-1.5"
            >
              Статус или @username
            </label>
            <input
              id="new-chat-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="@username или в сети"
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--tg-bg-secondary)] border border-[var(--tg-border)] text-[14.5px] text-[var(--tg-text-primary)] placeholder:text-[var(--tg-text-muted)] focus:border-[var(--tg-accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-xl text-[14px] font-medium text-[var(--tg-text-secondary)] hover:bg-[var(--tg-bg-hover)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-5 h-10 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-[14px] font-semibold"
            >
              Создать
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
